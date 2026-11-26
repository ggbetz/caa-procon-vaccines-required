/**
 * Silent stops: turns that end without a tool call and without a report.
 *
 * A turn is the run of assistant messages after a user message. It counts as
 * a silent stop when its last assistant message has `finish: stop`, no tool
 * part, and a text that is missing or blank, announces a next step
 * ("Now let me …"), or reports waiting on a delegation; or a one-line text
 * (≤ 300 characters) after reasoning that ends announcing a step ("Let me
 * glob that directory." → "Now the reference example."). A text part without
 * `text` (trimmed test fixtures) does not count.
 *
 *   tsx harness/adapters/opencode-v2/silent-stops.ts <traces-dir>
 *
 * Prints `N (session×count, …)`; e2e.sh writes it to summary.txt.
 */
import { pathToFileURL } from "node:url";
import type { OcExport } from "./run-log.ts";
import { formatUnreadable, readTraces } from "./traces.ts";

const ANNOUNCE = /^(now,? |next,? |first,? )?(let me|i('ll| will) now)\b/i;
const STEP = /\b(let me|i('ll| will))\b/i;
const WAITING =/\b(still running|pausing until|waiting (for|on|until)|(finali[sz]e|continue) .* when .* (arrives|completes|finishes))\b/i;

type Part = { type: string; text?: string };

const lastSentence = (s: string) => s.split(/(?<=[.!?:])\s+/).pop() ?? "";

function silent(parts: Part[]): boolean {
  if (parts.some((p) => p.type === "tool")) return false;
  const texts = parts.filter((p) => p.type === "text");
  if (texts.length === 0) return true;
  if (texts.some((p) => p.text === undefined)) return false;
  const text = texts.map((p) => p.text).join("\n").trim();
  const reasoning = parts.filter((p) => p.type === "reasoning").map((p) => p.text ?? "").join("\n").trim();
  return (
    text === "" ||
    ANNOUNCE.test(lastSentence(text)) ||
    WAITING.test(text.slice(-400)) ||
    (!text.includes("\n") && text.length <= 300 && STEP.test(lastSentence(reasoning)))
  );
}

/** Silent stops per session ID (sessions without any are left out). */
export function silentStops(exports: OcExport[]): Map<string, number> {
  const found = new Map<string, number>();
  for (const s of exports) {
    const msgs = [...s.messages].sort((a, b) => a.time.created - b.time.created);
    let last: (typeof msgs)[number] | undefined;
    const close = () => {
      if (last?.finish === "stop" && silent((last.content ?? []) as Part[])) found.set(s.info.id, (found.get(s.info.id) ?? 0) + 1);
      last = undefined;
    };
    for (const m of msgs) {
      if (m.type === "user") close();
      else if (m.type === "assistant") last = m;
    }
    close();
  }
  return found;
}

export function formatSilentStops(found: Map<string, number>): string {
  const n = [...found.values()].reduce((a, b) => a + b, 0);
  const ids = [...found].map(([id, c]) => (c > 1 ? `${id}×${c}` : id)).join(", ");
  return n ? `${n} (${ids})` : "0";
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dir = process.argv[2];
  if (!dir) throw new Error("usage: silent-stops.ts <traces-dir>");
  const { exports, unreadable } = readTraces(dir);
  console.log(formatSilentStops(silentStops(exports)) + formatUnreadable(unreadable));
}
