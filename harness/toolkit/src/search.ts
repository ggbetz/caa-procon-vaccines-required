/**
 * Search commands (RFC 0008 §7): keyword (BM25) search over corpus/, method/ and work/
 * with qmd, used as a library. One index per collection in `<cache>/<collection>.sqlite`,
 * refreshed incrementally before each query under a lock file (concurrent processes take turns);
 * `search index` rebuilds them from scratch.
 *
 * Collections: corpus = Paths.corpus, method = the shared method/, work = the root (minus its
 * corpus/ and tmp/). Cache: `.cache/qmd/` for the default root `work`, else `<root>/.cache/qmd/`.
 * Matching lines: each hit document's lines go into an in-memory FTS5 table with qmd's
 * tokenizer and are matched with qmd's own query translation (lib/fts5-query.ts).
 */
import { existsSync, mkdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { isAbsolute, join, normalize, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createStore, type QMDStore } from "@tobilu/qmd";
import { UsageError, report, type Result } from "./core/diagnostics.ts";
import type { Args, Command, Paths } from "./core/project.ts";
import { buildFTS5Query, containsCjk, normalizeCjk } from "./lib/fts5-query.ts";

const COLLECTIONS = ["corpus", "method", "work"] as const;
type Collection = (typeof COLLECTIONS)[number];
const PATTERN: Record<Collection, string> = {
  corpus: "**/*.{md,txt,argdown}",
  method: "**/*.{md,txt,argdown}",
  work: "**/*.{md,txt,argdown,yml,yaml}", // annotations are YAML
};
const LINES_PER_FILE = 5; // matching lines listed per document; the rest are counted
const SNIPPET = 160; // characters of a matching line shown

interface Layout {
  dirs: Record<Collection, string>; // as reported in `file`
  ignore: Record<Collection, string[]>;
  cache: string;
}

function layout(p: Paths): Layout {
  const root = normalize(p.root).replace(/[\\/]+$/, "") || ".";
  const inner = relative(resolve(root), resolve(p.corpus));
  const corpusInside = inner && !inner.startsWith("..") && !isAbsolute(inner);
  return {
    dirs: { corpus: normalize(p.corpus), method: "method", work: root },
    ignore: { corpus: [], method: [], work: ["tmp/**", ...(corpusInside ? [`${inner}/**`] : [])] },
    cache: resolve(root) === resolve("work") ? join(".cache", "qmd") : join(root, ".cache", "qmd"),
  };
}

const dbPath = (l: Layout, c: Collection) => resolve(l.cache, `${c}.sqlite`);

async function open(l: Layout, c: Collection): Promise<QMDStore> {
  mkdirSync(l.cache, { recursive: true });
  const collection = { path: resolve(l.dirs[c]), pattern: PATTERN[c], ...(l.ignore[c].length && { ignore: l.ignore[c] }) };
  return createStore({ dbPath: dbPath(l, c), config: { collections: { [c]: collection } } });
}

const LOCK_WAIT_MS = 120_000; // give up waiting for another process's update after this
const LOCK_STALE_MS = 120_000; // a lock older than this was left by a killed process

/**
 * Runs `fn` holding `<file>.lock`, a directory (mkdir is atomic across processes). qmd's update()
 * checks and inserts documents outside one transaction, so two processes updating the same
 * index at once fail with SQLITE_CONSTRAINT_PRIMARYKEY ("constraint failed").
 */
async function locked<T>(file: string, fn: () => Promise<T>): Promise<T> {
  const lock = `${file}.lock`;
  const deadline = Date.now() + LOCK_WAIT_MS;
  for (;;) {
    try {
      mkdirSync(lock);
      break;
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== "EEXIST") throw e;
    }
    const age = (() => {
      try {
        return Date.now() - statSync(lock).mtimeMs;
      } catch {
        return 0; // released meanwhile: retry at once
      }
    })();
    if (age > LOCK_STALE_MS) rmSync(lock, { recursive: true, force: true });
    else if (Date.now() > deadline) throw new Error(`search index busy: ${lock} held for over ${LOCK_WAIT_MS / 1000}s`);
    else await new Promise((r) => setTimeout(r, 25 + Math.random() * 50));
  }
  try {
    return await fn();
  } finally {
    rmSync(lock, { recursive: true, force: true });
  }
}

/** The query: positionals joined; one containing whitespace is a phrase (unless already quoted). */
export function queryOf(positionals: string[]): string {
  return positionals
    .map((a) => {
      if (!/\s/.test(a.trim()) || /^-?".*"$/.test(a.trim())) return a.trim();
      const neg = a.trim().startsWith("-");
      return `${neg ? "-" : ""}"${a.trim().slice(neg ? 1 : 0).replace(/"/g, "")}"`;
    })
    .filter(Boolean)
    .join(" ");
}

// better-sqlite3 as qmd resolves it (same copy and native binding); minimal typing.
interface Db {
  exec(sql: string): void;
  prepare(sql: string): { run(...a: unknown[]): unknown; all(...a: unknown[]): unknown[] };
  transaction(fn: (rows: string[]) => void): (rows: string[]) => void;
  close(): void;
}
const qmdPackage = fileURLToPath(new URL("../node_modules/@tobilu/qmd/package.json", import.meta.url));
const Database = createRequire(qmdPackage)("better-sqlite3") as new (file: string) => Db;

/** Lines matching an FTS5 expression, via an in-memory table using qmd's tokenizer; text has \x01/\x02 around matched tokens. */
function lineMatcher() {
  const db = new Database(":memory:");
  db.exec(`CREATE VIRTUAL TABLE lines USING fts5(body, tokenize='porter unicode61')`);
  const insert = db.prepare("INSERT INTO lines(rowid, body) VALUES (?, ?)");
  const fill = db.transaction((rows: string[]) => {
    rows.forEach((l, i) => l.trim() && insert.run(i + 1, containsCjk(l) ? normalizeCjk(l) : l));
  });
  const select = db.prepare("SELECT rowid AS line, highlight(lines, 0, char(1), char(2)) AS text FROM lines WHERE lines MATCH ? ORDER BY rowid");
  return {
    match(text: string, fts: string) {
      db.exec("DELETE FROM lines");
      fill(text.split("\n"));
      return select.all(fts) as { line: number; text: string }[];
    },
    close: () => db.close(),
  };
}

/** One line, whitespace collapsed; long lines cut to a window around the first highlighted match. */
function snippet(highlighted: string): string {
  const s = highlighted.replace(/\s+/g, " ").trim();
  const at = Math.max(0, s.indexOf("\x01"));
  const clean = s.replace(/[\x01\x02]/g, "");
  if (clean.length <= SNIPPET) return clean;
  const start = Math.max(0, Math.min(Math.floor(at - SNIPPET / 3), clean.length - SNIPPET));
  return `${start > 0 ? "…" : ""}${clean.slice(start, start + SNIPPET).trim()}${start + SNIPPET < clean.length ? "…" : ""}`;
}

async function search(collection: Collection, { paths: p, positionals, options = {} }: Args) {
  const mode = options.mode ?? "keyword";
  if (mode !== "keyword") throw new UsageError(`--mode ${mode}: only "keyword" is available (vector and hybrid search are a follow-up of RFC 0008)`);
  const limit = Number(options.limit ?? 10);
  if (!Number.isInteger(limit) || limit < 1) throw new UsageError(`--limit must be a positive integer, got ${options.limit}`);
  const query = queryOf(positionals);
  if (!query) throw new UsageError(`usage: caa ${commands[`search ${collection}`].usage}`);
  if ((query.match(/"/g) ?? []).length % 2) throw new UsageError(`unmatched double quote in query: ${query}`);
  const fts = buildFTS5Query(query);

  const l = layout(p);
  const dir = l.dirs[collection];
  if (!existsSync(dir)) return { ...report("search", collection, []), text: `no ${dir}/ to search` };
  const store = await open(l, collection);
  const matcher = lineMatcher();
  const results: Result[] = [];
  let documents = 0;
  try {
    await locked(dbPath(l, collection), () => store.update());
    const hits = fts ? await store.searchLex(query, { limit }) : [];
    documents = hits.length;
    for (const hit of hits) {
      const file = join(dir, hit.filepath.replace(/^qmd:\/\/[^/]+\//, ""));
      const text = existsSync(file) ? readFileSync(file, "utf8") : (hit.body ?? "");
      const found = matcher.match(text, fts!);
      if (!found.length) {
        // The document matches (e.g. terms on different lines, or in its path or title), no single line does.
        results.push({ id: "search.doc", file, severity: "info", message: "document matches; no single line contains all terms" });
        continue;
      }
      for (const { line, text } of found.slice(0, LINES_PER_FILE)) {
        results.push({ id: "search.hit", file, line, severity: "info", message: snippet(text) });
      }
      if (found.length > LINES_PER_FILE) {
        results.push({ id: "search.more", file, severity: "info", message: `+${found.length - LINES_PER_FILE} more matching lines` });
      }
    }
  } finally {
    matcher.close();
    await store.close();
  }
  const text = documents
    ? `${documents} document${documents === 1 ? "" : "s"}, ranked`
    : `no matches for ${JSON.stringify(query)} in ${dir}/`;
  return { ...report("search", collection, results), text };
}

async function index({ paths: p }: Args) {
  const l = layout(p);
  rmSync(l.cache, { recursive: true, force: true });
  const stats: Record<string, unknown> = {};
  for (const c of COLLECTIONS.filter((c) => existsSync(l.dirs[c]))) {
    const store = await open(l, c);
    try {
      const u = await locked(dbPath(l, c), () => store.update());
      stats[c] = { dir: l.dirs[c], indexed: u.indexed, skipped: u.skipped };
    } finally {
      await store.close();
    }
  }
  return report("search", "index", [], stats);
}

// Read-only for the project: they write only the derived index in the cache.
const query = (c: Collection): Command => ({
  usage: `search ${c} [--mode keyword] [--limit N] QUERY...`,
  help: `keyword search in ${c}/: terms ANDed, prefix-matched, stemmed; an argument with spaces is a phrase; after --, -TERM excludes; --limit N documents (default 10)`,
  options: ["mode", "limit"],
  run: (args) => search(c, args),
});

export const commands: Record<string, Command> = {
  "search corpus": query("corpus"),
  "search method": query("method"),
  "search work": query("work"),
  "search index": { usage: "search index", help: "rebuild the search indexes of corpus/, method/ and work/", run: index },
};
