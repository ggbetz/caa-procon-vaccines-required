/**
 * Screen `relation` (RFC 0012): does a declared relation between two statements
 * hold, where Z3 cannot check it (a side without formula)?
 */
import { loadArgdown } from "../core/project.ts";
import { coherent, placeholder, vote, yes, type Answers, type Item, type Limits, type Question, type Verdict } from "./core.ts";
import { statementText } from "./formalization.ts";

export const VERSION = "v1";

const SYMBOL: Record<string, string> = { attack: "->", contradictory: "><", support: "+>" };

// Per declared relation: [positive, negation, expected answer to the positive] (relation.py).
const PAIRS: Record<string, [string, string, boolean][]> = {
  "->": [["T1", "T2", false]],
  "><": [["T1", "T2", false], ["F1", "F2", false]],
  "+>": [["E1", "E2", true]],
};
const WORDING: Record<string, string> = {
  T1: "Can both be true?",
  T2: "Is it impossible that both are true?",
  F1: "Can both be false?",
  F2: "Is it impossible that both are false?",
  E1: "Does the first make the second true?",
  E2: "Can the first be true and the second false?",
};
const questions = (sym: string) =>
  Object.fromEntries(PAIRS[sym].flatMap((p) => p.slice(0, 2) as string[]).map((k): [string, Question] => [k, { type: "noul", instructions: WORDING[k] }]));

/** One item per declared `->`, `><`, `+>` between two statements, one without formula (only touching `argument`, if given). */
export async function items(files: string[], entrypoint: string, argument?: string): Promise<Item[]> {
  const main = await loadArgdown(entrypoint);
  const seen = new Set<string>();
  const out: Item[] = [];
  for (const file of files) {
    const model = await loadArgdown(file);
    const formula = (title: string) =>
      (model.statements?.[title]?.members ?? []).some((m: any) => typeof m.data?.formula === "string" && m.data.formula.trim());
    // Untitled statements are named by their number, as the relation check names them.
    const numbers = new Map(Object.values<any>(model.arguments ?? {}).flatMap((x) => (x.pcs ?? []).map((s: any, i: number) => [s.title, i + 1])));
    const name = (t: string) => (/^Untitled \d+$/.test(t) && numbers.has(t) ? `(${numbers.get(t)})` : `[${t}]`);
    const scope: string[] | undefined = argument ? (model.arguments?.[argument]?.pcs ?? []).map((s: any) => s.title) : undefined;
    for (const rel of model.relations ?? []) {
      const sym = SYMBOL[rel.relationType];
      if (!sym || rel.from?.type !== "equivalence-class" || rel.to?.type !== "equivalence-class") continue;
      const [a, b]: string[] = [rel.from.title, rel.to.title];
      if (a === b || (formula(a) && formula(b)) || (scope && !scope.includes(a) && !scope.includes(b))) continue; // reflexive: nothing to check
      const id = (t: string) => (/^Untitled \d+$/.test(t) ? `${file}#${t}` : t); // untitled titles are per file
      const key = `${rel.relationType}|${id(a)}|${id(b)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const [ta, tb] = [statementText(model, main, a), statementText(model, main, b)];
      const empty = [ta, tb].some(placeholder);
      out.push({
        screen: "relation",
        label: `${name(a)} ${sym} ${name(b)}`,
        file,
        line: rel.occurrences?.[0]?.startLine,
        declared: sym,
        state: sym === "+>" ? `First: ${ta}\nSecond: ${tb}` : `A: ${ta}\nB: ${tb}`,
        questions: questions(sym),
        ...(empty && { skip: "a side has no text or only a placeholder" }),
      });
    }
  }
  return out;
}

export function route(item: Item, a: Answers, t: Limits): Verdict {
  const votes = PAIRS[item.declared].map(([pos, neg, expected]) =>
    coherent(yes(a, pos), yes(a, neg), t) ? vote(yes(a, pos), expected, t) : "incoherent");
  if (votes.includes("disagree")) return "suspect";
  return votes.every((v) => v === "agree") ? "agrees" : "unclear";
}
