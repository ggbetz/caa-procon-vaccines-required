/**
 * Unreadable trace files (traces.ts) and the run-log check (runlog-check.ts).
 */
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { runlogCheck } from "../runlog-check.ts";
import { formatUnreadable, readTraces } from "../traces.ts";

const tokens = (n: number) => ({ input: n, output: n, reasoning: n, cache: { read: n, write: n } });
const session = (id: string, n: number, parentID?: string) => ({ info: { id, parentID, tokens: tokens(n) }, messages: [] });

describe("traces", () => {
  it("skips and names empty or broken exports", () => {
    const dir = mkdtempSync(join(tmpdir(), "traces-"));
    writeFileSync(join(dir, "ses_a.json"), JSON.stringify(session("ses_a", 1)));
    writeFileSync(join(dir, "ses_b.json"), "");
    writeFileSync(join(dir, "ses_c.json"), "{");
    writeFileSync(join(dir, "sessions.tsv"), "ses_a\n");
    const { exports, unreadable } = readTraces(dir);
    assert.deepEqual(exports.map((e: any) => e.info.id), ["ses_a"]);
    assert.deepEqual(unreadable, ["ses_b", "ses_c"]);
    assert.equal(formatUnreadable(unreadable), "; 2 traces unreadable (ses_b, ses_c)");
    assert.equal(formatUnreadable([]), "");
  });

  it("run-log check compares token totals and counts root sessions", () => {
    const k = { input: 3, output: 3, reasoning: 3, cache_read: 3, cache_write: 3 };
    const stats = { runs: 1, human_turns: 0, tool_calls: 5, tool_failures: 1, tool_refusals: 0, tokens: k };
    const exports = [session("root", 1), session("child", 2, "root")] as any;
    const [first, second] = runlogCheck(stats, exports);
    assert.equal(first, "1 runs (1 root sessions in traces/), tokens equal traces/");
    assert.equal(second, "human turns 0; tool calls 5, failed 1, refused 0");
    assert.match(runlogCheck(stats, exports.slice(0, 1), ["x"])[0], /tokens differ from traces\/; 1 trace unreadable \(x\)/);
  });
});
