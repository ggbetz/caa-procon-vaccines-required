/**
 * Read the session exports in a traces folder (e2e.sh). A file that is empty
 * or not valid JSON (a failed export) is skipped and named, so one bad
 * export does not hide the results of the others.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { OcExport } from "./run-log.ts";

export function readTraces(dir: string): { exports: OcExport[]; unreadable: string[] } {
  const exports: OcExport[] = [];
  const unreadable: string[] = [];
  for (const f of readdirSync(dir).filter((f) => f.endsWith(".json")).sort()) {
    try {
      exports.push(JSON.parse(readFileSync(join(dir, f), "utf8")) as OcExport);
    } catch {
      unreadable.push(f.replace(/\.json$/, ""));
    }
  }
  return { exports, unreadable };
}

/** "; 1 trace unreadable (ses_…)", or "" when all were read. */
export function formatUnreadable(unreadable: string[]): string {
  const n = unreadable.length;
  return n ? `; ${n} trace${n > 1 ? "s" : ""} unreadable (${unreadable.join(", ")})` : "";
}
