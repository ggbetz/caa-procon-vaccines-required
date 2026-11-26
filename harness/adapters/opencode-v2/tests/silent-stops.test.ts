/**
 * Silent stops (silent-stops.ts) on the trimmed fixtures of run-log.test.ts
 * and on synthetic turns.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import type { OcExport } from "../run-log.ts";
import { formatSilentStops, silentStops } from "../silent-stops.ts";

const FIXTURES = join(import.meta.dirname, "fixtures");
const load = (root: string): OcExport[] =>
  readdirSync(join(FIXTURES, root)).sort().map((f) => JSON.parse(readFileSync(join(FIXTURES, root, f), "utf8")));

let t = 0;
const user = () => ({ type: "user", time: { created: ++t } });
const reply = (content: object[], finish = "stop") => ({ type: "assistant", time: { created: ++t }, finish, content });
const session = (id: string, messages: object[]) => ({ info: { id, time: { created: 0, updated: 0 } }, messages }) as OcExport;
const text = (s: string) => ({ type: "text", text: s });
const tool = { type: "tool", name: "bash", time: { created: 0 }, state: { status: "completed" } };

describe("silent stops", () => {
  it("finds the dropped tool call in the e2e 3 fixtures (critic, reasoning only)", () => {
    assert.equal(formatSilentStops(silentStops(load("ses_df66e2e48ffebCmq0d9vSscnaf"))), "1 (ses_df661f667ffeNxP9n5RP1sa7f0)");
  });

  it("classifies the last message of each turn", () => {
    const found = silentStops([
      session("report", [user(), reply([tool]), reply([text("## Report\nChanged files: a.md")])]),
      session("empty", [user(), reply([{ type: "reasoning" }, text(" ")])]),
      session("announce", [user(), reply([text("Confirmed. Now let me find the node in map.argdown.")])]),
      session("waiting", [user(), reply([text("The background critic pass is still running. I'll finalize the report when it arrives.")])]),
      session("announced-in-reasoning", [user(), reply([{ type: "reasoning", text: "Let me glob that directory." }, text("Now the reference example.")])]),
      session("report-after-reasoning", [user(), reply([{ type: "reasoning", text: "Let me write the report." }, text("## Report\nDone.")])]),
      session("tool-last",[user(), reply([text("Let me check."), tool])]),
      session("error", [user(), reply([], "error")]),
      session("two-turns", [user(), reply([]), user(), reply([text("Let me look.")]), user(), reply([text("Done.")])]),
    ]);
    assert.deepEqual([...found], [["empty", 1], ["announce", 1], ["waiting", 1], ["announced-in-reasoning", 1], ["two-turns", 2]]);
  });

  it("formats none as 0", () => assert.equal(formatSilentStops(new Map()), "0"));
});
