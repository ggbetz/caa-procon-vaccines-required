/**
 * Checks for redundant premises in Argdown reconstructions using Z3.
 *
 * A premise is redundant if removing it still allows the conclusion to be
 * validly derived. This plugin uses Z3 to test validity without each premise.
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
 * Redundancy pattern (per premise P):
 *   (assert premise1) ... (assert premiseN-1)  // all EXCEPT P
 *   (assert (not conclusion))
 *   (check-sat)  ; unsat = still valid = P is redundant
 *
 * Validation checks:
 *   1. Preconditions   : validityValidation must exist and be error-free
 *   2. Global redundancy : each premise in global inference is checked for redundancy
 *   3. Local redundancy  : each intermediary's from-list premises are checked
 *
 * Note: Only role === "premise" statements are checked for redundancy in global
 * inference. Intermediaries are excluded but may appear in local inference checks.
 *
 * Requires: z3Service.checkValidity() - same method as ValidityCheckerPlugin
 *
 * Output: response.relevanceValidation = ValidationResult[]
 */

import {
  IArgdownPlugin,
  IArgdownRequest,
  IArgdownResponse,
  IArgdownLogger,
} from "@argdown/core";
import { ValidationResult, isStatementRole } from "../src/lib/validation-types";
import { Z3Service, FormulaWithDecls } from "../src/lib/z3-service";

export class RelevanceCheckerPlugin implements IArgdownPlugin {
  name = "RelevanceCheckerPlugin";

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

      // Check 1: Precondition - earlier checks passed for this argument
      const earlier = [
        ...(((response as any).treeValidation ?? []) as ValidationResult[]),
        ...(((response as any).syntaxValidation ?? []) as ValidationResult[]),
        ...(((response as any).validityValidation ?? []) as ValidationResult[]),
      ];
      if (earlier.some((r) => r.status === "error" && r.location.argument === argLabel)) {
        results.push({
          checkType: "relevance",
          status: "warning",
          location: { argument: argLabel },
          message: `Relevance check skipped: earlier checks failed for "${argLabel}".`,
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
          checkType: "relevance",
          status: "error",
          location: { argument: argLabel },
          message: `No main conclusion found in argument "${argLabel}".`,
        });
        continue;
      }

      const allStatements = [...premises, ...intermediaries, mainConclusion];
      const mergedDeclarations = this.mergeDeclarations(allStatements);
      const sharedDecls = Object.entries(mergedDeclarations).map(
        ([decl, comment]) => ({
          decl,
          comment,
        }),
      );

      const globalPremisesWithDecls = premises.map((p) => ({
        formula: ((p.data as Record<string, unknown>)?.formula as string) ?? "",
        declarations:
          ((p.data as Record<string, unknown>)?.declarations as Record<
            string,
            string
          >) ?? {},
      }));
      const conclusionWithDecls = {
        formula:
          ((mainConclusion.data as Record<string, unknown>)
            ?.formula as string) ?? "",
        declarations:
          ((mainConclusion.data as Record<string, unknown>)
            ?.declarations as Record<string, string>) ?? {},
      };

      // Check 2: Global redundancy - only premises (role === "premise") are checked
      for (let i = 0; i < premises.length; i++) {
        const premise = premises[i];
        const premiseIdx = i;

        const reducedPremises = globalPremisesWithDecls
          .map((p, idx) => (idx !== premiseIdx ? p : null))
          .filter((p): p is FormulaWithDecls => p !== null);

        const isRedundant = await this.z3Service.checkValidity(
          reducedPremises,
          conclusionWithDecls,
          sharedDecls,
        );

        if (isRedundant.valid) {
          const line =
            typeof premise.startLine === "number"
              ? premise.startLine
              : undefined;
          results.push({
            checkType: "relevance",
            status: "error",
            location: {
              argument: argLabel,
              line,
              statementNumber: premiseIdx + 1,
            },
            message: `Redundant premise "${premise.title ?? premiseIdx + 1}" in global inference of "${argLabel}": removing it does not affect validity.`,
          });
        }
      }

      // Check 3: Local redundancy - for each intermediary, check redundancy of its from-list
      for (const ioc of intermediaries) {
        const from =
          ((ioc.inference as any)?.data?.from as number[]) ?? [];
        const fromStatements = this.resolveFromIndices(from, pcs);

        const premisesInFromList = fromStatements.filter(
          (s) => isStatementRole(s.role) && s.role === "premise",
        );

        const fromPremisesWithDecls = fromStatements
          .filter((s) => isStatementRole(s.role) && s.role === "premise")
          .map((s) => ({
            formula:
              ((s.data as Record<string, unknown>)?.formula as string) ?? "",
            declarations:
              ((s.data as Record<string, unknown>)?.declarations as Record<
                string,
                string
              >) ?? {},
          }));

        const iocWithDecls = {
          formula:
            ((ioc.data as Record<string, unknown>)?.formula as string) ?? "",
          declarations:
            ((ioc.data as Record<string, unknown>)?.declarations as Record<
              string,
              string
            >) ?? {},
        };

        for (let j = 0; j < premisesInFromList.length; j++) {
          const premise = premisesInFromList[j];

          const reducedFrom = fromPremisesWithDecls
            .map((p, idx) => (idx !== j ? p : null))
            .filter((p): p is FormulaWithDecls => p !== null);

          const isRedundant = await this.z3Service.checkValidity(
            reducedFrom,
            iocWithDecls,
            sharedDecls,
          );

          if (isRedundant.valid) {
            const line =
              typeof premise.startLine === "number"
                ? premise.startLine
                : undefined;
            results.push({
              checkType: "relevance",
              status: "error",
              location: { argument: argLabel, line },
              message: `Redundant premise in local inference of "${premise.title ?? "?"}" (inferred as part of "${ioc.title ?? "?"}"): removing it does not affect validity.`,
            });
          }
        }
      }
    }

    (response as any).relevanceValidation = results;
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
