/**
 * Run logs (RFC 0014): schemas, file writing and run stats, adapter-neutral.
 * The adapters map their runtime's session store onto these schemas
 * (opencode: harness/adapters/opencode-v2/run-log.ts).
 *
 *   runs/<YYYYMMDD-HHMM>-<root-session-id>.json          run log (§4.1)
 *   runs/<YYYYMMDD-HHMM>-<root-session-id>.events.jsonl  event log (§4.2)
 *   runs/stats.json                                      run stats (§5), git-ignored
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";

export const SCHEMA = 1;

const time = z.iso.datetime();
const count = z.number().int().nonnegative();

export const Tokens = z.strictObject({
  input: count,
  output: count,
  reasoning: count,
  cache_read: count,
  cache_write: count,
});

export const Session = z.strictObject({
  id: z.string(),
  parent: z.string().nullable(),
  role: z.string().nullable(),
  title: z.string().nullable(),
  outcome: z.string().nullable(),
  started: time,
  ended: time,
  models: z.record(z.string(), z.strictObject({ messages: count, tokens: Tokens })),
  tool_calls: count,
  tool_failures: count,
  tool_refusals: count,
});

export const RunLog = z.strictObject({
  schema: z.literal(SCHEMA),
  id: z.string(),
  adapter: z.strictObject({ name: z.string(), runtime: z.string().nullable() }),
  template: z.strictObject({ version: z.string().nullable(), commit: z.string().nullable(), dirty: z.boolean().nullable() }),
  client: z.enum(["tui", "run"]).nullable(),
  label: z.string().nullable(),
  started: time,
  ended: time,
  human_turns: count,
  sessions: z.array(Session).min(1),
});

const ms = z.iso.datetime({ precision: 3 });

export const Event = z.discriminatedUnion("t", [
  z.strictObject({ t: z.literal("log"), schema: z.literal(SCHEMA), run: z.string() }),
  z.strictObject({ t: z.literal("human"), session: z.string(), at: ms }),
  z.strictObject({
    t: z.literal("step"),
    session: z.string(),
    start: ms,
    end: ms.nullable(),
    model: z.string(),
    tokens: Tokens.optional(), // absent when the response failed (e.g. a quota error)
    finish: z.string().nullable(),
    error: z.string().optional(), // error type only, no message
  }),
  z.strictObject({
    t: z.literal("tool"),
    session: z.string(),
    start: ms,
    end: ms.nullable(),
    tool: z.string(),
    recipe: z.string().optional(),
    role: z.string().optional(),
    child: z.string().optional(),
    status: z.enum(["ok", "refused", "failed"]),
  }),
]);

export type Tokens = z.infer<typeof Tokens>;
export type Session = z.infer<typeof Session>;
export type RunLog = z.infer<typeof RunLog>;
export type Event = z.infer<typeof Event>;

export const zeroTokens = (): Tokens => ({ input: 0, output: 0, reasoning: 0, cache_read: 0, cache_write: 0 });

export function addTokens(a: Tokens, b: Tokens): Tokens {
  return {
    input: a.input + b.input,
    output: a.output + b.output,
    reasoning: a.reasoning + b.reasoning,
    cache_read: a.cache_read + b.cache_read,
    cache_write: a.cache_write + b.cache_write,
  };
}

/** Run-log time: ISO 8601 UTC, seconds. */
export const isoSeconds = (t: number) => new Date(t).toISOString().replace(/\.\d{3}Z$/, "Z");
/** Event-log time: ISO 8601 UTC, milliseconds. */
export const isoMillis = (t: number) => new Date(t).toISOString();

/** JSON with object keys sorted at every level: the same data gives the same text. */
export function stableStringify(value: unknown, indent = 2): string {
  const sort = (v: unknown): unknown =>
    Array.isArray(v) ? v.map(sort)
    : v && typeof v === "object" ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sort((v as any)[k])]))
    : v;
  return JSON.stringify(sort(value), null, indent) + "\n";
}

// --- files --------------------------------------------------------------------

const LOG_FILE = /^\d{8}-\d{4}-(.+)\.json$/;

/** File stem of a run: `<YYYYMMDD-HHMM>-<id>` (started, UTC). */
export function runStem(log: Pick<RunLog, "id" | "started">): string {
  const s = log.started.replace(/[-:]/g, "");
  return `${s.slice(0, 8)}-${s.slice(9, 13)}-${log.id}`;
}

/** The run log file of a run ID in runsDir, if any. */
export function findRunLog(runsDir: string, id: string): string | undefined {
  if (!existsSync(runsDir)) return undefined;
  const f = readdirSync(runsDir).find((n) => LOG_FILE.exec(n)?.[1] === id);
  return f && join(runsDir, f);
}

export function readRunLog(file: string): RunLog {
  const parsed = RunLog.safeParse(JSON.parse(readFileSync(file, "utf8")));
  if (!parsed.success) throw new Error(`${file}: ${z.prettifyError(parsed.error)}`);
  return parsed.data;
}

/** All run logs in runsDir, by file name. */
export function readRunLogs(runsDir: string): RunLog[] {
  if (!existsSync(runsDir)) return [];
  return readdirSync(runsDir).filter((n) => LOG_FILE.test(n)).sort().map((n) => readRunLog(join(runsDir, n)));
}

/** Validates and writes a run's log and event log; replaces earlier files of the same run. */
export function writeRun(runsDir: string, log: RunLog, events: Event[]): string {
  const parsedLog = RunLog.parse(log);
  const lines = events.map((e, i) => {
    const r = Event.safeParse(e);
    if (!r.success) throw new Error(`run ${log.id}, event ${i + 1}: ${z.prettifyError(r.error)}`);
    return JSON.stringify(r.data);
  });
  mkdirSync(runsDir, { recursive: true });
  const old = findRunLog(runsDir, log.id);
  const stem = runStem(parsedLog);
  if (old && !old.endsWith(`${stem}.json`)) {
    unlinkSync(old);
    const oldEvents = old.replace(/\.json$/, ".events.jsonl");
    if (existsSync(oldEvents)) unlinkSync(oldEvents);
  }
  const file = join(runsDir, `${stem}.json`);
  writeFileSync(file, JSON.stringify(parsedLog, null, 2) + "\n");
  writeFileSync(join(runsDir, `${stem}.events.jsonl`), lines.join("\n") + "\n");
  return file;
}

// --- stats (§5) ---------------------------------------------------------------

export interface RunStats {
  schema: number;
  runs: number;
  sessions: number;
  first: string | null;
  last: string | null;
  wall_minutes: number;
  tokens: Tokens;
  by_model: Record<string, { sessions: number; messages: number; tokens: Tokens }>;
  by_role: Record<string, { sessions: number; tokens: Tokens; models: string[] }>;
  human_turns: number;
  tool_calls: number;
  tool_failures: number;
  tool_refusals: number;
}

/** Totals over run logs (§5). Order-independent. */
export function computeStats(logs: RunLog[]): RunStats {
  const s: RunStats = {
    schema: SCHEMA, runs: logs.length, sessions: 0, first: null, last: null, wall_minutes: 0,
    tokens: zeroTokens(), by_model: {}, by_role: {}, human_turns: 0, tool_calls: 0, tool_failures: 0, tool_refusals: 0,
  };
  let wallMs = 0;
  for (const log of logs) {
    if (s.first === null || log.started < s.first) s.first = log.started;
    if (s.last === null || log.ended > s.last) s.last = log.ended;
    wallMs += Date.parse(log.ended) - Date.parse(log.started);
    s.human_turns += log.human_turns;
    for (const ses of log.sessions) {
      s.sessions++;
      s.tool_calls += ses.tool_calls;
      s.tool_failures += ses.tool_failures;
      s.tool_refusals += ses.tool_refusals;
      const role = ses.role ?? "unknown";
      const r = (s.by_role[role] ??= { sessions: 0, tokens: zeroTokens(), models: [] });
      r.sessions++;
      for (const [ref, m] of Object.entries(ses.models)) {
        const bm = (s.by_model[ref] ??= { sessions: 0, messages: 0, tokens: zeroTokens() });
        bm.sessions++;
        bm.messages += m.messages;
        bm.tokens = addTokens(bm.tokens, m.tokens);
        r.tokens = addTokens(r.tokens, m.tokens);
        s.tokens = addTokens(s.tokens, m.tokens);
        if (!r.models.includes(ref)) r.models.push(ref);
      }
    }
  }
  for (const r of Object.values(s.by_role)) r.models.sort();
  s.wall_minutes = Math.round(wallMs / 60000);
  return s;
}

/** Rewrites runs/stats.json from all run logs in runsDir. */
export function writeStats(runsDir: string): RunStats {
  const stats = computeStats(readRunLogs(runsDir));
  mkdirSync(runsDir, { recursive: true });
  writeFileSync(join(runsDir, "stats.json"), stableStringify(stats));
  return stats;
}
