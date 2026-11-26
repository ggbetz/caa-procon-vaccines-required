/**
 * Screen `edge` (RFC 0012): does the source of a support or attack edge in
 * map.argdown give a reason for (support) or against (attack) its target?
 */
import { IArgument, IEquivalenceClass } from "@argdown/core";
import { loadArgdown } from "../core/project.ts";
import { placeholder, shuffle, vote, voteChoice, yes, type Answers, type Item, type Limits, type Question, type Verdict } from "./core.ts";

export const VERSION = "v1";

const SYMBOL: Record<string, string> = { support: "+>", attack: "->" };
const E3: Record<string, string> = {
  reason_for: "The source gives a reason for the target",
  reason_against: "The source gives a reason against the target",
  topic_only: "The source is on the same topic as the target but gives no reason for or against it",
};

const questions = (seed: string): Record<string, Question> => ({
  E1: { type: "noul", instructions: "Does the source give a reason to accept the target?" },
  E2: { type: "noul", instructions: "Does the source give a reason to reject the target?" },
  E3: {
    type: "choice",
    instructions: "How does the source bear on the target?",
    criteria: Object.fromEntries(shuffle(Object.keys(E3), seed).map((k) => [k, E3[k]])),
  },
});

/** One item per support or attack edge between two nodes written in `mapFile`; node texts from `entrypoint` where the map has none. */
export async function items(mapFile: string, entrypoint?: string): Promise<Item[]> {
  const models = [await loadArgdown(mapFile), ...(entrypoint ? [await loadArgdown(entrypoint)] : [])];
  const node = (n: any) => {
    const argument = n.type === "argument";
    const text = (m: any) => {
      const el = argument ? m.arguments?.[n.title] : m.statements?.[n.title];
      return el ? ((argument ? IArgument : IEquivalenceClass).getCanonicalMemberText(el)?.trim() ?? "") : "";
    };
    return { ref: argument ? `<${n.title}>` : `[${n.title}]`, text: models.map(text).find((t) => t) ?? "" };
  };
  const out: Item[] = [];
  for (const rel of models[0].relations ?? []) {
    const sym = SYMBOL[rel.relationType];
    if (!sym || (rel.from.type === rel.to.type && rel.from.title === rel.to.title)) continue; // reflexive: nothing to check
    const [s, t] = [node(rel.from), node(rel.to)];
    const label = `${s.ref} ${sym} ${t.ref}`;
    const empty = placeholder(s.text) || placeholder(t.text);
    out.push({
      screen: "edge",
      label,
      file: mapFile,
      line: rel.occurrences?.[0]?.startLine,
      declared: rel.relationType,
      state: `Source: ${s.ref}: ${s.text}\nTarget: ${t.ref}: ${t.text}`,
      questions: questions(label),
      ...(empty && { skip: "a side has no text or only a placeholder" }),
    });
  }
  return out;
}

export function route(item: Item, a: Answers, t: Limits): Verdict {
  const [e1, e2] = [yes(a, "E1"), yes(a, "E2")];
  if (e1 >= t.threshold && e2 >= t.threshold) return "unclear";
  const support = item.declared === "support";
  const votes = [vote(e1, support, t), vote(e2, !support, t), voteChoice(a.E3, support ? "reason_for" : "reason_against", t)];
  if (votes.filter((v) => v === "disagree").length >= 2) return "suspect";
  return votes.every((v) => v === "agree") ? "agrees" : "unclear";
}
