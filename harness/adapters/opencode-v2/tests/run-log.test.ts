/**
 * Checks of RFC 0014 §12 for the opencode exporter: mapping, consistency,
 * refusals, catch-up, stats, launcher, lint.
 *
 * Fixtures: two real runs of the e2e of 2026-11-23, one file per session as
 * `opencode session export` gives it, trimmed: text, tool inputs and outputs,
 * prompts and reasoning removed; the shell command and the subagent's agent,
 * background flag and session ID kept; directory and project ID replaced.
 *   ses_df66e2e48… "e2e 3": 10 sessions, a background delegation, grandchildren, refusals
 *   ses_df65c5a15… "e2e 4": 8 sessions, quota errors without tokens, failed delegations
 * expected/ holds the run logs and event logs they give (UPDATE_EXPECTED=1 rewrites them).
 */
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { loadManifest, runsGrants } from "../../manifest.ts";
import { computeStats, type Event, readRunLogs, type RunLog, stableStringify, type Tokens, writeRun, writeStats } from "../../run-log.ts";
import { bareRecipe, exportRuns, mapRun, type OcExport, type RunListing, type RunMeta } from "../run-log.ts";

const HERE = import.meta.dirname;
const FIXTURES = join(HERE, "fixtures");
const EXPECTED = join(HERE, "expected");
const E2E3 = "ses_df66e2e48ffebCmq0d9vSscnaf";
const E2E4 = "ses_df65c5a15ffeG8Pz81hShAczP8";
const META: RunMeta = { runtime: "opencode 2.2.7", template: { version: "0.2.0", commit: "abc1234", dirty: false }, client: "run", label: "e2e" };

const load = (root: string): OcExport[] =>
  readdirSync(join(FIXTURES, root)).sort().map((f) => JSON.parse(readFileSync(join(FIXTURES, root, f), "utf8")));
const listing = (root: string): RunListing => {
  const s = load(root);
  return { id: root, sessions: s.map((x) => x.info.id), updated: Math.max(...s.map((x) => x.info.time.updated)), version: "2.2.7" };
};
const sessionById = new Map([...load(E2E3), ...load(E2E4)].map((s) => [s.info.id, s]));
const tmp = () => mkdtempSync(join(tmpdir(), "run-log-"));
const tokensOf = (t: OcExport["info"] & { tokens?: any }): Tokens =>
  ({ input: t.tokens.input, output: t.tokens.output, reasoning: t.tokens.reasoning, cache_read: t.tokens.cache.read, cache_write: t.tokens.cache.write });
const sum = (ts: Tokens[]): Tokens => ts.reduce((a, b) => ({
  input: a.input + b.input, output: a.output + b.output, reasoning: a.reasoning + b.reasoning,
  cache_read: a.cache_read + b.cache_read, cache_write: a.cache_write + b.cache_write,
}), { input: 0, output: 0, reasoning: 0, cache_read: 0, cache_write: 0 });

describe("mapping", () => {
  for (const root of [E2E3, E2E4]) {
    it(`${root} gives the expected run log and event log`, () => {
      const { log, events } = mapRun(load(root), META);
      const dir = tmp();
      const file = writeRun(dir, log, events);
      const name = file.slice(dir.length + 1).replace(/\.json$/, "");
      const got = { log: readFileSync(file, "utf8"), events: readFileSync(join(dir, `${name}.events.jsonl`), "utf8") };
      if (process.env.UPDATE_EXPECTED) {
        mkdirSync(EXPECTED, { recursive: true });
        writeFileSync(join(EXPECTED, `${name}.json`), got.log);
        writeFileSync(join(EXPECTED, `${name}.events.jsonl`), got.events);
      }
      assert.equal(got.log, readFileSync(join(EXPECTED, `${name}.json`), "utf8"));
      assert.equal(got.events, readFileSync(join(EXPECTED, `${name}.events.jsonl`), "utf8"));
      // No content, paths or project IDs.
      for (const text of [got.log, got.events]) assert.doesNotMatch(text, /\/project|projectID|"project"|"text"|"prompt"|"command"/);
    });
  }

  it("matches counts taken from the raw exports with jq", () => {
    const e3 = mapRun(load(E2E3), META).log;
    const e4 = mapRun(load(E2E4), META).log;
    const total = (log: RunLog, k: "tool_calls" | "tool_failures" | "tool_refusals") => log.sessions.reduce((n, s) => n + s[k], 0);
    assert.deepEqual([e3.sessions.length, total(e3, "tool_calls"), total(e3, "tool_failures"), total(e3, "tool_refusals")], [10, 419, 5, 9]);
    assert.deepEqual([e4.sessions.length, total(e4, "tool_calls"), total(e4, "tool_failures"), total(e4, "tool_refusals")], [8, 245, 6, 12]);
    // Human turns: `user` messages of the root only (not idle, synthetic or the children's prompts).
    assert.equal(e3.human_turns, 1);
    assert.equal(e4.human_turns, 1);
    assert.equal(e3.started, "2026-11-23T18:01:21Z");
    assert.equal(e4.sessions.find((s) => s.id === E2E4)?.outcome, "failed");
  });

  it("allows steps without tokens (quota errors)", () => {
    const steps = mapRun(load(E2E4), META).events.filter((e) => e.t === "step" && !e.tokens);
    assert.equal(steps.length, 3);
    for (const s of steps) assert.deepEqual([s.t === "step" && s.finish, s.t === "step" && s.error], ["error", "provider.quota"]);
  });

  it("takes a background delegation's end from the child session", () => {
    const { events } = mapRun(load(E2E3), META);
    const child = "ses_df662d4fcffeeJekDptBZSdcLD";
    const tool = events.find((e) => e.t === "tool" && e.child === child);
    assert.ok(tool && tool.t === "tool");
    assert.equal(tool.role, "research-assistant");
    // The tool part completed at once (18:13:44.846); the child worked until 18:17:27.
    const childSteps = events.filter((e) => e.t === "step" && e.session === child);
    const last = childSteps.at(-1);
    assert.ok(last?.t === "step" && last.end);
    // The child's last step, or its idle message just after.
    const lag = Date.parse(tool.end!) - Date.parse(last.end);
    assert.ok(lag >= 0 && lag < 1000, `lag ${lag} ms`);
    assert.ok(Date.parse(tool.end!) - Date.parse(tool.start) > 60_000);
  });

  it("records the recipe of bare just calls only", () => {
    assert.equal(bareRecipe("just map-validate"), "map-validate");
    assert.equal(bareRecipe("just map-inspect | head -n 250"), "map-inspect");
    assert.equal(bareRecipe(`just file-grep work 'a|b' --limit 5`), "file-grep");
    assert.equal(bareRecipe(`just file-grep work "x;y"`), "file-grep");
    assert.equal(bareRecipe(`just file-grep work/reconstructions/arguments 'Mitigation Primacy|Don'"'"'t Take Apparent Strength|be wary'`), "file-grep");
    assert.equal(bareRecipe(`just file-grep work '$(x)'`), "file-grep");
    assert.equal(bareRecipe("just file-grep work `x`"), undefined);
    assert.equal(bareRecipe("just map-lint && just map-validate"), undefined);
    assert.equal(bareRecipe("just alignment-validate | grep warning"), undefined);
    assert.equal(bareRecipe(`just file-grep work "$(cat x)"`), undefined);
    assert.equal(bareRecipe("just --list"), undefined);
    assert.equal(bareRecipe("ls work"), undefined);
  });

  it("puts events in time order after the log line", () => {
    const { events } = mapRun(load(E2E3), META);
    assert.deepEqual(events[0], { t: "log", schema: 1, run: E2E3 });
    const at = (e: Event) => Date.parse(e.t === "human" ? e.at : e.t === "log" ? "" : e.start);
    for (let i = 2; i < events.length; i++) assert.ok(at(events[i - 1]) <= at(events[i]));
  });
});

describe("consistency", () => {
  for (const root of [E2E3, E2E4]) {
    it(`${root}: step tokens and tool counts add up to the run log`, () => {
      const { log, events } = mapRun(load(root), META);
      for (const s of log.sessions) {
        const steps = events.filter((e) => e.t === "step" && e.session === s.id).map((e) => (e.t === "step" && e.tokens) || sum([]));
        const logged = sum(Object.values(s.models).map((m) => m.tokens));
        assert.deepEqual(sum(steps), logged, s.id);
        assert.deepEqual(logged, tokensOf(sessionById.get(s.id)!.info as any), `${s.id}: info.tokens`);
        const tools = events.filter((e) => e.t === "tool" && e.session === s.id);
        const by = (st: string) => tools.filter((e) => e.t === "tool" && e.status === st).length;
        assert.deepEqual([tools.length, by("failed"), by("refused")], [s.tool_calls, s.tool_failures, s.tool_refusals], s.id);
        const messages = Object.values(s.models).reduce((n, m) => n + m.messages, 0);
        assert.equal(events.filter((e) => e.t === "step" && e.session === s.id).length, messages);
      }
    });
  }
});

describe("refusals", () => {
  it("permission.rejected gives refused, other errors failed", () => {
    for (const root of [E2E3, E2E4]) {
      const raw = load(root).flatMap((s) => s.messages.flatMap((m) => (m.content ?? []) as any[]).filter((p) => p.type === "tool"));
      const { events } = mapRun(load(root), META);
      const tools = events.filter((e) => e.t === "tool");
      assert.equal(tools.length, raw.length);
      const expect = (p: any) => p.state.status === "completed" ? "ok" : p.state.error?.type === "permission.rejected" ? "refused" : "failed";
      const want = raw.map(expect).sort();
      const got = tools.map((e) => (e.t === "tool" ? e.status : "")).sort();
      assert.deepEqual(got, want);
      assert.ok(got.includes("refused") && got.includes("failed"));
    }
  });
});

describe("catch-up", () => {
  it("writes runs with no log or updated after their log, and nothing else", () => {
    const runsDir = tmp();
    const runs = [listing(E2E3), listing(E2E4)];
    let reads = 0;
    const run = (rs: RunListing[]) => exportRuns({
      runsDir, listRuns: () => rs, template: META.template,
      readSession: (id) => { reads++; return sessionById.get(id)!; },
    });
    assert.equal(run(runs).written.length, 2);
    assert.equal(reads, 18);
    reads = 0;
    assert.deepEqual([run(runs).written.length, reads], [0, 0]);
    // Updated after the log's end (e.g. `opencode --continue`): only that run.
    const bumped = [{ ...runs[0], updated: runs[0].updated + 5000 }, runs[1]];
    const w = run(bumped).written;
    assert.equal(w.length, 1);
    assert.match(w[0], new RegExp(E2E3));
    // Within the same second as the log's end: up to date.
    assert.equal(run([{ ...runs[1], updated: runs[1].updated + 1 }]).written.length, 0);
    // A run missing its log (crash, kill) is written on the next export.
    const e4 = readdirSync(runsDir).find((f) => f.endsWith(`${E2E4}.json`))!;
    unlinkSync(join(runsDir, e4));
    assert.equal(run(runs).written.length, 1);
    assert.ok(existsSync(join(runsDir, e4)));
    assert.equal(readRunLogs(runsDir).length, 2);
  });

  it("gives client and label to runs updated since the launch only", () => {
    const runsDir = tmp();
    const runs = [listing(E2E3), listing(E2E4)];
    exportRuns({ runsDir, listRuns: () => runs, template: META.template, readSession: (id) => sessionById.get(id)!,
      client: "run", label: "e2e", since: runs[1].updated - 1 });
    const logs = Object.fromEntries(readRunLogs(runsDir).map((l) => [l.id, l]));
    assert.deepEqual([logs[E2E3].client, logs[E2E3].label], [null, null]);
    assert.deepEqual([logs[E2E4].client, logs[E2E4].label], ["run", "e2e"]);
    // A later export by hand keeps them.
    exportRuns({ runsDir, listRuns: () => [{ ...runs[1], updated: runs[1].updated + 5000 }], template: META.template,
      readSession: (id) => sessionById.get(id)! });
    const again = readRunLogs(runsDir).find((l) => l.id === E2E4)!;
    assert.deepEqual([again.client, again.label], ["run", "e2e"]);
  });
});

describe("stats", () => {
  it("same logs give the same file; totals are the sums over the run logs", () => {
    const runsDir = tmp();
    const logs = [E2E3, E2E4].map((r) => mapRun(load(r), META));
    for (const { log, events } of logs) writeRun(runsDir, log, events);
    writeStats(runsDir);
    const first = readFileSync(join(runsDir, "stats.json"), "utf8");
    writeStats(runsDir);
    assert.equal(readFileSync(join(runsDir, "stats.json"), "utf8"), first);
    const runLogs = logs.map((l) => l.log);
    assert.equal(stableStringify(computeStats([...runLogs].reverse())), first);

    const stats = JSON.parse(first);
    const sessions = runLogs.flatMap((l) => l.sessions);
    assert.equal(stats.runs, 2);
    assert.equal(stats.sessions, 18);
    assert.equal(stats.human_turns, 2);
    assert.deepEqual(stats.tokens, sum(sessions.flatMap((s) => Object.values(s.models).map((m) => m.tokens))));
    assert.deepEqual(stats.tokens, sum([...sessionById.values()].map((s) => tokensOf(s.info as any))));
    for (const k of ["tool_calls", "tool_failures", "tool_refusals"] as const) {
      assert.equal(stats[k], sessions.reduce((n, s) => n + s[k], 0));
    }
    assert.equal(stats.first, "2026-11-23T18:01:21Z");
    assert.equal(stats.last, runLogs[1].ended);
    assert.equal(stats.by_role["project-manager"].sessions, 2);
    assert.deepEqual(Object.keys(stats.by_model), ["ki-toolbox-scc/kit.glm-5.3-flash"]);
    assert.equal(stats.by_model["ki-toolbox-scc/kit.glm-5.3-flash"].sessions, 18);
  });
});

describe("launcher", () => {
  // A copy of bin/opencode in a fake tree: opencode and tsx are stubs that log their arguments.
  const setup = () => {
    const root = tmp();
    const log = join(root, "calls.log");
    const put = (path: string, body: string) => {
      mkdirSync(join(root, path, ".."), { recursive: true });
      writeFileSync(join(root, path), body);
      chmodSync(join(root, path), 0o755);
    };
    mkdirSync(join(root, "harness/adapters/opencode-v2/bin"), { recursive: true });
    copyFileSync(join(HERE, "../bin/opencode"), join(root, "harness/adapters/opencode-v2/bin/opencode"));
    put("harness/adapters/opencode-v2/node_modules/.bin/opencode",
      `#!/bin/sh\n[ "$1" = service ] && exit 0\necho "opencode $*" >> "${log}"\n[ -n "$SLEEP" ] && sleep "$SLEEP"\nexit "\${FAKE_RC:-0}"\n`);
    put("harness/adapters/node_modules/.bin/tsx",
      `#!/bin/sh\necho "tsx $*" >> "${log}"\ncase "$1" in *run-log.ts) [ -n "$EXPORT_SLEEP" ] && sleep "$EXPORT_SLEEP"; echo "export done" >> "${log}"; exit "\${EXPORT_RC:-0}";; esac\n`);
    const run = (args: string[], env: Record<string, string> = {}) => {
      if (existsSync(log)) unlinkSync(log);
      const r = spawnSync("sh", [join(root, "harness/adapters/opencode-v2/bin/opencode"), ...args], {
        env: { PATH: process.env.PATH!, HOME: root, ...env }, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"],
      });
      const calls = existsSync(log) ? readFileSync(log, "utf8").trim().split("\n").filter((l) => l !== "export done") : [];
      return { code: r.status, stderr: r.stderr, calls };
    };
    return Object.assign(run, { root, log });
  };

  it("exports after exit code 0 and non-zero, and passes the code through", () => {
    const run = setup();
    for (const rc of [0, 3]) {
      const r = run(["run", "--agent", "x", "hello"], { FAKE_RC: String(rc) });
      assert.equal(r.code, rc);
      assert.equal(r.calls.length, 3, r.calls.join("\n"));
      assert.match(r.calls[0], /generate\.ts --quiet$/);
      assert.equal(r.calls[1], "opencode run --standalone --agent x hello");
      assert.match(r.calls[2], /run-log\.ts --client run --since \d{13}$/);
    }
  });

  it("keeps opencode's exit code when the export fails", () => {
    const r = setup()(["run", "hi"], { FAKE_RC: "2", EXPORT_RC: "1" });
    assert.equal(r.code, 2);
    assert.match(r.stderr, /run log export failed/);
  });

  it("Ctrl-C stops opencode, not the export", async () => {
    const run = setup();
    const { root, log } = run;
    const child = spawn("sh", [join(root, "harness/adapters/opencode-v2/bin/opencode"), "run", "hi"], {
      env: { PATH: process.env.PATH!, HOME: root, SLEEP: "10", EXPORT_SLEEP: "1" }, detached: true, stdio: "ignore",
    });
    const exited = new Promise<number | null>((done) => child.on("exit", (code) => done(code)));
    const until = async (re: RegExp) => {
      for (let i = 0; i < 100 && !(existsSync(log) && re.test(readFileSync(log, "utf8"))); i++) await new Promise((r) => setTimeout(r, 50));
    };
    await until(/^opencode run/m);
    process.kill(-child.pid!, "SIGINT"); // stops opencode
    await until(/run-log\.ts/);
    process.kill(-child.pid!, "SIGINT"); // during the export: ignored
    assert.equal(await exited, 130);
    assert.match(readFileSync(log, "utf8"), /export done/);
  });

  it("marks the TUI as client tui and does not export after other commands", () => {
    const run = setup();
    assert.match(run([]).calls.at(-1)!, /run-log\.ts --client tui /);
    const r = run(["session", "export", "--standalone", "ses_x"], { FAKE_RC: "4" });
    assert.equal(r.code, 4);
    assert.deepEqual(r.calls, ["opencode session export --standalone ses_x"]);
  });
});

describe("lint: runs/ is off limits", () => {
  it("the manifest grants runs/ to no role", () => {
    assert.deepEqual(runsGrants(loadManifest()), []);
  });

  it("flags read and write paths reaching runs/ and grants of run-log", () => {
    const m = loadManifest();
    const role = Object.values(m.roles)[0];
    const id = Object.keys(m.roles)[0];
    const flagged = (patch: Partial<typeof role>) => runsGrants({ ...m, roles: { [id]: { ...role, ...patch } } });
    assert.equal(flagged({ read: ["runs/"] }).length, 1);
    assert.equal(flagged({ read: ["runs/20261123-0943-ses_x.json"] }).length, 1);
    assert.equal(flagged({ read: ["./"] }).length, 1);
    assert.equal(flagged({ write: ["runs/stats.json"] }).length, 1);
    assert.equal(flagged({ recipes: ["run-*"] }).length, 1);
    assert.equal(flagged({ recipes: ["*-log"] }).length, 1);
    assert.equal(flagged({ read: ["work/", "corpus/"], recipes: ["map-*"] }).length, 0);
  });
});
