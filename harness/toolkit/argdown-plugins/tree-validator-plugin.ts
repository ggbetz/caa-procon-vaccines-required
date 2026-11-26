import { IArgdownPlugin, IArgdownRequest, IArgdownResponse, IArgdownLogger } from "@argdown/core";
import { ValidationResult, isStatementRole } from "../src/lib/validation-types";

/**
 * Validates inference tree structure in Argdown reconstructions.
 *
 * For each argument's premise-conclusion structure (pcs), checks:
 *  1. Missing 'from' key in inference metadata -> error
 *  2. 'from' not an array -> error
 *  3. 'from' elements not positive integers -> error
 *  4. Duplicate indices in 'from' -> error
 *  5. Index out of range (> pcs.length) -> error
 *  6. Forward reference (index >= conclusionIndex) -> error
 *  7. Premise/intermediate conclusion not used in any 'from' -> warning
 *
 * Indexing assumptions (canonical contract):
 *  - Statement labels in Argdown are 1-based (first statement = 1).
 *  - The 0-based index `i` into the `pcs` array equals `label - 1`.
 *  - `from` arrays reference 1-based statement labels (not 0-based indices).
 *
 * Validators in this plugin assume the above mapping; normalize upstream if
 * your Argdown exporter uses a different scheme.
 *
 * Output: response.treeValidation = ValidationResult[]
 */
export class TreeValidatorPlugin implements IArgdownPlugin {
  name = "TreeValidatorPlugin";

  constructor() { }

  run(request: IArgdownRequest, response: IArgdownResponse, logger: IArgdownLogger): void {
    const results: ValidationResult[] = [];

    const argumentsMap = ((response as any).arguments ?? {}) as Record<
      string,
      { pcs?: unknown[]; title?: string }
    >;

    for (const [argName, argument] of Object.entries(argumentsMap)) {
      const pcs = (argument.pcs ?? []) as unknown[];
      const argLabel = argument.title ?? argName;

      if (pcs.length === 0) continue;

      // collect all premise/intermediate-conclusion indices used in any from
      // stored as zero-based indices (from entries are 1-based labels)
      const usedInFromZeroBased = new Set<number>();

      for (let i = 0; i < pcs.length; i++) {
        const stmt = pcs[i] as Record<string, unknown>;
        const inference = stmt.inference as
          | { data?: { from?: unknown[] }; conclusionIndex?: number }
          | undefined;

        if (!inference) continue;

        const from = inference.data?.from as unknown[] | undefined;
        const conclusionIdxRaw = inference.conclusionIndex;
        const conclusionIdx = typeof conclusionIdxRaw === "number" ? conclusionIdxRaw : undefined;

        const line = typeof stmt.startLine === "number" ? stmt.startLine : undefined;

        // Rule 1: from exists
        if (from === undefined) {
          results.push({
            checkType: "tree",
            status: "error",
            location: { argument: argLabel, line },
            message: `Missing 'from' in inference${line ? ` at line ${line}` : ""}.`,
          });
          continue;
        }

        // Rule 2: from must be an array
        if (!Array.isArray(from)) {
          results.push({
            checkType: "tree",
            status: "error",
            location: { argument: argLabel, line },
            message: `Expected 'from' to be an array, got ${typeof from}.`,
          });
          continue;
        }

        // Rules 3, 3.5, 4, 5: check each from entry
        const seen = new Set<number>();
        for (const fromLabelRaw of from as any[]) {
          const fromLabel = fromLabelRaw as number;

          // Rule 3: must be positive integer
          if (!Number.isInteger(fromLabel) || fromLabel <= 0) {
            results.push({
              checkType: "tree",
              status: "error",
              location: {
                argument: argLabel,
                line,
                statementNumber: typeof fromLabel === "number" ? fromLabel : undefined,
              },
              message: `Invalid premise index${typeof fromLabel === "number" ? `: ${fromLabel}` : ""} (must be a positive integer).`,
            });
            continue;
          }

          // Rule 3.5: no duplicates
          if (seen.has(fromLabel)) {
            results.push({
              checkType: "tree",
              status: "error",
              location: {
                argument: argLabel,
                line,
                statementNumber: fromLabel,
              },
              message: `Duplicate premise index in 'from': ${fromLabel}.`,
            });
          }
          seen.add(fromLabel);

          // Rule 4: index in valid range
          if (fromLabel > pcs.length) {
            results.push({
              checkType: "tree",
              status: "error",
              location: {
                argument: argLabel,
                line,
                statementNumber: fromLabel,
              },
              message: `Premise index ${fromLabel} out of range (pcs has ${pcs.length} statements).`,
            });
            continue;
          }

          // Rule 5: no forward references (only when conclusionIndex is known)
          const stmtIndex = fromLabel - 1;
          if (typeof conclusionIdx === "number" && stmtIndex >= conclusionIdx) {
            results.push({
              checkType: "tree",
              status: "error",
              location: {
                argument: argLabel,
                line,
                statementNumber: fromLabel,
              },
              message: `Conclusion ${conclusionIdx + 1} is inferred from later proposition ${fromLabel}.`,
            });
          }

          // Collect for rule 6 (store zero-based index)
          usedInFromZeroBased.add(stmtIndex);
        }
      }

      // Rule 6: every non-final-conclusion must appear in some from
      for (let i = 0; i < pcs.length; i++) {
        const stmt = pcs[i] as Record<string, unknown>;
        const roleRaw = stmt.role;
        const role = isStatementRole(roleRaw) ? roleRaw : undefined;
        if (role === "main-conclusion") continue;

        if (!usedInFromZeroBased.has(i)) {
          const term = role === "intermediary-conclusion" ? "Intermediate conclusion" : "Proposition";
          const line = typeof stmt.startLine === "number" ? stmt.startLine : undefined;
          results.push({
            checkType: "tree",
            status: "warning",
            location: { argument: argLabel, line, statementNumber: i + 1 },
            message: `${term} (${i + 1}) is not used in any inference.`,
          });
        }
      }
    }

    (response as any).treeValidation = results;
  }
}