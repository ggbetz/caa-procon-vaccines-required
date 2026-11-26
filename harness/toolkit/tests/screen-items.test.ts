import { describe, expect, it } from "vitest";
import type { Answer, Answers, Item } from "../src/screen/core.ts";
import * as edge from "../src/screen/edge.ts";
import * as formalization from "../src/screen/formalization.ts";
import * as relation from "../src/screen/relation.ts";
import { checkFile } from "../src/reconstruction.ts";

const T = { threshold: 0.9, tolerance: 0.15 };
const fixture = (name: string) => `harness/toolkit/tests/fixtures/logic/${name}.argdown`;
const CEN = "method/examples/censorship/reconstructions";
const MAIN = `${CEN}/main.argdown`;
const ARGS = ["argument-from-freedom-of-speech", "argument-from-racial-hatred", "no-harm-trumps-freedom-of-speech"]
  .map((f) => `${CEN}/arguments/${f}.argdown`);

const noul = (p: number): Answer => ({ type: "noul", noul: p });
const yn = (ps: Record<string, number>): Answers => Object.fromEntries(Object.entries(ps).map(([k, p]) => [k, noul(p)]));
const choice = (c: string, p: number): Answer => ({ type: "choice", choice: c, probabilities: { [c]: p } });
const item = (screen: Item["screen"], declared: string) => ({ screen, declared, label: "x", file: "f", state: "", questions: {} }) as Item;

describe("routing", () => {
  it("formalization", () => {
    const f = (same: number, different: number) => formalization.route(item("formalization", "formula"), yn({ same, different }), T);
    expect(f(0.97, 0.03)).toBe("agrees");
    expect(f(0.02, 0.98)).toBe("suspect");
    expect(f(0.8, 0.2)).toBe("unclear"); // low confidence
    expect(f(0.97, 0.6)).toBe("unclear"); // incoherent
  });

  it("relation", () => {
    const r = (declared: string, ps: Record<string, number>) => relation.route(item("relation", declared), yn(ps), T);
    expect(r("->", { T1: 0.02, T2: 0.97 })).toBe("agrees");
    expect(r("->", { T1: 0.97, T2: 0.02 })).toBe("suspect");
    expect(r("->", { T1: 0.3, T2: 0.7 })).toBe("unclear"); // low confidence
    expect(r("+>", { E1: 0.95, E2: 0.6 })).toBe("unclear"); // incoherent
    expect(r("><", { T1: 0.02, T2: 0.98, F1: 0.03, F2: 0.96 })).toBe("agrees");
    expect(r("><", { T1: 0.02, T2: 0.98, F1: 0.97, F2: 0.03 })).toBe("suspect");
    expect(r("><", { T1: 0.95, T2: 0.95, F1: 0.97, F2: 0.03 })).toBe("suspect"); // despite incoherent pair
  });

  it("edge", () => {
    const e = (declared: string, e1: number, e2: number, e3: Answer) =>
      edge.route(item("edge", declared), { ...yn({ E1: e1, E2: e2 }), E3: e3 }, T);
    expect(e("support", 0.97, 0.02, choice("reason_for", 0.95))).toBe("agrees");
    expect(e("attack", 0.02, 0.97, choice("reason_against", 0.95))).toBe("agrees");
    expect(e("support", 0.02, 0.97, choice("reason_against", 0.95))).toBe("suspect");
    expect(e("support", 0.5, 0.5, choice("reason_for", 0.6))).toBe("unclear"); // low confidence
    expect(e("support", 0.95, 0.95, choice("reason_for", 0.95))).toBe("unclear"); // both high
    expect(e("support", 0.05, 0.5, choice("reason_for", 0.95))).toBe("unclear"); // one disagree
    expect(e("support", 0.05, 0.5, choice("reason_against", 0.95))).toBe("suspect"); // two of three
  });
});

describe("formalization items", () => {
  it("one item per formalized statement, with the argument's declarations", async () => {
    const items = await formalization.items([fixture("syntax_valid")], MAIN);
    expect(items.map((i) => i.label)).toEqual(["<Universal Instantiation>: (1)", "<Universal Instantiation>: (2)", "<Universal Instantiation>: (3)"]);
    expect(items[0].skip).toBeUndefined();
    expect(items[0].state).toBe([
      "Statement: All humans are mortal.",
      "Formula: (forall ((x Person)) (Mortal x))",
      "Declarations:",
      "(declare-sort Person): People",
      "(declare-fun Mortal (Person) Bool): is mortal",
      "(declare-const socrates Person): Socrates",
      "(declare-fun Human (Person) Bool): is human",
    ].join("\n"));
  });

  it("missing gloss: items skipped, lint warns", async () => {
    const items = await formalization.items([fixture("gloss_missing")], MAIN);
    expect(items.every((i) => i.skip === "missing gloss: (declare-fun Mortal (Person) Bool)")).toBe(true);
    const rs = await checkFile(fixture("gloss_missing"), ["validate-syntax"]);
    expect(rs.map((r) => [r.id, r.severity])).toEqual([["formalization.gloss-missing", "warning"]]);
  });

  it("censorship: bare references take their text from main.argdown", async () => {
    const items = await formalization.items(ARGS, MAIN);
    expect(items.length).toBe(9);
    expect(items.every((i) => !i.skip)).toBe(true);
    expect(items.find((i) => i.label === "<Argument from racial hatred>: (5)")?.state).toContain("Statement: Censorship is not wrong in principle.");
    expect(await formalization.items(ARGS, MAIN, "Argument from racial hatred")).toHaveLength(5);
  });
});

describe("relation items", () => {
  it("placeholder sides are skipped", async () => {
    const [i] = await relation.items([fixture("relations_unchecked")], MAIN);
    expect(i.label).toBe("[P] -> [Q]");
    expect(i.skip).toBeDefined();
  });

  it("censorship: only the relation with an unformalized side, text from main.argdown", async () => {
    const items = await relation.items(ARGS, MAIN);
    expect(items.map((i) => [i.label, i.skip])).toEqual([["(3) -> [Absolute Freedom of Speech]", undefined]]);
    expect(items[0].state).toBe("A: Freedom of speech is not an absolute right.\nB: Freedom of speech is an absolute right.");
    expect(Object.keys(items[0].questions)).toEqual(["T1", "T2"]);
    expect(await relation.items(ARGS, MAIN, "Argument from racial hatred")).toEqual([]);
  });
});

describe("reflexive relations", () => {
  it("are not screened", async () => {
    const f = fixture("relations_reflexive");
    expect((await relation.items([f], f)).map((i) => i.label)).toEqual(["[A] -> [B]"]);
    expect((await edge.items(f)).map((i) => i.label)).toEqual(["[A] -> [B]", "<X> +> [A]"]);
  });
});

describe("edge items", () => {
  it("censorship map: 7 edges with texts", async () => {
    const items = await edge.items(`${CEN}/map.argdown`, MAIN);
    expect(items).toHaveLength(7);
    expect(items.every((i) => !i.skip && !/: $/m.test(i.state))).toBe(true);
    const e = items.find((i) => i.label === "<Argument from racial hatred> +> [Censorship]")!;
    expect(e.declared).toBe("support");
    expect(e.state).toBe("Source: <Argument from racial hatred>: Because legislation against incitement to racial hatred is a permissible form of censorship, censorship is not wrong in principle.\nTarget: [Censorship]: Censorship is not wrong in principle.");
    const e3 = e.questions.E3;
    expect(e3.type === "choice" && Object.keys(e3.criteria).sort()).toEqual(["reason_against", "reason_for", "topic_only"]);
  });
});
