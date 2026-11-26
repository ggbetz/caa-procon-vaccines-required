/**
 * Screen `formalization` (RFC 0012): does a statement's formula, read with the
 * declarations of its argument, express the same proposition as the statement?
 */
import { IEquivalenceClass } from "@argdown/core";
import { loadArgdown } from "../core/project.ts";
import { coherent, vote, yes, type Answers, type Item, type Limits, type Question, type Verdict } from "./core.ts";

export const VERSION = "v1";

const QUESTIONS: Record<string, Question> = {
  same: { type: "noul", instructions: "Read with the declarations, does the formula express the same proposition as the statement?" },
  different: { type: "noul", instructions: "Read with the declarations, does the formula say something different from the statement?" },
};

/** Text of statement `title` in `model`; bare references fall back to the canonical text in `main`. */
export function statementText(model: any, main: any, title: string): string {
  const text = (st: any) => (st ? IEquivalenceClass.getCanonicalMemberText(st)?.trim() : "") ?? "";
  return text(model.statements?.[title]) || text(main.statements?.[title]);
}

/** One item per formalized statement in the arguments of `files` (only `argument`, if given). */
export async function items(files: string[], entrypoint: string, argument?: string): Promise<Item[]> {
  const main = await loadArgdown(entrypoint);
  const out: Item[] = [];
  for (const file of files) {
    const model = await loadArgdown(file);
    for (const [name, arg] of Object.entries<any>(model.arguments ?? {})) {
      if (argument && name !== argument) continue;
      const pcs: any[] = arg.pcs ?? [];
      const declarations: Record<string, string> = {};
      for (const s of pcs) Object.assign(declarations, s.data?.declarations ?? {});
      const unglossed = Object.keys(declarations).find((d) => !declarations[d]?.trim());
      const decls = Object.entries(declarations).map(([d, g]) => `${d}: ${g}`).join("\n");
      pcs.forEach((s, i) => {
        const formula = s.data?.formula;
        if (typeof formula !== "string" || !formula.trim()) return;
        const text = s.text?.trim() || statementText(model, main, s.title);
        const skip = unglossed ? `missing gloss: ${unglossed}` : !text ? "no statement text" : undefined;
        out.push({
          screen: "formalization",
          label: `<${name}>: (${i + 1})`,
          file,
          line: s.startLine,
          declared: "formula",
          state: `Statement: ${text}\nFormula: ${formula}\nDeclarations:\n${decls}`,
          questions: QUESTIONS,
          ...(skip && { skip }),
        });
      });
    }
  }
  return out;
}

export function route(_item: Item, a: Answers, t: Limits): Verdict {
  const same = yes(a, "same");
  if (!coherent(same, yes(a, "different"), t)) return "unclear";
  const v = vote(same, true, t);
  return v === "agree" ? "agrees" : v === "disagree" ? "suspect" : "unclear";
}
