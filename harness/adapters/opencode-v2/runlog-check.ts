/**
 * RFC 0014 §12 check for e2e.sh: one run log per root session, and the token
 * totals in runs/stats.json equal the sum over traces/.
 *
 *   tsx harness/adapters/opencode-v2/runlog-check.ts <runs-dir> <traces-dir>
 *
 * Prints three lines for summary.txt. A file, not `node -e`: `devbox run`
 * passes the command through a shell script, which expands `${…}` and quotes.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type { OcExport } from "./run-log.ts";
import { formatUnreadable, readTraces } from "./traces.ts";

const KEYS = ["input", "output", "reasoning", "cache_read", "cache_write"] as const;

export function runlogCheck(stats: any, exports: OcExport[], unreadable: string[] = []): string[] {
  const t = { input: 0, output: 0, reasoning: 0, cache_read: 0, cache_write: 0 };
  let roots = 0;
  for (const { info } of exports as any[]) {
    if (!info.parentID) roots++;
    t.input += info.tokens.input;
    t.output += info.tokens.output;
    t.reasoning += info.tokens.reasoning;
    t.cache_read += info.tokens.cache.read;
    t.cache_write += info.tokens.cache.write;
  }
  const same = KEYS.every((k) => t[k] === stats.tokens[k]);
  const k = stats.tokens;
  return [
    `${stats.runs} runs (${roots} root sessions in traces/), tokens ${same ? "equal" : "differ from"} traces/${formatUnreadable(unreadable)}`,
    `human turns ${stats.human_turns}; tool calls ${stats.tool_calls}, failed ${stats.tool_failures}, refused ${stats.tool_refusals}`,
    `tokens in ${k.input}, out ${k.output}, reasoning ${k.reasoning}, cache read ${k.cache_read}, cache write ${k.cache_write}`,
  ];
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [runs, traces] = process.argv.slice(2);
  if (!runs || !traces) throw new Error("usage: runlog-check.ts <runs-dir> <traces-dir>");
  const file = join(runs, "stats.json");
  if (!existsSync(file)) console.log("no runs/stats.json");
  else {
    const { exports, unreadable } = readTraces(traces);
    for (const line of runlogCheck(JSON.parse(readFileSync(file, "utf8")), exports, unreadable)) console.log(line);
  }
}
