/**
 * Run-log exporter for opencode v2 (RFC 0014 §6): maps opencode's session
 * store onto the run log and event log of harness/adapters/run-log.ts.
 *
 * Root sessions and their trees come from one sqlite query on `session_v2`;
 * session content from opencode's public export (`opencode session export`).
 * A run is written when it has no log yet or was updated after its log's
 * `ended`; runs/stats.json is rewritten every time.
 *
 *   tsx harness/adapters/opencode-v2/run-log.ts [--client tui|run --since <epoch ms>]
 *
 * The launcher (bin/opencode) runs it when a session command exits, with the
 * client and its start time: runs updated since then get `client` and
 * `$CAA_RUN_LABEL`; other runs keep their earlier values. `just run-log` runs it by hand.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import {
  addTokens, type Event, findRunLog, isoMillis, isoSeconds, readRunLog, type RunLog, type Session, SCHEMA,
  type Tokens, writeRun, writeStats, zeroTokens,
} from "../run-log.ts";

export const ADAPTER = "opencode-v2";
const ROOT = join(import.meta.dirname, "../../..");

// --- opencode export (the fields read; everything else is ignored) -----------

interface OcTokens { input?: number; output?: number; reasoning?: number; cache?: { read?: number; write?: number } }
interface OcTool {
  type: "tool";
  name: string;
  time: { created: number; ran?: number; completed?: number };
  state: {
    status: string;
    error?: { type?: string };
    input?: { command?: string; agent?: string; background?: boolean };
    metadata?: { sessionID?: string; status?: string } | null;
  };
}
interface OcMessage {
  type: string; // user, assistant, idle, synthetic, agent-switched, …
  time: { created: number; completed?: number };
  model?: { providerID: string; id: string };
  tokens?: OcTokens;
  finish?: string;
  error?: { type?: string };
  content?: ({ type: string } | OcTool)[];
}
export interface OcExport {
  info: {
    id: string;
    parentID?: string | null;
    agent?: string | null;
    title?: string | null;
    outcome?: string | null;
    time: { created: number; updated: number };
  };
  messages: OcMessage[];
}

export interface RunMeta {
  runtime: string | null;
  template: RunLog["template"];
  client: RunLog["client"];
  label: string | null;
}

// --- mapping ----------------------------------------------------------------

const tokens = (t: OcTokens): Tokens => ({
  input: t.input ?? 0,
  output: t.output ?? 0,
  reasoning: t.reasoning ?? 0,
  cache_read: t.cache?.read ?? 0,
  cache_write: t.cache?.write ?? 0,
});

const modelRef = (m: OcMessage) => (m.model ? `${m.model.providerID}/${m.model.id}` : "unknown");

const tools = (s: OcExport) =>
  s.messages.flatMap((m) => (m.type === "assistant" ? (m.content ?? []) : [])).filter((p): p is OcTool => p.type === "tool");

export function toolStatus(p: OcTool): "ok" | "refused" | "failed" {
  if (p.state.status === "completed") return "ok";
  return p.state.error?.type === "permission.rejected" ? "refused" : "failed";
}

/** Recipe of a bare `just <recipe> …` call (optionally piped to `head`/`tail -n N`), else undefined. */
export function bareRecipe(command: string | undefined): string | undefined {
  if (!command) return undefined;
  // Quoted arguments may hold any characters: one left-to-right pass, as the
  // shell reads them ('a'"'"'b' included). Substitutions run inside double quotes too.
  let substitution = false;
  const unquoted = command.trim()
    .replace(/'[^']*'|"(?:[^"\\]|\\.)*"/g, (q) => {
      if (q.startsWith('"') && /`|\$\(/.test(q)) substitution = true;
      return "''";
    })
    .replace(/\s*\|\s*(head|tail)\s+-n\s*\d+\s*$/, "");
  if (substitution || /[;&|<>\n`]|\$\(/.test(unquoted)) return undefined;
  return /^just\s+([a-z][a-z0-9-]*)(?:\s|$)/.exec(unquoted)?.[1];
}

/** End of a background delegation: the child's activity from its first user message at or after `from`, up to the next one. */
function childEnd(child: OcExport | undefined, from: number): number | undefined {
  if (!child) return undefined;
  const msgs = [...child.messages].sort((a, b) => a.time.created - b.time.created);
  const start = msgs.findIndex((m) => m.type === "user" && m.time.created >= from);
  if (start < 0) return undefined;
  let end: number | undefined;
  for (const m of msgs.slice(start + 1)) {
    if (m.type === "user") break;
    end = Math.max(end ?? 0, m.time.completed ?? m.time.created);
  }
  return end;
}

function mapSession(s: OcExport): Session {
  const models: Session["models"] = {};
  for (const m of s.messages) {
    if (m.type !== "assistant") continue;
    const e = (models[modelRef(m)] ??= { messages: 0, tokens: zeroTokens() });
    e.messages++;
    if (m.tokens) e.tokens = addTokens(e.tokens, tokens(m.tokens));
  }
  const status = tools(s).map(toolStatus);
  return {
    id: s.info.id,
    parent: s.info.parentID ?? null,
    role: s.info.agent ?? null,
    title: s.info.title ?? null,
    outcome: s.info.outcome ?? null,
    started: isoSeconds(s.info.time.created),
    ended: isoSeconds(s.info.time.updated),
    models,
    tool_calls: status.length,
    tool_failures: status.filter((x) => x === "failed").length,
    tool_refusals: status.filter((x) => x === "refused").length,
  };
}

/** Run log and event log of one run: the root session's export and those of all its descendants. */
export function mapRun(exports: OcExport[], meta: RunMeta): { log: RunLog; events: Event[] } {
  const roots = exports.filter((s) => !s.info.parentID);
  if (roots.length !== 1) throw new Error(`expected one root session, got ${roots.length}`);
  const root = roots[0];
  const byId = new Map(exports.map((s) => [s.info.id, s]));
  const sessions = [...exports].sort((a, b) => a.info.time.created - b.info.time.created || a.info.id.localeCompare(b.info.id));

  const timed: { at: number; seq: number; e: Event }[] = [];
  const push = (at: number, e: Event) => timed.push({ at, seq: timed.length, e });

  for (const s of sessions) {
    const session = s.info.id;
    for (const m of s.messages) {
      if (m.type === "user" && s === root) push(m.time.created, { t: "human", session, at: isoMillis(m.time.created) });
      if (m.type !== "assistant") continue;
      push(m.time.created, {
        t: "step",
        session,
        start: isoMillis(m.time.created),
        end: m.time.completed ? isoMillis(m.time.completed) : null,
        model: modelRef(m),
        ...(m.tokens ? { tokens: tokens(m.tokens) } : {}),
        finish: m.finish ?? null,
        ...(m.error?.type ? { error: m.error.type } : {}),
      });
      for (const p of m.content ?? []) {
        if (p.type !== "tool") continue;
        const part = p as OcTool;
        const status = toolStatus(part);
        let end = part.time.completed;
        const extra: { recipe?: string; role?: string; child?: string } = {};
        if (part.name === "shell") {
          const recipe = bareRecipe(part.state.input?.command);
          if (recipe) extra.recipe = recipe;
        }
        if (part.name === "subagent") {
          if (part.state.input?.agent) extra.role = part.state.input.agent;
          const child = part.state.metadata?.sessionID;
          if (child) extra.child = child;
          if (child && status === "ok" && part.state.metadata?.status === "running") {
            end = childEnd(byId.get(child), part.time.created) ?? end;
          }
        }
        push(part.time.created, {
          t: "tool",
          session,
          start: isoMillis(part.time.created),
          end: end ? isoMillis(end) : null,
          tool: part.name,
          ...extra,
          status,
        });
      }
    }
  }
  timed.sort((a, b) => a.at - b.at || a.seq - b.seq);

  const ended = Math.max(...exports.map((s) => s.info.time.updated));
  const log: RunLog = {
    schema: SCHEMA,
    id: root.info.id,
    adapter: { name: ADAPTER, runtime: meta.runtime },
    template: meta.template,
    client: meta.client,
    label: meta.label,
    started: isoSeconds(root.info.time.created),
    ended: isoSeconds(ended),
    human_turns: root.messages.filter((m) => m.type === "user").length,
    sessions: sessions.map(mapSession),
  };
  return { log, events: [{ t: "log", schema: SCHEMA, run: root.info.id }, ...timed.map((x) => x.e)] };
}

// --- export -------------------------------------------------------------------

/** A root session with the IDs of all sessions in its tree, as listed from the session store. */
export interface RunListing {
  id: string;
  sessions: string[];
  updated: number; // latest update over the tree (epoch ms)
  version: string | null; // opencode version
}

export interface ExportOptions {
  runsDir: string;
  listRuns: () => RunListing[];
  readSession: (id: string) => OcExport;
  template: RunLog["template"];
  client?: RunLog["client"];
  label?: string | null;
  since?: number; // runs updated at or after this get client and label
}

/** Whether a run needs (re)writing: no log, or updated after the log's `ended` (seconds). */
export function needsExport(runsDir: string, run: RunListing): boolean {
  const file = findRunLog(runsDir, run.id);
  if (!file) return true;
  return Math.floor(run.updated / 1000) * 1000 > Date.parse(readRunLog(file).ended);
}

export function exportRuns(o: ExportOptions): { written: string[]; current: number } {
  const written: string[] = [];
  let current = 0;
  for (const run of o.listRuns()) {
    if (!needsExport(o.runsDir, run)) { current++; continue; }
    const old = findRunLog(o.runsDir, run.id);
    const prev = old ? readRunLog(old) : undefined;
    const ours = o.since !== undefined && run.updated >= o.since;
    const { log, events } = mapRun(run.sessions.map(o.readSession), {
      runtime: run.version ? `opencode ${run.version}` : null,
      template: o.template,
      client: ours ? (o.client ?? null) : (prev?.client ?? null),
      label: ours ? (o.label ?? null) : (prev?.label ?? null),
    });
    written.push(writeRun(o.runsDir, log, events));
  }
  writeStats(o.runsDir);
  return { written, current };
}

// --- opencode defaults --------------------------------------------------------

/** Root sessions and their trees from opencode's database (one query); none if there is no database. */
export async function listRunsFromDb(db: string): Promise<RunListing[]> {
  if (!existsSync(db)) return [];
  const emit = process.emitWarning;
  process.emitWarning = (() => {}) as typeof process.emitWarning; // node:sqlite is experimental in Node 22
  const { DatabaseSync } = await import("node:sqlite");
  process.emitWarning = emit;
  const conn = new DatabaseSync(db, { readOnly: true });
  try {
    const rows = conn.prepare(`
      WITH RECURSIVE tree(root, id) AS (
        SELECT id, id FROM session_v2 WHERE parent_id IS NULL
        UNION ALL
        SELECT tree.root, s.id FROM session_v2 s JOIN tree ON s.parent_id = tree.id
      )
      SELECT tree.root AS root, s.id AS id, s.time_updated AS updated, s.version AS version
      FROM tree JOIN session_v2 s ON s.id = tree.id
      ORDER BY s.time_created, s.id`).all() as { root: string; id: string; updated: number; version: string | null }[];
    const runs = new Map<string, RunListing>();
    for (const r of rows) {
      const run = runs.get(r.root) ?? { id: r.root, sessions: [], updated: 0, version: null };
      run.sessions.push(r.id);
      run.updated = Math.max(run.updated, Number(r.updated));
      if (r.id === r.root) run.version = r.version;
      runs.set(r.root, run);
    }
    return [...runs.values()];
  } finally {
    conn.close();
  }
}

/** One session through opencode's public export, via the project's launcher. */
export function readSessionFromOpencode(root: string, id: string): OcExport {
  const out = execFileSync(join(root, "harness/adapters/opencode-v2/bin/opencode"), ["session", "export", "--standalone", id], {
    cwd: root, encoding: "utf8", maxBuffer: 1 << 30, stdio: ["ignore", "pipe", "ignore"],
  });
  return JSON.parse(out) as OcExport;
}

const git = (root: string, args: string[]) =>
  execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();

/** Template version (VERSION), commit, and whether files outside work/ and runs/ have changed. */
export function templateInfo(root: string): RunLog["template"] {
  const vf = join(root, "VERSION");
  const version = existsSync(vf) ? readFileSync(vf, "utf8").trim() : null;
  try {
    return {
      version,
      commit: git(root, ["rev-parse", "--short", "HEAD"]),
      dirty: git(root, ["status", "--porcelain", "--", ".", ":(exclude)work", ":(exclude)runs"]) !== "",
    };
  } catch {
    return { version, commit: null, dirty: null };
  }
}

async function main(argv: string[]) {
  const arg = (name: string) => {
    const i = argv.indexOf(name);
    return i >= 0 ? argv[i + 1] : undefined;
  };
  const client = arg("--client");
  if (client !== undefined && client !== "tui" && client !== "run") throw new Error(`--client: tui or run, not ${client}`);
  const since = arg("--since");
  if (since !== undefined && !/^\d+$/.test(since)) throw new Error(`--since: epoch milliseconds, not ${since}`);
  const db = join(ROOT, ".devbox/opencode-home/data/opencode/opencode.db");
  const runs = await listRunsFromDb(db);
  const runsDir = join(ROOT, "runs");
  const { written, current } = exportRuns({
    runsDir,
    listRuns: () => runs,
    readSession: (id) => readSessionFromOpencode(ROOT, id),
    template: templateInfo(ROOT),
    client: client ?? null,
    label: process.env.CAA_RUN_LABEL || null,
    since: since === undefined ? undefined : Number(since),
  });
  console.log(`run-log: ${written.length} written, ${current} up to date; runs/stats.json`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).catch((e) => {
    console.error(`run-log: ${e instanceof Error ? e.message : e}`);
    process.exit(1);
  });
}
