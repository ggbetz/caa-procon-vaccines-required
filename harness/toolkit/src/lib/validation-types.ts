/**
 * Argdown indexing conventions (assumptions used across validators/plugins):
 *
 * 1) Statements in an Argdown argument are consecutively numbered starting at 1
 *    (i.e., labels are 1-based).
 * 2) The actual (0-based) index `i` of a statement in its `pcs` array equals
 *    its 1-based label minus one: `i === label - 1`.
 * 3) The `from` arrays in inference metadata reference 1-based statement
 *    labels (not 0-based indices).
 *
 * Validators and plugins in this repository assume these conventions. If your
 * Argdown exporter uses a different indexing scheme, normalize labels upstream
 * (or adapt the validators to detect and adjust) before running these checks.
 */
export type CheckType =
  | "tree" | "syntax" | "validity" | "relevance" | "generic"
  | "formalization.relation-fails" | "formalization.relation-unknown"
  | "formalization.relation-unchecked" | "formalization.formula-clash"
  | "formalization.gloss-missing";
export type Status = "pass" | "error" | "warning" | "info";

export type StatementRole = "premise" | "intermediary-conclusion" | "main-conclusion";

export const statementRoles = [
  "premise",
  "intermediary-conclusion",
  "main-conclusion",
] as const;

export function isStatementRole(x: unknown): x is StatementRole {
  return typeof x === "string" && (statementRoles as readonly string[]).includes(x);
}

export interface Location {
  argument?: string;
  line?: number;
  statementNumber?: number;  // one-based
}

export interface ValidationResult {
  checkType: CheckType;
  status: Status;
  location: Location;
  message: string;
}

export interface ValidationReport {
  checkType: CheckType;
  passed: boolean;
  results: ValidationResult[];
  summary: {
    total: number;
    passed: number;
    errors: number;
    warnings: number;
  };
}