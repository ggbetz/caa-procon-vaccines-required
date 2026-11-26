/** Runs the `cue` CLI and maps its error output to diagnostics. */
import { spawnSync } from "node:child_process";
import { UsageError, type Result } from "./diagnostics.ts";

export function cue(args: string[]): { status: number; out: string } {
  const run = spawnSync("cue", args, { encoding: "utf8" });
  if (run.error) throw new UsageError("cue not found in PATH");
  return { status: run.status ?? 2, out: run.stdout + run.stderr };
}

/**
 * CUE error output -> results on `file`: each error is a header line followed
 * by indented positions; the first .cue position (the violated constraint or
 * the syntax error) is cited.
 */
export function cueErrors(out: string, file: string, id: string): Result[] {
  const results: Result[] = [];
  for (const line of out.split("\n")) {
    if (!line.trim()) continue;
    if (!/^\s/.test(line)) results.push({ id, file, severity: "error", message: line.replace(/:$/, "") });
    else if (results.length && !results.at(-1)!.message.includes(" (at ") && /\.cue:\d+/.test(line)) {
      results.at(-1)!.message += ` (at ${line.trim().replace(/^\.\//, "")})`;
    }
  }
  return results.length ? results : [{ id, file, severity: "error", message: out.trim() || "cue failed" }];
}

/** `cue vet FILES...` -> error results on `file`. */
export function cueVet(files: string[], file: string, id: string): Result[] {
  const { status, out } = cue(["vet", ...files]);
  return status === 0 ? [] : cueErrors(out, file, id);
}
