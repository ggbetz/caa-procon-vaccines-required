/**
 * Centralized Z3 CLI wrapper for formal validation of SMTLIB formulas.
 *
 * Provides methods for:
 *   - validateSyntax: Check if a formula is well-formed SMTLIB
 *   - checkValidity:  Check if conclusion follows from premises (deductive validity)
 *   - checkConsistency: Check if set of statements is mutually satisfiable
 *   - checkSat: Check satisfiability of raw assertions (per-relation checks)
 *   - checkNamed: Check named assertions, with minimal unsat cores and assumption queries
 *
 * Uses Z3 via CLI (child_process.spawn) with SMT-LIB 2 format.
 */

import { spawn } from "node:child_process";

export interface FormulaWithDecls {
  formula: string;
  declarations: Record<string, string>;
}

export interface DeclEntry {
  decl: string;
  comment: string;
}

export interface Z3ServiceConfig {
  path?: string;
  minVersion?: string;
  timeout?: number;
}

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export interface ConsistencyResult {
  consistent: boolean;
  error?: string;
}

export interface Z3Output {
  status: "sat" | "unsat" | "unknown";
  output: string;
  error?: string;
}

export interface SatOutput {
  status: "sat" | "unsat" | "unknown";
  error?: string;
}

export interface NamedAssertion {
  /** Valid SMT-LIB symbol, e.g. "c1". Must be unique. */
  name: string;
  formula: string;
}

export interface CoreOutput {
  status: "sat" | "unsat" | "unknown";
  /** Names of the assertions in a minimal unsat core. Only set if status is "unsat". */
  core?: string[];
}

export class Z3Service {
  private readonly path: string;
  private readonly minVersion: string;
  private readonly timeout: number;
  private initialized = false;

  constructor(config: Z3ServiceConfig = {}) {
    this.path = config.path ?? "z3";
    this.minVersion = config.minVersion ?? "4.12.0";
    this.timeout = config.timeout ?? 30000;
  }

  async initialize(): Promise<void> {
    const version = await this.getVersion();
    if (!this.versionSatisfies(version, this.minVersion)) {
      throw new Error(
        `Z3 version ${version} is below minimum required ${this.minVersion}`,
      );
    }
    this.initialized = true;
  }

  /**
   * Validates that a formula is well-formed SMTLIB.
   *
   * @param formula - Raw SMTLIB formula string, e.g. "(and p q)"
   * @param declarations - Pre-formatted declaration strings, e.g. ["(declare-fun p () Bool)"]
   * @returns { valid: true } if Z3 accepts the formula syntax, { valid: false, error: "..." } otherwise
   */
  async validateSyntax(
    formula: string,
    declarations: DeclEntry[],
  ): Promise<ValidationResult> {
    this.ensureInitialized();
    const script = this.buildScript([
      ...declarations.map((d) => d.decl),
      `(assert ${formula})`,
    ]);
    const result = await this.runZ3(script);
    // error = syntax invalid
    // non-empty output without error = unexpected Z3 response
    if (result.error || result.output.trim()) {
      return { valid: false, error: result.error ?? result.output };
    }
    return { valid: true };
  }

  /**
   * Checks deductive validity: does the conclusion necessarily follow from premises?
   *
   * Pattern: assert all premises, assert NOT conclusion -> check-sat
   * If unsat: conclusion follows necessarily (valid)
   * If sat: conclusion does not follow (invalid)
   *
   * @param premises - Array of formula+declarations for each premise
   * @param conclusion - Formula+declarations for the conclusion
   * @param declarations - Shared declarations across all statements
   * @returns { valid: true } if valid (unsat), { valid: false, error: "..." } otherwise
   */
  async checkValidity(
    premises: FormulaWithDecls[],
    conclusion: FormulaWithDecls,
    declarations: DeclEntry[],
  ): Promise<ValidationResult> {
    this.ensureInitialized();
    const lines: string[] = [
      ...declarations.map((d) => d.decl),
      ...premises.map((p) => `(assert ${p.formula})`),
      `(assert (not ${conclusion.formula}))`,
      "(check-sat)",
    ];
    const result = await this.runZ3(this.buildScript(lines));
    // unsat = valid entailment (conclusion follows from premises)
    // sat = invalid entailment (conclusion doesn't follow)
    // error/unknown = Z3 error
    if (result.error) {
      return { valid: false, error: result.error };
    }
    if (result.status === "unsat") {
      return { valid: true };
    }
    return { valid: false, error: "conclusion does not follow from premises" };
  }

  /**
   * Checks consistency: are all statements mutually satisfiable?
   *
   * Pattern: assert all statements -> check-sat
   * If sat: statements can all be true together (consistent)
   * If unsat: statements contradict each other (inconsistent)
   *
   * @param statements - Array of formula+declarations for each statement
   * @param declarations - Shared declarations across all statements
   * @returns { consistent: true } if satisfiable (sat), { consistent: false, error: "..." } otherwise
   */
  async checkConsistency(
    statements: FormulaWithDecls[],
    declarations: DeclEntry[],
  ): Promise<ConsistencyResult> {
    this.ensureInitialized();
    const lines: string[] = [
      ...declarations.map((d) => d.decl),
      ...statements.map((s) => `(assert ${s.formula})`),
      "(check-sat)",
    ];
    const result = await this.runZ3(this.buildScript(lines));
    // sat = consistent (all statements can be true together)
    // unsat/error = inconsistent (contradiction or Z3 error)
    if (result.error || result.status === "unknown") {
      return { consistent: false, error: result.error ?? "unknown" };
    }
    return { consistent: result.status === "sat", error: undefined };
  }

  /**
   * Checks satisfiability of a set of assertions with a single check-sat.
   *
   * @param declarations - Pre-formatted declaration strings, e.g. ["(declare-const p Bool)"]
   * @param assertions - Raw SMTLIB formulas, each asserted as is
   * @returns status "sat" | "unsat" | "unknown"; a Z3 error (e.g. bad syntax)
   *   or a timeout gives "unknown" with `error` set
   */
  async checkSat(
    declarations: string[],
    assertions: string[],
  ): Promise<SatOutput> {
    this.ensureInitialized();
    const lines = [
      ...declarations,
      ...assertions.map((f) => `(assert ${f})`),
      "(check-sat)",
    ];
    const result = await this.runZ3(this.buildScript(lines));
    if (result.error) {
      return { status: "unknown", error: result.error };
    }
    return { status: result.status };
  }

  /**
   * Checks named assertions and runs assumption queries in one Z3 process.
   *
   * Script: unsat cores with minimization on, declarations, named assertions,
   * `(check-sat)`, then one `(check-sat-assuming (...))` per query, each
   * followed by `(get-unsat-core)`. If the base is not sat, query results are
   * discarded (queries: []).
   *
   * `(get-unsat-core)` after a sat result makes Z3 print an error line; the
   * output is therefore parsed line by line, and exactly these errors are
   * tolerated. Any other Z3 error (bad syntax) yields status "unknown" for
   * the base and no queries.
   *
   * @param declarations - Pre-formatted declaration strings
   * @param assertions - Formulas with caller-provided names (valid SMT symbols, unique)
   * @param queries - Each query is a list of literals: Boolean constants or "(not c)"
   * @returns the base result and one result per query; cores list assertion names
   *   only (assumption literals are filtered out)
   */
  async checkNamed(
    declarations: string[],
    assertions: NamedAssertion[],
    queries: string[][],
  ): Promise<{ base: CoreOutput; queries: CoreOutput[] }> {
    this.ensureInitialized();
    const lines = [
      "(set-option :produce-unsat-cores true)",
      "(set-option :smt.core.minimize true)",
      ...declarations,
      ...assertions.map((a) => `(assert (! ${a.formula} :named ${a.name}))`),
      "(check-sat)",
      "(get-unsat-core)",
      ...queries.flatMap((q) => [
        `(check-sat-assuming (${q.join(" ")}))`,
        "(get-unsat-core)",
      ]),
    ];
    const unknown = { base: { status: "unknown" as const }, queries: [] };

    // One process; query output is discarded below if the base is not sat.
    const raw = await this.runRaw(this.buildScript(lines));
    if (raw === undefined) return unknown;

    const names = new Set(assertions.map((a) => a.name));
    const statuses: CoreOutput[] = [];
    for (const line of raw.split("\n").map((l) => l.trim())) {
      if (!line) continue;
      if (line === "sat" || line === "unsat" || line === "unknown") {
        statuses.push({ status: line });
      } else if (line.startsWith("(error")) {
        if (!line.includes("unsat core is not available")) return unknown;
      } else if (line.startsWith("(") && statuses.length > 0) {
        const last = statuses[statuses.length - 1];
        if (last.status === "unsat" && last.core === undefined) {
          last.core = line
            .slice(1, -1)
            .split(/[\s()]+/)
            .filter((t) => names.has(t));
        }
      }
    }
    if (statuses.length === 0) return unknown;
    const [base, ...rest] = statuses;
    if (base.status !== "sat") return { base, queries: [] };
    return { base, queries: rest.slice(0, queries.length) };
  }

  private buildScript(lines: string[]): string {
    return lines.join("\n");
  }

  private async getVersion(): Promise<string> {
    return new Promise((resolve, reject) => {
      const proc = spawn(this.path, ["--version"]);
      let output = "";
      proc.stdout.on("data", (data: Buffer) => {
        output += data.toString();
      });
      proc.stdout.on("end", () => {
        const match = output.match(/Z3\s+version\s+(\d+\.\d+\.\d+)/);
        resolve(match ? match[1] : "0.0.0");
      });
      proc.on("error", (err: Error) => reject(err));
    });
  }

  private versionSatisfies(version: string, minVersion: string): boolean {
    const vParts = version.split(".").map(Number);
    const mParts = minVersion.split(".").map(Number);
    for (let i = 0; i < 3; i++) {
      const v = vParts[i] ?? 0;
      const m = mParts[i] ?? 0;
      if (v > m) return true;
      if (v < m) return false;
    }
    return true;
  }

  private ensureInitialized(): void {
    if (!this.initialized) {
      throw new Error(
        "Z3Service not initialized. Call initialize() before using methods.",
      );
    }
  }

  /** Runs Z3 and returns raw stdout, or undefined on timeout or spawn failure. */
  private async runRaw(script: string): Promise<string | undefined> {
    return new Promise((resolve) => {
      const proc = spawn(this.path, ["-smt2", "-in"]);
      let output = "";
      const timeoutId = setTimeout(() => {
        proc.kill("SIGKILL");
        resolve(undefined);
      }, this.timeout);
      proc.stdout.on("data", (data: Buffer) => {
        output += data.toString();
      });
      proc.on("close", () => {
        clearTimeout(timeoutId);
        resolve(output);
      });
      proc.on("error", () => {
        clearTimeout(timeoutId);
        resolve(undefined);
      });
      proc.stdin.write(script);
      proc.stdin.end();
    });
  }

  private async runZ3(script: string): Promise<Z3Output> {
    return new Promise((resolve) => {
      const proc = spawn(this.path, ["-smt2", "-in"]);

      let output = "";
      let errorOutput = "";
      let killed = false;

      const timeoutId = setTimeout(() => {
        killed = true;
        proc.kill("SIGKILL");
        resolve({ status: "unknown", output: "", error: "timeout" });
      }, this.timeout);

      proc.stdout.on("data", (data: Buffer) => {
        output += data.toString();
      });
      proc.stderr.on("data", (data: Buffer) => {
        errorOutput += data.toString();
      });

      proc.on("close", (code: number | null) => {
        clearTimeout(timeoutId);
        if (killed) return;

        const trimmed = output.trim();
        let status: "sat" | "unsat" | "unknown" = "unknown";
        let error: string | undefined;

        if (trimmed === "sat") {
          status = "sat";
        } else if (trimmed === "unsat") {
          status = "unsat";
        } else if (trimmed === "unknown") {
          status = "unknown";
        } else if (code !== 0 || errorOutput.includes("error")) {
          let errorMsg = errorOutput.trim() || trimmed;

          const lineRefs = [...errorMsg.matchAll(/line (\d+)/g)];
          const scriptLines = script.split("\n");
          const contextParts: string[] = [];

          for (const match of lineRefs) {
            const lineNum = parseInt(match[1], 10);
            if (lineNum > 0 && lineNum <= scriptLines.length) {
              contextParts.push(`line ${lineNum}: ${scriptLines[lineNum - 1]}`);
            }
          }

          if (contextParts.length > 0) {
            errorMsg += `\n[${contextParts.join("]. [")}]`;
          }

          error = errorMsg;
        } else if (trimmed) {
          error = trimmed || "unknown Z3 output";
        }

        resolve({ status, output: trimmed, error });
      });

      proc.on("error", (err: Error) => {
        clearTimeout(timeoutId);
        resolve({
          status: "unknown",
          output: "",
          error: `failed to spawn Z3: ${err.message}`,
        });
      });

      proc.stdin.write(script);
      proc.stdin.end();
    });
  }
}
