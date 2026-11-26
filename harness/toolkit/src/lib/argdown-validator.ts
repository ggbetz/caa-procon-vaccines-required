// v1-only: used by .opencode/tools/logic.ts, deleted with it in Phase 5.
import { argdown } from "@argdown/node";
// @ts-ignore
import { access } from "fs/promises";
import {
  CheckType,
  Status,
  ValidationResult,
  ValidationReport,
} from "./validation-types";

function makeReport(
  checkType: CheckType,
  results: ValidationResult[],
): ValidationReport {
  const errors = results.filter((r) => r.status === "error").length;
  const warnings = results.filter((r) => r.status === "warning").length;
  const passed = errors === 0;

  return {
    checkType,
    passed,
    results,
    summary: {
      total: results.length,
      passed: results.filter((r) => r.status === "pass").length,
      errors,
      warnings,
    },
  };
}

export async function validateArgdownInput(
  file: string | undefined,
  argument: string | undefined,
  toolName: string,
  processName: string,
): Promise<{ validation_reports: ValidationReport[] }> {
  const genericResults: ValidationResult[] = [];

  if (!file) {
    genericResults.push({
      checkType: "generic",
      status: "error",
      location: {},
      message: "Missing required 'file' argument",
    });
    return { validation_reports: [makeReport("generic", genericResults)] };
  }

  try {
    await access(file);
  } catch {
    genericResults.push({
      checkType: "generic",
      status: "error",
      location: {},
      message: `File not found: ${file}`,
    });
    return { validation_reports: [makeReport("generic", genericResults)] };
  }

  const response = await argdown.runAsync({
    inputPath: file,
    process: processName,
  });

  if (!(response as any).ast) {
    genericResults.push({
      checkType: "generic",
      status: "error",
      location: {},
      message: "Argdown did not produce an AST",
    });
    return { validation_reports: [makeReport("generic", genericResults)] };
  }

  const exceptions = (response as any).exceptions || [];
  if (exceptions.length > 0) {
    for (const e of exceptions) {
      genericResults.push({
        checkType: "generic",
        status: "error",
        location: {},
        message: e.message,
      });
    }
    return { validation_reports: [makeReport("generic", genericResults)] };
  }

  if (argument && !(argument in ((response as any).arguments ?? {}))) {
    genericResults.push({
      checkType: "generic",
      status: "warning",
      location: { argument },
      message: `Argument '${argument}' not found in ${file}`,
    });
    return { validation_reports: [makeReport("generic", genericResults)] };
  }

  const reports: ValidationReport[] = [];

  if ((response as any).treeValidation)
    reports.push(makeReport("tree", (response as any).treeValidation));
  if ((response as any).syntaxValidation)
    reports.push(makeReport("syntax", (response as any).syntaxValidation));
  if ((response as any).validityValidation)
    reports.push(makeReport("validity", (response as any).validityValidation));
  if ((response as any).relevanceValidation)
    reports.push(
      makeReport("relevance", (response as any).relevanceValidation),
    );

  return { validation_reports: reports };
}
