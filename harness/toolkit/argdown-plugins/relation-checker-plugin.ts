/**
 * Checks declared logical relations between statements against their formulas
 * (RFC 0005 §5.1-§5.3), one argument file at a time.
 *
 * Data model (Argdown JSON output):
 *   - response.statements[title].members[i].data.formula / .declarations
 *       one entry per occurrence of the title in the file (PCS member, inline
 *       relation target, bare reference); never use statements[title].data
 *       (last member wins)
 *   - response.relations[i]: { from, to, relationType, occurrences }
 *       relationType "support" (+>, entailment), "attack" (->, contrary),
 *       "contradictory" (><); reversed forms (<+, <-) are stored swapped
 *
 * Scope: runs only if the file has a formalized argument (a PCS member with a
 * formula; D12); relations involving arguments and undercuts are ignored.
 *
 * Output: response.relationValidation = ValidationResult[]
 *   checkType: formalization.relation-fails | -unknown | -unchecked | formula-clash
 */

import { IArgdownPlugin, IArgdownRequest, IArgdownResponse, IArgdownLogger } from "@argdown/core";
import { ValidationResult } from "../src/lib/validation-types";
import { Z3Service } from "../src/lib/z3-service";

const SYMBOL: Record<string, string> = { support: "+>", attack: "->", contradictory: "><" };
const squash = (f: string) => f.replace(/\s+/g, " ").trim();

export class RelationCheckerPlugin implements IArgdownPlugin {
  name = "RelationCheckerPlugin";

  constructor(public z3Service: Z3Service) {}

  runAsync = async (
    _request: IArgdownRequest,
    response: IArgdownResponse,
    _logger: IArgdownLogger,
  ): Promise<void> => {
    const r = response as any;
    const results: ValidationResult[] = [];
    r.relationValidation = results;

    const args = Object.entries((r.arguments ?? {}) as Record<string, any>)
      .filter(([, a]) => a.pcs?.some((s: any) => s.data?.formula));
    if (args.length === 0) return;
    const titleOf = (name: string) => args.find(([n]) => n === name)?.[1].title ?? name;

    const earlier = [...(r.treeValidation ?? []), ...(r.syntaxValidation ?? [])] as ValidationResult[];
    const failed = args.filter(([n, a]) =>
      earlier.some((e) => e.status === "error" && e.location.argument === (a.title ?? n)));
    if (failed.length > 0) {
      const label = failed[0][1].title ?? failed[0][0];
      results.push({
        checkType: "formalization.relation-unchecked",
        status: "warning",
        location: { argument: label },
        message: `Relation check skipped: tree or syntax check failed for "${label}".`,
      });
      return;
    }

    // Formulas and declarations per title, from every member (D11)
    const formulas = new Map<string, string>();
    const declarations: Record<string, string> = {};
    const defaultArg = args[0][1].title ?? args[0][0];
    for (const [title, st] of Object.entries<any>(r.statements ?? {})) {
      for (const m of st.members ?? []) {
        for (const [d, c] of Object.entries<string>(m.data?.declarations ?? {})) declarations[d] = c;
        const f = m.data?.formula;
        if (typeof f !== "string" || !f.trim()) continue;
        const seen = formulas.get(title);
        if (seen === undefined) formulas.set(title, squash(f));
        else if (seen !== squash(f)) {
          results.push({
            checkType: "formalization.formula-clash",
            status: "error",
            location: { argument: defaultArg, line: m.startLine },
            message: `[${title}] has two different formulas in this file: \`${seen}\` and \`${squash(f)}\` (line ${m.startLine}). Keep one formula per title: drop the inline one or align it.`,
          });
        }
      }
    }
    const decls = Object.keys(declarations);
    let unchecked = 0;

    for (const rel of (r.relations ?? []) as any[]) {
      const sym = SYMBOL[rel.relationType];
      if (!sym || rel.from?.type !== "equivalence-class" || rel.to?.type !== "equivalence-class") continue;
      const a: string = rel.from.title;
      const b: string = rel.to.title;
      const line: number | undefined = rel.occurrences?.[0]?.startLine;
      const owner = args.find(([, x]) => x.pcs.some((s: any) => s.title === a || s.title === b));
      const location = { argument: owner ? titleOf(owner[0]) : defaultArg, line };
      // Untitled PCS members are named by their number, e.g. (4)
      const name = (t: string) => {
        const i = /^Untitled \d+$/.test(t) ? (owner?.[1].pcs ?? []).findIndex((s: any) => s.title === t) : -1;
        return i >= 0 ? `(${i + 1})` : `[${t}]`;
      };
      const text = `${name(a)} ${sym} ${name(b)}`;
      const push = (checkType: ValidationResult["checkType"], status: "error" | "warning", message: string) =>
        results.push({ checkType, status, location, message });

      if (!formulas.has(a) || !formulas.has(b)) { unchecked++; continue; }
      const A = formulas.get(a)!;
      const B = formulas.get(b)!;
      const unknown = (error?: string) => push("formalization.relation-unknown", "warning",
        `${text}: Z3 could not decide${error ? ` (${error})` : ""}; simplify the formulas (quantifiers, sorts)`);
      const fail = (why: string) => push("formalization.relation-fails", "error", `${text}: ${why}`);

      if (rel.relationType === "contradictory") {
        const q = await this.z3Service.checkSat(decls, [`(or (and ${A} ${B}) (and (not ${A}) (not ${B})))`]);
        if (q.status === "unsat") continue;
        if (q.status === "unknown") { unknown(q.error); continue; }
        const both = await this.z3Service.checkSat(decls, [`(and ${A} ${B})`]);
        if (both.status === "unknown") unknown(both.error);
        else if (both.status === "unsat") fail(`${name(a)} and ${name(b)} cannot both be true but can both be false (contrary, not contradictory); use \`->\` instead of \`><\``);
        else fail(`${name(a)} and ${name(b)} can both be true (compatible, not contradictory); correct a formula, or remove the relation if it does not hold`);
        continue;
      }
      const query = rel.relationType === "attack" ? `(and ${A} ${B})` : `(and ${A} (not ${B}))`;
      const q = await this.z3Service.checkSat(decls, [query]);
      if (q.status === "unsat") continue;
      if (q.status === "unknown") { unknown(q.error); continue; }
      fail(rel.relationType === "attack"
        ? `${name(a)} and ${name(b)} can both be true (not contrary); correct a formula, or remove the relation if it does not hold`
        : `${name(a)} does not entail ${name(b)}; correct a formula, or remove the relation if it does not hold`);
    }
    if (unchecked > 0) {
      results.push({
        checkType: "formalization.relation-unchecked",
        status: "info",
        location: { argument: defaultArg },
        message: `${unchecked} relation(s) not checked: a side has no formula in this file`,
      });
    }
  };
}
