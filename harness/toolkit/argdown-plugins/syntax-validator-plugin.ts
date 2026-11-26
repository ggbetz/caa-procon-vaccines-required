/**
 * Validates SMTLIB formula syntax and declaration uniqueness in Argdown reconstructions.
 *
 * Data model assumptions (verified against Argdown JSON output):
 *
 * Property paths:
 *   - stmt.data.formula        : string | undefined - SMTLIB formula
 *   - stmt.data.declarations   : Record<string, string> | undefined - decl -> comment
 *   - stmt.role                : "premise" | "intermediary-conclusion" | "main-conclusion"
 *   - stmt.title               : string - statement title (e.g., "Untitled 1")
 *   - stmt.startLine           : number - source line number
 *   - stmt.inference.conclusionIndex : number | undefined - 0-based index of conclusion in pcs
 *
 * Each statement in arg.pcs is an object with the above shape. Formalizations
 * live at the statement level (stmt.data.*), not at the argument level.
 *
 * Validation pipeline:
 *   1. Missing formula -> error
 *   2. Invalid declarations type -> error (if present but not dict[str, str])
 *   3. Formula syntax -> error/warning (via z3Service)
 *   4. Duplicate declarations within argument -> error
 *   5. Declaration without gloss -> warning (formalization.gloss-missing)
 *
 * Requires: z3Service.validateSyntax(formula: string) -> Promise<{ valid: boolean, error?: string }>
 *
 * Output: response.syntaxValidation = ValidationResult[]
 */

function isStringDict(val: unknown): val is Record<string, string> {
  if (typeof val !== "object" || val === null || Array.isArray(val)) return false;
  return Object.values(val as object).every(v => typeof v === "string");
}

import { IArgdownPlugin, IArgdownRequest, IArgdownResponse, IArgdownLogger } from "@argdown/core";
import { ValidationResult, isStatementRole } from "../src/lib/validation-types";
import { Z3Service } from "../src/lib/z3-service";

export class SyntaxValidatorPlugin implements IArgdownPlugin {
  name = "SyntaxValidatorPlugin";

  constructor(public z3Service: Z3Service) { }

  runAsync = async (request: IArgdownRequest, response: IArgdownResponse, logger: IArgdownLogger): Promise<void> => {
    const results: ValidationResult[] = [];

    const argumentsMap = ((response as any).arguments ?? {}) as Record<
      string,
      { pcs?: unknown[]; title?: string }
    >;

    for (const [argName, argument] of Object.entries(argumentsMap)) {
      const pcs = (argument.pcs ?? []) as unknown[];
      const argLabel = argument.title ?? argName;

      if (pcs.length === 0) continue;

      const seenDeclarations = new Map<string, { line?: number; statementNumber?: number }>();

      for (let i = 0; i < pcs.length; i++) {
        const stmt = pcs[i] as Record<string, unknown>;
        const stmtData = (stmt.data ?? {}) as Record<string, unknown>;
        const roleRaw = stmt.role;
        const role = isStatementRole(roleRaw) ? roleRaw : undefined;
        const line = typeof stmt.startLine === "number" ? stmt.startLine : undefined;
        const statementNumber = i + 1;

        const formula = stmtData.formula as string | undefined;
        const declarations = stmtData.declarations as Record<string, string> | undefined;
        const decls = declarations ?? {};

        // Check 1: Missing formula
        if (!formula || typeof formula !== "string") {
          results.push({
            checkType: "syntax",
            status: "error",
            location: { argument: argLabel, line, statementNumber },
            message: `Missing or invalid 'formula' in ${role ?? "statement"} "${stmt.title ?? statementNumber}".`,
          });
        }

        // Check 2: Invalid declarations type
        if (!isStringDict(decls)) {
          results.push({
            checkType: "syntax",
            status: "error",
            location: { argument: argLabel, line, statementNumber },
            message: `Invalid 'declarations' in ${role ?? "statement"} "${stmt.title ?? statementNumber}". Expected dict[str, str].`,
          });
        }

        // Check 3: Formula syntax via Z3
        if (formula && typeof formula === "string") {
          const allDeclEntries: Array<{ decl: string; comment: string }> = [
            ...[...seenDeclarations.keys()].map(decl => ({ decl, comment: "" })),
            ...Object.keys(decls).map(decl => ({ decl, comment: "" })),
          ];
          const syntaxResult = await this.z3Service.validateSyntax(formula, allDeclEntries);
          if (!syntaxResult.valid) {
            results.push({
              checkType: "syntax",
              status: "error",
              location: { argument: argLabel, line, statementNumber },
              message: `Invalid SMTLIB syntax in formula: ${syntaxResult.error ?? "unknown error"}.`,
            });
          }
        }

        // Check 4: Declaration uniqueness within argument
        for (const declKey of Object.keys(decls)) {
          if (seenDeclarations.has(declKey)) {
            const first = seenDeclarations.get(declKey)!;
            results.push({
              checkType: "syntax",
              status: "error",
              location: { argument: argLabel, line, statementNumber },
              message: `Duplicate declaration '${declKey}' (first seen at line ${first.line ?? "unknown"}).`,
            });
          } else {
            seenDeclarations.set(declKey, { line, statementNumber });
          }
        }

        // Check 5: Every declaration has a gloss
        for (const [declKey, gloss] of Object.entries(decls)) {
          if (typeof gloss === "string" && gloss.trim()) continue;
          results.push({
            checkType: "formalization.gloss-missing",
            status: "warning",
            location: { argument: argLabel, line, statementNumber },
            message: `Declaration '${declKey}' has no gloss; say in words what the symbol stands for.`,
          });
        }
      }
    }

    (response as any).syntaxValidation = results;
  }
}
