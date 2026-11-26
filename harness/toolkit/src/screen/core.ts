/**
 * Shared types and helpers of the screens (RFC 0012): one item per declaration,
 * a battery of questions about it, a verdict routed from the answers.
 */
import { createHash } from "node:crypto";
import type { Result } from "../core/diagnostics.ts";

export type ScreenId = "formalization" | "relation" | "edge";
export const SCREENS: ScreenId[] = ["formalization", "relation", "edge"];

/** Wire format `vllm-sr/5.0` (RFC 0012, §5.6). */
export type Question =
  | { type: "noul"; instructions: string }
  | { type: "choice"; instructions: string; criteria: Record<string, string> };
export type Answer =
  | { type: "noul"; noul: number }
  | { type: "choice"; choice: string; probabilities: Record<string, number>; confidence?: number };
export type Answers = Record<string, Answer>;

export type Verdict = "agrees" | "suspect" | "unclear";

/** One declaration to screen. */
export interface Item {
  screen: ScreenId;
  label: string; // e.g. "<Arg>: (2)", "[A] -> [B]"
  file: string;
  line?: number;
  declared: string; // the artifact's declaration: "formula", "->", "><", "+>", "support", "attack"
  state: string;
  questions: Record<string, Question>;
  skip?: string; // reason the item is not screenable
}

export interface Limits {
  threshold: number; // top answer needed for a verdict (default 0.9)
  tolerance: number; // allowed deviation from a probability identity (default 0.15)
}

/** A yes/no answer p, read against the expected answer: none if its top answer is below threshold. */
export function vote(p: number, expectYes: boolean, t: Limits): "agree" | "disagree" | "none" {
  if (Math.max(p, 1 - p) < t.threshold) return "none";
  return p >= 0.5 === expectYes ? "agree" : "disagree";
}

/** A choice answer, read against the expected option. */
export function voteChoice(a: Answer, expected: string, t: Limits): "agree" | "disagree" | "none" {
  if (a.type !== "choice" || (a.probabilities[a.choice] ?? 0) < t.threshold) return "none";
  return a.choice === expected ? "agree" : "disagree";
}

/** A question and its negation: P(yes) of both should sum to 1. */
export const coherent = (p: number, q: number, t: Limits) => Math.abs(p + q - 1) <= t.tolerance;

/** P(yes) of a yes/no answer. */
export function yes(a: Answers, key: string): number {
  const x = a[key];
  if (x?.type !== "noul") throw new Error(`no yes/no answer for ${key}`);
  return x.noul;
}

/** `keys` in an order fixed by `seed` (RFC 0012, §5.1: option order shuffled per item). */
export function shuffle(keys: string[], seed: string): string[] {
  const h = (k: string) => createHash("sha256").update(seed + "\0" + k).digest("hex");
  return [...keys].sort((a, b) => (h(a) < h(b) ? -1 : 1));
}

/** Single-token text such as "p." or "c9.": nothing to judge (RFC 0012, §4.2). */
export const placeholder = (text: string | undefined) => !text?.trim() || !/\s/.test(text.trim());

/** The result ID says what the screen found (skill `read-screens`); only a skipped item gives a reason. */
export function toResult(item: Item, verdict: Verdict | "skipped", reason?: string): Result {
  const why = verdict === "skipped" ? `; ${reason ?? item.skip}` : "";
  return {
    id: `screen.${item.screen}-${verdict}`,
    file: item.file,
    ...(item.line && { line: item.line }),
    severity: verdict === "suspect" || verdict === "unclear" ? "warning" : "info",
    message: `${item.label}: declared ${item.declared}${why}`,
  };
}
