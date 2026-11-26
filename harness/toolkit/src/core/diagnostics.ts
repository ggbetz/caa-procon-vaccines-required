/**
 * Uniform diagnostics (RFC 0004, D7): every `caa` command returns one Report.
 * Exit codes: 0 pass, 1 validation failure, 2 usage or environment error.
 */
import { z } from "zod";

export const Severity = z.enum(["error", "warning", "info"]);

export const Result = z.object({
  id: z.string(), // rule id, e.g. "ids.format"
  file: z.string(),
  line: z.number().int().optional(),
  severity: Severity,
  message: z.string(),
  attribute: z.string().optional(), // framework-of-reference attribute (A–E)
});

export const Report = z.object({
  tool: z.literal("caa"),
  artifact: z.string(),
  check: z.string(),
  passed: z.boolean(),
  results: z.array(Result),
  summary: z.object({ errors: z.number(), warnings: z.number(), infos: z.number() }),
  stats: z.record(z.string(), z.unknown()).optional(),
  text: z.string().optional(), // a view printed as is (e.g. `map inspect`)
  note: z.string().optional(), // appended to the summary line (e.g. open judgment questions)
});

export type Result = z.infer<typeof Result>;
export type Report = z.infer<typeof Report>;

/** Thrown for exit code 2: bad arguments or missing environment (files, binaries). */
export class UsageError extends Error {}

export function report(
  artifact: string,
  check: string,
  results: Result[],
  stats?: Record<string, unknown>,
): Report {
  const count = (s: string) => results.filter((r) => r.severity === s).length;
  const summary = { errors: count("error"), warnings: count("warning"), infos: count("info") };
  return { tool: "caa", artifact, check, passed: summary.errors === 0, results, summary, ...(stats && { stats }) };
}

export function formatText(r: Report): string {
  const lines = r.results.map(
    (x) => `${x.file}${x.line ? `:${x.line}` : ""}: ${x.severity} [${x.id}] ${x.message}`,
  );
  if (r.stats) lines.push(JSON.stringify(r.stats, null, 2));
  if (r.text) lines.push(r.text, "");
  const { errors, warnings } = r.summary;
  const counts = `(${errors} errors, ${warnings} warnings)`;
  const outcome = r.passed ? "passed" : "FAILED";
  lines.push(`${r.artifact} ${r.check}: ${r.note ? `${outcome}: checks ${counts}; ${r.note}` : `${outcome} ${counts}`}`);
  return lines.join("\n");
}
