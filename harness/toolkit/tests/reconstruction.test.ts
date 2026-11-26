import { cpSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { checkFile, commands } from "../src/reconstruction.ts";
import { paths } from "../src/core/project.ts";

const fixture = (name: string) => `harness/toolkit/tests/fixtures/logic/${name}.argdown`;
const TREE = ["validate-tree"];
const SYNTAX = ["validate-syntax"];
const VALIDITY = [...TREE, ...SYNTAX, "check-validity"];
const RELEVANCE = [...VALIDITY, "check-relevance"];
const RELATIONS = [...VALIDITY, "check-relations"];

const errors = (rs: { severity: string; id: string }[]) => rs.filter((r) => r.severity === "error");
const run = (key: string, ...positionals: string[]) =>
  commands[key].run({ paths: paths("method/examples/censorship"), positionals, force: false });

describe("logic fixtures", () => {
  const checks = [
    ["tree", TREE],
    ["syntax", SYNTAX],
    ["validity", VALIDITY],
    ["relevance", RELEVANCE],
  ] as const;

  for (const [name, steps] of checks) {
    it(`${name}: valid has no errors, invalid has ${name} errors`, async () => {
      expect(errors(await checkFile(fixture(`${name}_valid`), steps))).toEqual([]);
      const bad = errors(await checkFile(fixture(`${name}_invalid`), steps));
      expect(bad.length).toBeGreaterThan(0);
      expect(bad.map((r) => r.id)).toContain(name);
    });
  }

  it("all_valid passes, all_invalid fails", async () => {
    expect(errors(await checkFile(fixture("all_valid"), RELEVANCE))).toEqual([]);
    expect(errors(await checkFile(fixture("all_invalid"), RELEVANCE)).length).toBeGreaterThan(0);
  });

  it("filters by argument label", async () => {
    const rs = await checkFile(fixture("tree_invalid"), TREE, "Wrong Index");
    expect(rs.length).toBeGreaterThan(0);
    expect(rs.every((r) => r.message.startsWith("<Wrong Index>"))).toBe(true);
  });
});

describe("relation check", () => {
  const rel = async (name: string) => (await checkFile(fixture(name), ["skip-unformalized", ...RELATIONS])).filter((r) => r.id !== "formalization.skipped");

  it("passes: XOR, reversed forms, bare target reusing a title's formula", async () => {
    expect(await rel("relations_xor_pass")).toEqual([]);
    expect(await rel("relations_reversed")).toEqual([]);
    expect(await rel("relations_bare_target")).toEqual([]);
  });

  it("contrary-only `><` fails with a hint to use `->`", async () => {
    const rs = await rel("relations_contrary_only");
    expect(rs.map((r) => [r.id, r.severity])).toEqual([["formalization.relation-fails", "error"]]);
    expect(rs[0].message).toContain("[Big] >< [Small]");
    expect(rs[0].message).toContain("use `->`");
    expect(rs[0].line).toBe(14);
  });

  it("`->` that is compatible fails", async () => {
    const rs = await rel("relations_contrary_fail");
    expect(rs.map((r) => r.id)).toEqual(["formalization.relation-fails"]);
    expect(rs[0].message).toContain("can both be true");
  });

  it("`+>` that is not entailed fails", async () => {
    const rs = await rel("relations_entail_fail");
    expect(rs.map((r) => r.id)).toEqual(["formalization.relation-fails"]);
    expect(rs[0].message).toContain("[P] +> [Q]: [P] does not entail [Q]");
  });

  it("reversed forms keep their orientation", async () => {
    const rs = await rel("relations_reversed_wrong");
    expect(rs.map((r) => r.id)).toEqual(["formalization.relation-fails"]);
    expect(rs[0].message).toContain("[R] +> [P]");
  });

  it("relations with an unformalized side are counted in one info result", async () => {
    const rs = await rel("relations_unchecked");
    expect(rs.map((r) => [r.id, r.severity])).toEqual([["formalization.relation-unchecked", "info"]]);
    expect(rs[0].message).toMatch(/^<.*>: 1 relation\(s\) not checked: a side has no formula in this file/);
  });

  it("two formulas for one title clash", async () => {
    const rs = await rel("relations_formula_clash");
    expect(rs.map((r) => [r.id, r.severity])).toEqual([["formalization.formula-clash", "error"]]);
    expect(rs[0].message).toContain("[Q]");
  });

  it("yields nothing for unformalized arguments and the map file", async () => {
    const dir = "method/examples/censorship/reconstructions";
    const unformalized = await checkFile(`${dir}/arguments/no-harm-trumps-freedom-of-speech.argdown`, ["skip-unformalized", ...RELATIONS]);
    expect(unformalized.map((r) => r.id)).toEqual(["formalization.skipped"]);
    expect(await checkFile(`${dir}/map.argdown`, ["skip-unformalized", ...RELATIONS])).toEqual([]);
  });
});

describe("censorship project", () => {
  it("reconstruction validate passes", async () => {
    expect((await run("reconstruction validate")).passed).toBe(true);
  });

  // Only the freedom-of-speech and racial-hatred arguments carry formulas; the
  // no-harm argument has none and is skipped (default spec: formalize: selected).
  it("formalization lint skips the unformalized argument", async () => {
    const r = await run("formalization lint");
    expect(r.passed).toBe(true);
    expect(r.results.map((x) => x.id)).toEqual(["formalization.skipped"]);
  });

  it("formalization validate passes: formalized arguments are checked, the unformalized one is skipped", async () => {
    const r = await run("formalization validate");
    expect(r.passed).toBe(true);
    expect(r.results.map((x) => x.id).sort()).toEqual(["formalization.skipped"]);
    // has an intermediate conclusion: local inferences read `inference.data.from`
    expect((await run("formalization validate", "Argument from racial hatred")).passed).toBe(true);
  });

  it("spec `formalize: all` requires every argument to be formalized", async () => {
    const root = mkdtempSync(join(tmpdir(), "caa-"));
    cpSync("method/examples/censorship/reconstructions", join(root, "reconstructions"), { recursive: true });
    writeFileSync(join(root, "spec.md"), "---\ntitle: t\nowner: o\nformalize: all\n---\n");
    const r = await commands["formalization validate"].run({ paths: paths(root), positionals: [], force: false });
    expect(r.passed).toBe(false);
    expect(r.results.filter((x) => x.severity === "error").every((x) => x.file.includes("no-harm-trumps"))).toBe(true);
  });

  it("inspect shows the premise-conclusion structure", async () => {
    const r = await run("reconstruction inspect", "Argument from racial hatred");
    expect(r.results.filter((x) => x.id === "inspect.statement")).toHaveLength(5);
    expect(r.results.filter((x) => x.id === "inspect.inference").map((x) => x.message)).toEqual([
      "(3) inferred from [1, 2]",
      "(5) inferred from [3, 4]",
    ]);
  });

  it("inspect lists the relations declared in the file", async () => {
    const r = await run("reconstruction inspect", "Argument from Freedom of Speech");
    expect(r.results.filter((x) => x.id === "inspect.relation").map((x) => x.message)).toEqual([expect.stringMatching(/^relation: \[.+\] >< \[Censorship\]$/)]);
  });

  it("a multi-word title may come unquoted, as several words", async () => {
    const quoted = await run("reconstruction inspect", "Argument from racial hatred");
    expect((await run("reconstruction inspect", "Argument", "from", "racial", "hatred")).results).toEqual(quoted.results);
    const byTitle = await run("reconstruction validate", "Argument from racial hatred");
    expect((await run("reconstruction validate", "Argument", "from", "racial", "hatred")).stats).toEqual(byTitle.stats);
  });

  it("lint takes ARG like validate: a title or a file name", async () => {
    const byTitle = (await run("reconstruction validate", "Argument from racial hatred")).stats;
    for (const arg of [["Argument from racial hatred"], ["Argument", "from", "racial", "hatred"]])
      expect((await run("reconstruction lint", ...arg)).stats).toEqual(byTitle);
    for (const arg of ["argument-from-racial-hatred", "argument-from-racial-hatred.argdown"])
      expect((await run("reconstruction lint", arg)).stats).toMatchObject({ files: 1 });
    await expect(run("reconstruction lint", "Nope")).rejects.toThrow(/argument not found/);
  });

  it("unknown ARG is a usage error", async () => {
    await expect(run("reconstruction inspect", "Nope")).rejects.toThrow(/not found/);
    await expect(run("reconstruction validate", "Nope")).rejects.toThrow(/not found/);
  });

  it("unknown ARG names the closest titles", async () => {
    await expect(run("reconstruction inspect", "racial-hatred")).rejects.toThrow(/closest titles: "Argument from racial hatred"/);
  });
});

describe("ARG as a file name", () => {
  const file = "method/examples/censorship/reconstructions/arguments/argument-from-racial-hatred.argdown";

  it("selects that file, without the global test", async () => {
    for (const arg of ["argument-from-racial-hatred", "argument-from-racial-hatred.argdown", "arguments/argument-from-racial-hatred.argdown", file]) {
      const r = await run("reconstruction validate", arg);
      expect(r.passed).toBe(true);
      expect(r.stats).toMatchObject({ files: 1 });
    }
  });

  it("inspect shows the one argument the file reconstructs", async () => {
    const byFile = await run("reconstruction inspect", "argument-from-racial-hatred");
    const byTitle = await run("reconstruction inspect", "Argument from racial hatred");
    expect(byFile.results).toEqual(byTitle.results);
  });

  it("inspect asks for the title when the file reconstructs several arguments", async () => {
    const root = mkdtempSync(join(tmpdir(), "caa-"));
    cpSync("method/examples/censorship/reconstructions", join(root, "reconstructions"), { recursive: true });
    writeFileSync(join(root, "reconstructions", "arguments", "two.argdown"),
      "<Alpha>\n\n(1) P.\n(2) If P, then Q.\n-- {from: [1, 2]} --\n(3) Q.\n\n<Beta>\n\n(1) R.\n(2) If R, then S.\n-- {from: [1, 2]} --\n(3) S.\n");
    const go = (key: string, arg: string) => commands[key].run({ paths: paths(root), positionals: [arg], force: false });
    await expect(go("reconstruction inspect", "two")).rejects.toThrow(/two reconstructs 2 arguments: "Alpha", "Beta"; give the title/);
    expect((await go("reconstruction inspect", "Beta")).results[0].message).toBe("<Beta>");
    const r = await go("reconstruction validate", "two");
    expect(r.stats).toMatchObject({ files: 1 });
  });
});
