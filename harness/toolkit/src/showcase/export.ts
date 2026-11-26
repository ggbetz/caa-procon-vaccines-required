/**
 * `caa showcase export` (RFC 0015 §4): the committed, tagged state of work/
 * as a self-contained bundle in showcase/ and showcase.tar.gz.
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import yaml from "js-yaml";
import type { z } from "zod";
import { computeStats, readRunLogs, stableStringify } from "../../../adapters/run-log.ts";
import { groundingVerdicts } from "../alignment.ts";
import { CHECKS, STATS, evaluateReport, runAll, statsReport, validateReport } from "../all.ts";
import { report, UsageError, type Report, type Result } from "../core/diagnostics.ts";
import { listFiles, loadAnnotation, stem, type Args, type Paths } from "../core/project.ts";
import { lineOf } from "../core/standoff.ts";
import { ALL, checkFileRaw, ensureZ3, reconstructionFiles, z3 } from "../reconstruction.ts";
import { globalTest } from "../relations.ts";
import { jsonSchema, Manifest, SCHEMA, ShowcaseYaml, type AnnotationItem, type Annotations, type Verdicts } from "./schema.ts";

export const OUT = "showcase";
export const TARBALL = "showcase.tar.gz";
const META = "showcase.yaml";
const TEMPLATE = "method/templates/showcase.yaml";
const RUNS = "runs";
const RUN_LOG = /^\d{8}-\d{4}-.+\.json$/;

function git(...args: string[]): string {
  const r = spawnSync("git", args, { encoding: "utf8" });
  if (r.error) throw new UsageError(`git is required: ${r.error.message}`);
  if (r.status !== 0) throw new UsageError(`git ${args.join(" ")}: ${r.stderr.trim()}`);
  return r.stdout.trimEnd();
}

interface Release { owner: string; repo: string; tag: string; commit: string }

/** §4.1 step 1: clean tree, exactly one showcase tag at HEAD, a GitHub origin. */
function release(p: Paths): Release {
  const dirty = git("status", "--porcelain", "--", p.corpus, p.root, RUNS, META);
  if (dirty) throw new UsageError(`commit ${p.corpus}/, ${p.root}/, ${RUNS}/ and ${META} first; uncommitted:\n${dirty}`);
  const tags = git("tag", "--points-at", "HEAD").split("\n").filter((t) => /^showcase-\d+$/.test(t));
  if (tags.length !== 1) {
    throw new UsageError(tags.length
      ? `HEAD has several showcase tags (${tags.join(", ")}); keep one`
      : "tag HEAD first: git tag showcase-<n> (RFC 0015 §5)");
  }
  const origin = git("remote", "get-url", "origin");
  const m = /github\.com[:/]([^/]+)\/([^/]+?)(?:\.git)?\/?$/.exec(origin);
  if (!m) throw new UsageError(`origin is not a GitHub repository: ${origin}`);
  return { owner: m[1], repo: m[2], tag: tags[0], commit: git("rev-parse", "HEAD") };
}

/** §3: showcase.yaml, with an entry for every corpus file. */
function metadata(p: Paths): z.infer<typeof ShowcaseYaml> {
  if (!existsSync(META)) throw new UsageError(`no ${META}; copy ${TEMPLATE} to the repository root and fill it in`);
  const parsed = ShowcaseYaml.safeParse(yaml.load(readFileSync(META, "utf8")));
  if (!parsed.success) throw new UsageError(`${META}: ${parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")}`);
  const missing = corpusFiles(p).filter((f) => !parsed.data.corpus[f]);
  if (missing.length) throw new UsageError(`${META}: no corpus entry for ${missing.join(", ")}`);
  return parsed.data;
}

/** Corpus files relative to the corpus folder (keys of `corpus:` in showcase.yaml). */
const corpusFiles = (p: Paths) => listFiles(p.corpus, ".md").map((f) => relative(p.corpus, f));

const failed = (results: { status: string }[]) => results.some((r) => r.status === "error" || r.status === "warning");

/** §4.5: per-argument and per-edge verdicts, from the raw plugin results. */
async function verdicts(args: Args): Promise<Verdicts> {
  const files = reconstructionFiles(args);
  const out: Verdicts = { arguments: {}, edges: [], global: { relations: "pass" } };
  for (const file of files) {
    const raw = await checkFileRaw(file, ["skip-unformalized", ...ALL]);
    const rel = relative(args.paths.root, file);
    for (const title of raw.unformalized) {
      out.arguments[title] = { file: rel, formalized: false, validity: "skipped", relevance: "skipped", relations: "skipped" };
    }
    for (const title of raw.arguments) {
      const mine = raw.results.filter((r) => r.location?.argument === title);
      const of = (pred: (t: string) => boolean) => (failed(mine.filter((r) => pred(r.checkType))) ? "fail" : "pass");
      out.arguments[title] = {
        file: rel,
        formalized: true,
        validity: of((t) => t === "validity" || t === "syntax" || t === "tree"),
        relevance: of((t) => t === "relevance"),
        relations: of((t) => t.startsWith("formalization.")),
      };
    }
  }
  if (files.length) {
    await ensureZ3();
    if ((await globalTest(files, z3)).some((r) => r.severity === "error")) out.global.relations = "fail";
  }
  const status = { grounded: "pass", ungrounded: "fail", unchecked: "unchecked", skipped: "skipped" } as const;
  out.edges = (await groundingVerdicts(args.paths)).edges.map(({ status: s, ...e }) => ({ ...e, grounded: status[s] }));
  return out;
}

/**
 * §4.3: the spans of each annotation file, resolved against the corpus; no corpus text
 * beyond them. Sections get lines but no text: they cover the whole document.
 */
function annotations(p: Paths, base: string): { files: Record<string, Annotations>; problems: Result[] } {
  const files: Record<string, Annotations> = {};
  const problems: Result[] = [];
  for (const file of listFiles(p.annotations, ".yml")) {
    const a = loadAnnotation(file, p);
    if (!a.model) {
      problems.push({ id: "showcase.annotation-skipped", file, severity: "warning", message: "does not resolve (see annotation-validate); left out" });
      continue;
    }
    const source = join(p.corpus, stem(file, p.annotations) + ".md");
    const items: AnnotationItem[] = Object.entries(a.model.items).map(([id, it]) => {
      const last = lineOf(a.text, Math.max(it.start, it.end - 1));
      const pick = <K extends string>(k: K) => (it[k] === undefined ? {} : { [k]: it[k] });
      return {
        id, kind: it.kind, ...(it.parent && { parent: it.parent }),
        ...pick("title"), ...pick("summary"), ...pick("labels"), ...pick("supports"), ...pick("attacks"),
        ...(it.kind !== "section" && { text: a.text.slice(it.start, it.end) }), lines: [it.line, last],
      } as AnnotationItem;
    });
    files[stem(file, p.annotations)] = { source, url: `${base}/${source}`, items };
  }
  return { files, problems };
}

const sha256 = (file: string) => createHash("sha256").update(readFileSync(file)).digest("hex");
const writeJson = (file: string, data: unknown) => {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, stableStringify(data));
};

function frontMatter(file: string): any {
  const text = existsSync(file) ? readFileSync(file, "utf8") : "";
  return (yaml.load(/^---\n([\s\S]*?)\n---/.exec(text)?.[1] ?? "") ?? {}) as any;
}

function argdownVersion(): string {
  const pkg = new URL("../../node_modules/@argdown/node/package.json", import.meta.url);
  return (JSON.parse(readFileSync(pkg, "utf8")) as { version: string }).version;
}

function treeSize(dir: string): { files: number; bytes: number } {
  let files = 0, bytes = 0;
  for (const f of readdirSync(dir, { recursive: true }) as string[]) {
    const s = statSync(join(dir, f));
    if (s.isFile()) { files++; bytes += s.size; }
  }
  return { files, bytes };
}

export async function exportShowcase(args: Args): Promise<Report> {
  const p = args.paths;
  const rel = release(p);
  const meta = metadata(p);
  const base = `https://github.com/${rel.owner}/${rel.repo}/blob/${rel.tag}`;

  // §4.1 step 2: one pass over every check and stat.
  const reports = await runAll([...CHECKS, ...STATS], args);
  const validate = validateReport(reports);
  const stats = statsReport(reports);
  const evaluate = evaluateReport(reports, p.root);
  const v = await verdicts(args);
  const spans = annotations(p, base);
  const runLogs = readRunLogs(RUNS);
  const runStats = computeStats(runLogs);

  rmSync(OUT, { recursive: true, force: true });
  rmSync(TARBALL, { force: true });
  mkdirSync(OUT);

  // §4.2: allow-list only.
  writeJson(join(OUT, "checks/validate.json"), validate);
  writeJson(join(OUT, "checks/stats.json"), stats);
  writeJson(join(OUT, "checks/evaluate.json"), evaluate);
  writeJson(join(OUT, "checks/verdicts.json"), v);
  for (const [doc, a] of Object.entries(spans.files)) writeJson(join(OUT, "annotations", `${doc}.json`), a);
  if (existsSync(p.synopsis)) cpSync(p.synopsis, join(OUT, "synopsis.md"));
  const recDir = dirname(p.entrypoint);
  for (const f of listFiles(recDir, ".argdown")) cpSync(f, join(OUT, "reconstructions", relative(recDir, f)));
  if (existsSync(p.spec)) cpSync(p.spec, join(OUT, "process/spec.md"));
  for (const f of listFiles(join(p.root, "rfcs"), ".md")) cpSync(f, join(OUT, "process/rfcs", relative(join(p.root, "rfcs"), f)));
  mkdirSync(join(OUT, "process/runs"), { recursive: true });
  for (const f of existsSync(RUNS) ? readdirSync(RUNS).filter((n) => RUN_LOG.test(n)) : []) cpSync(join(RUNS, f), join(OUT, "process/runs", f));
  writeJson(join(OUT, "process/runs/stats.json"), runStats);

  // §4.4
  const spec = frontMatter(p.spec);
  const corpusWords = (reports["corpus stats"].stats as any)?.files ?? {};
  const s = stats.stats as any;
  const version = existsSync("VERSION") ? readFileSync("VERSION", "utf8").trim() : "unknown";
  const manifest = Manifest.parse({
    schema: SCHEMA,
    id: `${rel.owner}/${rel.repo}@${rel.tag}`,
    repo: `${rel.owner}/${rel.repo}`,
    release: rel.tag,
    title: meta.title,
    summary: meta.summary,
    topics: meta.topics,
    language: meta.language,
    authors: meta.authors,
    corpus: corpusFiles(p).map((f) => {
      const path = join(p.corpus, f);
      return { file: f, citation: meta.corpus[f].citation, ...(meta.corpus[f].url && { url: meta.corpus[f].url }),
        words: corpusWords[path]?.words ?? 0, sha256: sha256(path) };
    }),
    template: { version, commit: rel.commit },
    spec: {
      profile: spec.profile ?? null,
      formalize: spec.formalize ?? "selected",
      approve_breaking_changes: spec.approve_breaking_changes ?? false,
      screening: spec.screening?.enabled ?? false,
    },
    checks: { all_validate: validate.passed, checks: (validate.stats as any).checks },
    stats: {
      arguments: s.map?.arguments ?? 0,
      claims: s.map?.claims ?? 0,
      reconstructed: s.map?.reconstructed ?? 0,
      formalized: Object.values(v.arguments).filter((a) => a.formalized).length,
      supports: s.map?.supports ?? 0,
      attacks: s.map?.attacks ?? 0,
      spans: (s.annotation?.spans?.arguments ?? 0) + (s.annotation?.spans?.claims ?? 0),
      coverage: s.annotation?.coverage ?? 0,
    },
    runs: {
      runs: runStats.runs,
      sessions: runStats.sessions,
      first: runStats.first,
      last: runStats.last,
      wall_minutes: runStats.wall_minutes,
      human_turns: runStats.human_turns,
      tokens: runStats.tokens,
      models_by_role: Object.fromEntries(Object.entries(runStats.by_role).map(([r, x]) => [r, x.models])),
    },
    built: { at: new Date().toISOString(), toolkit: version, argdown: argdownVersion() },
  });
  writeJson(join(OUT, "manifest.json"), manifest);
  writeJson(join(OUT, "schema.json"), jsonSchema());

  const tar = spawnSync("tar", ["-czf", TARBALL, "-C", OUT, "."], { encoding: "utf8" });
  if (tar.status !== 0) throw new UsageError(`tar failed: ${tar.stderr || tar.error?.message}`);

  // §4.1 step 5: summary.
  const results: Result[] = [...spans.problems];
  const warn = (id: string, message: string) => results.push({ id: `showcase.${id}`, file: META, severity: "warning", message });
  if (!meta.summary.trim()) warn("no-summary", "summary is empty");
  if (!meta.topics.length) warn("no-topics", "topics is empty");
  if (!runLogs.length) warn("no-runs", `no run logs in ${RUNS}/: the gallery lists only bundles with run stats`);
  const failedChecks = Object.entries(manifest.checks.checks).filter(([, o]) => o === "FAILED").map(([c]) => c);
  if (failedChecks.length) {
    results.push({ id: "showcase.checks-failed", file: p.root, severity: "info",
      message: `recorded as failing in the bundle: ${failedChecks.join(", ")}` });
  }
  const size = treeSize(OUT);
  results.push({ id: "showcase.written", file: TARBALL, severity: "info",
    message: `${manifest.id}: ${size.files} files, ${size.bytes} bytes in ${OUT}/; ${statSync(TARBALL).size} bytes in ${TARBALL}` });
  return report("showcase", "export", results, { id: manifest.id, checks: manifest.checks.all_validate ? "passed" : "FAILED" });
}
