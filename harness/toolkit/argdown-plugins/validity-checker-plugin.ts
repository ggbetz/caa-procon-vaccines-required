/**
 * Validates deductive validity of Argdown reconstructions using Z3.
 *
 * Data model assumptions (verified against Argdown JSON output):
 *
 * Property paths:
 *   - stmt.data.formula          : string | undefined - SMTLIB formula
 *   - stmt.data.declarations     : Record<string, string> | undefined - decl -> comment
 *   - stmt.role                  : "premise" | "intermediary-conclusion" | "main-conclusion"
 *   - stmt.title                 : string - statement title (e.g., "Untitled 1")
 *   - stmt.startLine             : number - source line number
 *   - stmt.inference.data.from   : number[] | undefined - 1-based premise indices
 *   - stmt.inference.conclusionIndex : number | undefined - 0-based index in pcs array
 *
 * Each statement in arg.pcs has the above shape. Declarations are statement-level
 * (stmt.data.declarations), not argument-level; merge before Z3 invocation.
 *
 * Z3 validity pattern:
 *   (assert premise1) ... (assert premiseN)
 *   (assert (not conclusion))
 *   (check-sat)  ; unsat = valid, sat = invalid
 *
 * Z3 consistency pattern:
 *   (assert stmt1) ... (assert stmtN)
 *   (check-sat)  ; sat = consistent, unsat = inconsistent
 *
 * Validation checks:
 *   1. Global inference     : all premises + intermediaries -> main-conclusion
 *   2. Local inference       : each intermediary's from-list -> itself
 *   3. Consistency          : all statements mutually satisfiable
 *
 * Requires: z3Service.checkValidity() and z3Service.checkConsistency()
 *
 * Output: response.validityValidation = ValidationResult[]
 */

import {
  IArgdownPlugin,
  IArgdownRequest,
  IArgdownResponse,
  IArgdownLogger,
} from "@argdown/core";
import { ValidationResult, isStatementRole } from "../src/lib/validation-types";
import { Z3Service } from "../src/lib/z3-service";

export class ValidityCheckerPlugin implements IArgdownPlugin {
  name = "ValidityCheckerPlugin";

  constructor(public z3Service: Z3Service) {}

  runAsync = async (
    request: IArgdownRequest,
    response: IArgdownResponse,
    logger: IArgdownLogger,
  ): Promise<void> => {
    const results: ValidationResult[] = [];

    const argumentsMap = ((response as any).arguments ?? {}) as Record<
      string,
      { pcs?: unknown[]; title?: string }
    >;

    for (const [argName, argument] of Object.entries(argumentsMap)) {
      const pcs = (argument.pcs ?? []) as unknown[];
      const argLabel = argument.title ?? argName;

      if (pcs.length === 0) continue;

      // Precondition: no tree or syntax errors for this argument
      const earlier = [
        ...(((response as any).treeValidation ?? []) as ValidationResult[]),
        ...(((response as any).syntaxValidation ?? []) as ValidationResult[]),
      ];
      if (earlier.some((r) => r.status === "error" && r.location.argument === argLabel)) {
        results.push({
          checkType: "validity",
          status: "warning",
          location: { argument: argLabel },
          message: `Validity check skipped: tree or syntax check failed for "${argLabel}".`,
        });
        continue;
      }

      const premises: Array<Record<string, unknown>> = [];
      const intermediaries: Array<Record<string, unknown>> = [];
      let mainConclusion: Record<string, unknown> | undefined;

      for (const stmt of pcs) {
        const s = stmt as Record<string, unknown>;
        const role = isStatementRole(s.role) ? s.role : undefined;
        if (role === "premise") premises.push(s);
        else if (role === "intermediary-conclusion") intermediaries.push(s);
        else if (role === "main-conclusion") mainConclusion = s;
      }

      if (!mainConclusion) {
        results.push({
          checkType: "validity",
          status: "error",
          location: { argument: argLabel },
          message: `No main conclusion found in argument "${argLabel}".`,
        });
        continue;
      }

      const allStatements = [...premises, ...intermediaries, mainConclusion];
      const mergedDeclarations = this.mergeDeclarations(allStatements);

      // Check 1: Global inference
      const globalResult = await this.z3Service.checkValidity(
        [...premises, ...intermediaries].map((s) => ({
          formula:
            ((s.data as Record<string, unknown>)?.formula as string) ?? "",
          declarations:
            ((s.data as Record<string, unknown>)?.declarations as Record<
              string,
              string
            >) ?? {},
        })),
        {
          formula:
            ((mainConclusion.data as Record<string, unknown>)
              ?.formula as string) ?? "",
          declarations:
            ((mainConclusion.data as Record<string, unknown>)
              ?.declarations as Record<string, string>) ?? {},
        },
        Object.entries(mergedDeclarations).map(([decl, comment]) => ({
          decl,
          comment,
        })),
      );
      if (!globalResult.valid) {
        results.push({
          checkType: "validity",
          status: "error",
          location: { argument: argLabel },
          message: `Failed to confirm deductive validity of global inference in "${argLabel}": ${globalResult.error ?? "conclusion does not follow from premises"}.`,
        });
      }

      // Check 2: Local inference (for each intermediary conclusion)
      for (const ioc of intermediaries) {
        const from =
          ((ioc.inference as any)?.data?.from as number[]) ?? [];
        const fromStatements = this.resolveFromIndices(from, pcs, argLabel);

        const localResult = await this.z3Service.checkValidity(
          fromStatements.map((s) => ({
            formula:
              ((s.data as Record<string, unknown>)?.formula as string) ?? "",
            declarations:
              ((s.data as Record<string, unknown>)?.declarations as Record<
                string,
                string
              >) ?? {},
          })),
          {
            formula:
              ((ioc.data as Record<string, unknown>)?.formula as string) ?? "",
            declarations:
              ((ioc.data as Record<string, unknown>)?.declarations as Record<
                string,
                string
              >) ?? {},
          },
          Object.entries(mergedDeclarations).map(([decl, comment]) => ({
            decl,
            comment,
          })),
        );
        if (!localResult.valid) {
          results.push({
            checkType: "validity",
            status: "error",
            location: {
              argument: argLabel,
              line: ioc.startLine as number | undefined,
            },
            message: `Failed to confirm deductive validity of local inference for intermediary conclusion "${ioc.title ?? "?"}" in "${argLabel}": ${localResult.error ?? "does not follow from its premises"}.`,
          });
        }
      }

      // Check 3: Consistency
      const consistentResult = await this.z3Service.checkConsistency(
        allStatements.map((s) => ({
          formula:
            ((s.data as Record<string, unknown>)?.formula as string) ?? "",
          declarations:
            ((s.data as Record<string, unknown>)?.declarations as Record<
              string,
              string
            >) ?? {},
        })),
        Object.entries(mergedDeclarations).map(([decl, comment]) => ({
          decl,
          comment,
        })),
      );
      if (!consistentResult.consistent) {
        results.push({
          checkType: "validity",
          status: "error",
          location: { argument: argLabel },
          message: `Failed to confirm consistency of propositions in "${argLabel}": ${consistentResult.error ?? "statements cannot all be true together"}.`,
        });
      }
    }

    (response as any).validityValidation = results;
  };

  private mergeDeclarations(
    statements: Array<Record<string, unknown>>,
  ): Record<string, string> {
    const merged: Record<string, string> = {};
    for (const stmt of statements) {
      const decls = (stmt.data as Record<string, unknown>)?.declarations as
        | Record<string, string>
        | undefined;
      if (decls && typeof decls === "object") {
        for (const [key, val] of Object.entries(decls)) {
          merged[key] = val;
        }
      }
    }
    return merged;
  }

  private resolveFromIndices(
    from: number[],
    pcs: unknown[],
    argLabel: string,
  ): Array<Record<string, unknown>> {
    const resolved: Array<Record<string, unknown>> = [];
    for (const label of from) {
      const idx = label - 1; // 1-based label -> 0-based index
      if (idx >= 0 && idx < pcs.length) {
        resolved.push(pcs[idx] as Record<string, unknown>);
      }
    }
    return resolved;
  }
}
