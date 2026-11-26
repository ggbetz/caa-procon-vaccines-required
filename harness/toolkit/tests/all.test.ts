import { appendFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";

// map validate keeps tmp/map.json under the example root
afterAll(() => rmSync(join("method/examples/censorship", "tmp"), { recursive: true, force: true }));
import { commands as alignment, grounding } from "../src/alignment.ts";
import { attributes, CHECKS, commands as all } from "../src/all.ts";
import { apiKeys, commands as env } from "../src/env.ts";
import { commands as map, LEGEND } from "../src/map.ts";
import { commands as reconstruction } from "../src/reconstruction.ts";
import { commands as spec } from "../src/spec.ts";
import { cue } from "../src/core/cue.ts";
import { formatText } from "../src/core/diagnostics.ts";
import { loadArgdown, paths } from "../src/core/project.ts";

const CENSORSHIP = "method/examples/censorship";
const run = (cmds: Record<string, any>, key: string, root = CENSORSHIP, positionals: string[] = []) =>
  cmds[key].run({ paths: paths(root), positionals, force: false });
const ids = (r: any) => r.results.filter((x: any) => x.severity === "error").map((x: any) => x.id);

/** Copy of the censorship example whose annotation_ids point into the copy; `edit` mutates it. */
function broken(edit: (root: string, replaceIn: (rel: string, from: string, to: string) => void) => void): string {
  const root = mkdtempSync(join(tmpdir(), "caa-"));
  cpSync(CENSORSHIP, root, { recursive: true });
  for (const f of readdirSync(join(root, "reconstructions"), { recursive: true }) as string[]) {
    if (!f.endsWith(".argdown")) continue;
    const p = join(root, "reconstructions", f);
    writeFileSync(p, readFileSync(p, "utf8").replaceAll(CENSORSHIP, root));
  }
  edit(root, (rel, from, to) => {
    const p = join(root, rel);
    const s = readFileSync(p, "utf8");
    if (!s.includes(from)) throw new Error(`${from} not in ${rel}`);
    writeFileSync(p, s.replace(from, to));
  });
  return root;
}

const YML = "annotations/censorship.yml";
const MAP = "reconstructions/map.argdown";

describe("map lint: include graph", () => {
  it("passes on censorship", async () => {
    const r = await run(map, "map lint");
    expect(r.passed).toBe(true);
  });
  it("reports orphan and dangling includes", async () => {
    const orphan = broken((root) => writeFileSync(join(root, "reconstructions/orphan.argdown"), "[X]: x\n"));
    expect(ids(await run(map, "map lint", orphan))).toEqual(["includes.orphan"]);
    const dangling = broken((root) => appendFileSync(join(root, "reconstructions/main.argdown"), "@include(nope.argdown)\n"));
    expect(ids(await run(map, "map lint", dangling))).toEqual(["includes.dangling"]);
  });
  it("fails on a missing entrypoint", async () => {
    expect(ids(await run(map, "map lint", "/nonexistent"))).toEqual(["includes.entrypoint"]);
  });
});

describe("alignment validate", () => {
  it("passes on censorship; relations of unreconstructed arguments are unchecked", async () => {
    const r = await run(alignment, "alignment validate");
    expect(r.passed).toBe(true);
    expect(r.results.map((x: any) => x.id).filter((id: string) => id !== "alignment.grounded")).toEqual(["alignment.relations-unchecked"]);
    expect(r.results.find((x: any) => x.message.includes("<Argument from Freedom of Speech> -> [Censorship]")).message)
      .toMatch(/is grounded by `\[Untitled 3\] >< \[Censorship\]` \(.*argument-from-freedom-of-speech\.argdown:\d+\)$/);
  });

  it("warns about an annotated relation with no map edge", async () => {
    const root = broken((_r, replaceIn) => replaceIn(MAP, "    <- <Causal link questionable>\n", ""));
    const r = await run(alignment, "alignment validate", root);
    expect(r.passed).toBe(true);
    expect(r.results.filter((x: any) => x.severity === "warning").map((x: any) => [x.id, x.message])).toEqual([
      ["alignment.edge-missing", "A-causal-link attacks A-sex-violence, but map.argdown has no attack edge from 'Causal link questionable' to 'Excessive sex and violence'"]]);
  });

  const CLQ = "    <- <Causal link questionable>\n";
  it.each([
    ["attack via a claim node", CLQ, "    <- [Media Harmless]: Media violence does not cause violent behaviour.\n      <+ <Causal link questionable>\n", []],
    ["support via a claim node", "  <+ <Excessive sex and violence>\n" + CLQ,
      "  <+ [Media Bannable]: Excessive media violence may be banned.\n    <+ <Excessive sex and violence>\n  " + CLQ, []],
    ["attack via an argument node", CLQ, "    <- <Media Harmless>: Media violence is harmless.\n      <+ <Causal link questionable>\n", ["alignment.edge-missing"]],
    ["path of the other kind", CLQ, "    <+ [Media Harmless]: Media violence does not cause violent behaviour.\n      <+ <Causal link questionable>\n", ["alignment.edge-missing"]],
  ])("edge direction: %s", async (_name, from, to, expected) => {
    const root = broken((_r, replaceIn) => replaceIn(MAP, from, to));
    const r = await run(alignment, "alignment validate", root);
    expect(r.results.map((x: any) => x.id).filter((id: string) => id.startsWith("alignment.edge-"))).toEqual(expected);
  });

  it("checks grounding of relations in reconstructions", async () => {
    const dir = "harness/toolkit/tests/fixtures/dialectics/grounding";
    const rs = await grounding({ ...paths("."), entrypoint: `${dir}/main.argdown` });
    const errors = rs.filter((x) => x.severity === "error");
    expect(errors.map((x) => x.message.match(/edge (.*?) \(line/)![1])).toEqual(
      ["[Y3] -> <B3>", "<A8> -> [S8]", "<A9> -> <B9>", "<A10> -> <B10>", "<A6> -> <B11>", "[C15] -> [D15]", "[C16] >< [D16]"]);
    expect(errors[0].message).toContain("the relations declared in the files of <B3> do not imply that [Y3] and a premise of <B3> ([Q3]) are not both true");
    expect(errors[0].message).toMatch(/it follows with `\[Y3\] >< \[Q3\]` \(.*arguments\/a8\.argdown:\d+\): declare it in the argument file of <B3>$/);
    expect(errors[1].message).toContain("that [C8] (conclusion of <A8>) and [S8] are not both true");
    expect(errors[1].message).not.toContain("it follows with");
    expect(errors[0].message).not.toContain("split");
    expect(errors[2].message).toContain("[C9] is incompatible with [I9], an intermediate conclusion of <B9>: split <B9> after [I9]");
    expect(errors[3].message).toContain("[I10], an intermediate conclusion of <A10>, is incompatible with [Q10]: split <A10> after [I10]");
    expect(errors[4].message).toMatch(/\[Untitled \d+\] has no title, so no declared logical relation can reach it: give it one, then declare a relation that holds$/);
    expect(errors[5].message).toContain("declared in any argument file do not imply that [C15] and [D15] are not both true");
    expect(errors[6].message).toContain("do not imply that exactly one of [C16] and [D16] is true");
    expect(errors.every((x) => x.file === `${dir}/map.argdown`)).toBe(true);
    expect(rs.find((x) => x.id === "alignment.relations-unchecked")?.message).toMatch(/^3 relation/);
    expect(rs.some((x) => x.message.includes("[C17]"))).toBe(false);
    expect(rs.filter((x) => x.id === "alignment.grounded").every((x) => /is grounded (by `\[.*\]` \(.*\.argdown:\d+\)|without)/.test(x.message))).toBe(true);
    expect(await grounding({ ...paths("."), entrypoint: "nowhere/main.argdown" })).toEqual([]);
  });

  it.each([
    ["grounding-inconsistent", "the relations declared in argument files are inconsistent: `[A] >< [B]`"],
    ["grounding-forced", "force statements: [A] is logically false"],
  ])("%s: grounding is not checked", async (name, text) => {
    const rs = await grounding({ ...paths("."), entrypoint: `harness/toolkit/tests/fixtures/dialectics/${name}/main.argdown` });
    expect(rs.map((x) => [x.id, x.severity])).toEqual([["alignment.grounding-skipped", "info"]]);
    expect(rs[0].message).toContain(text);
  });

  it("grounding is invariant under added formulas", async () => {
    const base = "harness/toolkit/tests/fixtures/dialectics";
    const norm = async (name: string) =>
      JSON.stringify(await grounding({ ...paths("."), entrypoint: `${base}/${name}/main.argdown` })).replaceAll(`${base}/${name}`, "ROOT");
    const plain = await norm("grounding");
    expect(plain).toContain("ROOT/map.argdown");
    expect(await norm("grounding-formalized")).toEqual(plain);
  });

  const cases: [string, string, string, string, string[]][] = [
    ["unknown label", YML, "labels: [Censorship]", "labels: [Nonexistent]", ["alignment.unknown-label", "alignment.asymmetric"]],
    ["kind mismatch", YML, "labels: [Censorship]", "labels: [Argument from racial hatred]", ["alignment.kind-mismatch", "alignment.asymmetric"]],
    ["asymmetric link", YML, "\n      labels: [Excessive sex and violence]", "", ["alignment.asymmetric"]],
    ["unresolved annotation", YML, "'^## Con'", "'^## Nope'", ["alignment.bad-annotation"]],
    ["missing id", MAP, `"A-racial-hatred"`, `"A-nowhere"`, ["alignment.missing-id", "alignment.asymmetric"]],
    ["inverted edge", YML, "labels: [Censorship]", "supports: [A-racial-hatred]\n      labels: [Censorship]", ["alignment.edge-mismatch"]],
    ["edge of the other kind", YML, "attacks: [A-sex-violence]", "supports: [A-sex-violence]", ["alignment.edge-mismatch"]],
    ["missing file", MAP, "censorship.yml:", "gone.yml:", ["alignment.missing-file", "alignment.asymmetric"]],
  ];
  it("reports a title shared by an argument and a claim once, and still checks both nodes", async () => {
    const root = broken((r) => appendFileSync(join(r, MAP), "\n[Argument from racial hatred]: A claim.\n"));
    const r = await run(alignment, "alignment validate", root);
    expect(ids(r)).toEqual(["alignment.title-collision"]);
    expect(r.results.find((x: any) => x.id === "alignment.title-collision").message).toContain("censorship.yml#A-racial-hatred");
  });
  it.each(cases)("detects %s", async (_name, file, from, to, expected) => {
    const root = broken((_r, replaceIn) => replaceIn(file, from, to));
    const r = await run(alignment, "alignment validate", root);
    expect(r.passed).toBe(false);
    expect(new Set(ids(r))).toEqual(new Set(expected));
  });

});

describe("map and reconstruction lint, map validate", () => {
  it("pass on censorship", async () => {
    for (const [cmds, key] of [[map, "map lint"], [map, "map validate"], [reconstruction, "reconstruction lint"]] as const) {
      expect((await run(cmds, key)).passed, key).toBe(true);
    }
  });
  it("lint reports parse errors with the line in the file itself", async () => {
    const root = broken((r) => appendFileSync(join(r, "reconstructions/arguments/argument-from-racial-hatred.argdown"), "\n\n<X>\n\n  (1) [Y]: y\n"));
    const r = await run(reconstruction, "reconstruction lint", root);
    expect(r.results.map((x: any) => [x.id, x.file.endsWith("racial-hatred.argdown")])).toEqual([["argdown.syntax", true]]);
    expect((await run(map, "map lint", root)).passed).toBe(true); // main.argdown's own text is fine
  });
  it("reconstruction lint checks the given files only", async () => {
    const root = broken((r) => writeFileSync(join(r, "snippet.argdown"), "<X>\n\n  (1) [Y]: y\n"));
    const r = await run(reconstruction, "reconstruction lint", root, [join(root, "snippet.argdown")]);
    expect(r.results.map((x: any) => [x.id, x.file.endsWith("snippet.argdown")])).toEqual([["argdown.syntax", true]]);
  });
  it("lint flags a metadata block that opens one-line style and continues on the next lines", async () => {
    const snippet = [
      "<X>", "", "(1) P.", '{formula: "p", declarations: {"(declare-const p Bool)": "P"}}', '-- {"from": [1]} --',
      "(2) [C]: Q.", "{", '  formula: "p"', "}", "  -> [T]", '     {formula: "(not p)"', "      declarations:",
      '        "(declare-const r Bool)": "R"}', "",
    ].join("\n");
    const root = broken((r) => writeFileSync(join(r, "snippet.argdown"), snippet));
    const r = await run(reconstruction, "reconstruction lint", root, [join(root, "snippet.argdown")]);
    expect(r.results.map((x: any) => [x.id, x.line])).toEqual([["argdown.metadata-mixed", 11]]);
  });
  it("validate warns on a title shared by an argument and a claim", async () => {
    const root = broken((r) => appendFileSync(join(r, MAP), "\n[Argument from racial hatred]: A claim.\n"));
    const r = await run(map, "map validate", root);
    expect(r.passed).toBe(true);
    expect(r.results.filter((x: any) => x.severity === "warning").map((x: any) => x.id)).toEqual(["map.title-collision"]);
  });
  it("validate applies argdown.cue and the project constraints", async () => {
    const root = broken((r) => {
      mkdirSync(join(r, "constraints"));
      writeFileSync(join(r, "constraints/argdown.specs.cue"), "package caa\n\nreconstructionCount: >=5\n");
    });
    const r = await run(map, "map validate", root);
    expect(ids(r)).toEqual(["cue"]);
    expect(r.results.some((x: any) => x.id === "map.json-written" && x.severity === "info")).toBe(true);
    expect(JSON.parse(readFileSync(join(root, "tmp/map.json"), "utf8"))).toHaveProperty("arguments");
  });

  it.each([[2, []], [3, ["cue"]], [7, ["cue"]]])("validate: implicit_premises [%i]", async (n, expected) => {
    const root = broken((_r, replaceIn) => replaceIn("reconstructions/arguments/no-harm-trumps-freedom-of-speech.argdown",
      "<No-Harm trumps Freedom-of-Speech>\n", `<No-Harm trumps Freedom-of-Speech> {implicit_premises: [${n}]}\n`));
    expect(ids(await run(map, "map validate", root))).toEqual(expected);
  });
});

describe("map inspect and stats: components", () => {
  const edgeSet = (m: any) => new Set(m.map.edges.map((e: any) => `${e.relationType}|${e.from.title}|${e.to.title}`));
  /** A project whose map is `text`. */
  const project = (text: string) => {
    const root = mkdtempSync(join(tmpdir(), "caa-"));
    mkdirSync(join(root, "reconstructions"));
    writeFileSync(join(root, "reconstructions/main.argdown"), text);
    return root;
  };
  const MIXED = [
    "[T]: Thesis.", "  <+ <A>: Desc A.", "    <_ <U>: Undercutter.", "  <- <B>: Desc B.", "  >< [Z]: Not T.", "",
    "[P]: P holds.", "  >< [Q]: Q holds.", "",
    "<X>: Attacks Y.", "  -> <Y>: Attacks X.", "    -> <X>", "",
    "<Lone>: Alone.", "", "[Lone claim]: Alone too.", "",
  ].join("\n");

  it("outlines censorship as Argdown with the same edges, root first", async () => {
    const r = await run(map, "map inspect");
    expect(r.text.split("\n").slice(0, 5)).toEqual([LEGEND, "", "/* Component 1 */", "", "[Censorship]: Censorship is not wrong in principle."]);
    expect(r.text).not.toContain("/* Isolated */");
    const before = await loadArgdown(`${CENSORSHIP}/reconstructions/main.argdown`, ["build-map"]);
    const after = await loadArgdown(join(project(r.text), "reconstructions/main.argdown"), ["build-map"]);
    expect(after.parserErrors ?? []).toEqual([]);
    expect(edgeSet(after)).toEqual(edgeSet(before));
  });
  it("groups components, ranks from the roots, lists isolated nodes last", async () => {
    const { text } = await run(map, "map inspect", project(MIXED));
    const blocks = text.split("\n\n");
    expect(blocks.filter((b: string) => b.startsWith("/*"))).toEqual([LEGEND, "/* Component 1 */", "/* Component 2 */", "/* Component 3 */", "/* Isolated */"]);
    expect(blocks.filter((b: string) => !b.startsWith("/*")).map((b: string) => b.split(":")[0])).toEqual(
      ["[T]", "<A>", "<B>", "[Z]", "<U>", "[P]", "[Q]", "<X>", "<Y>", "<Lone>", "[Lone claim]"]);
    expect(blocks).toContain("<A>: Desc A.\n  +> [T]\n  <_ <U>");
    expect(blocks).toContain("[Q]: Q holds.\n  >< [P]");
    expect(blocks).toContain("<X>: Attacks Y.\n  -> <Y>\n  <- <Y>");
  });
  const inspect = (positionals: string[], options: Record<string, string> = {}, root = CENSORSHIP) =>
    map["map inspect"].run({ paths: paths(root), positionals, force: false, options }) as Promise<{ text: string }>;
  it("TITLE: the node and its neighbours, relations leading out marked", async () => {
    const blocks = (await inspect(["Absolute Freedom of Speech"])).text.split("\n\n");
    expect(blocks.slice(1)).toEqual([
      "/* Neighbourhood of [Absolute Freedom of Speech], depth 1: 3 of 8 nodes in component 1 */",
      "[Absolute Freedom of Speech]: Freedom of speech is an absolute right.\n  +> <Argument from Freedom of Speech>\n  <- <No-Harm trumps Freedom-of-Speech>",
      expect.stringMatching(/^<Argument from Freedom of Speech>: .*\n  -> \[Censorship\] \/\* outside \*\/\n  <\+ \[Absolute Freedom of Speech\]$/),
      expect.stringMatching(/^<No-Harm trumps Freedom-of-Speech>: .*\n  -> \[Absolute Freedom of Speech\]$/),
    ]);
  });
  it("TITLE: one quoted argument, [..], <..> and \\x3C..\\x3E name the same node", async () => {
    const head = async (p: string[]) => (await inspect(p)).text.split("\n\n")[1];
    const want = await head(["Absolute", "Freedom", "of", "Speech"]);
    for (const t of ["Absolute Freedom of Speech", "[Absolute Freedom of Speech]"]) expect(await head([t])).toBe(want);
    const arg = await head(["Causal link questionable"]);
    expect(arg).toBe("/* Neighbourhood of <Causal link questionable>, depth 1: 2 of 8 nodes in component 1 */");
    for (const t of ["<Causal link questionable>", "\\x3CCausal link questionable\\x3E"]) expect(await head([t])).toBe(arg);
    await expect(inspect(["[Causal link questionable]"])).rejects.toThrow(/no argument or claim titled/);
  });
  it("--depth: neighbours of neighbours; the whole component needs no marks", async () => {
    const { text } = await inspect(["Absolute Freedom of Speech"], { depth: "4" });
    expect(text).toContain("depth 4: 8 of 8 nodes in component 1");
    expect(text).not.toContain("/* outside */");
    expect((await inspect(["Absolute Freedom of Speech"], { depth: "2" })).text).toContain("depth 2: 4 of 8 nodes");
    await expect(inspect(["Censorship"], { depth: "0" })).rejects.toThrow(/--depth must be a positive integer/);
    await expect(inspect([], { depth: "2" })).rejects.toThrow(/--depth needs a TITLE/);
  });
  it("TITLE: isolated nodes; unknown titles suggest similar ones", async () => {
    const { text } = await inspect(["Lone claim"], {}, project(MIXED));
    expect(text.split("\n\n").slice(1)).toEqual(["/* Neighbourhood of [Lone claim], depth 1: isolated: no relations in the map */", "[Lone claim]: Alone too."]);
    await expect(inspect(["Freedom of Speech"])).rejects.toThrow(/similar: .*<Argument from Freedom of Speech>/);
  });
  it("counts components and isolated nodes", async () => {
    expect((await run(map, "map stats")).stats).toMatchObject({ components: 1, isolated: 0 });
    expect((await run(map, "map stats", project(MIXED))).stats).toMatchObject({ components: 3, isolated: 2 });
  });
  it("counts comment lines: line, block and HTML comments, not // in URLs", async () => {
    const text = ["/* header", "   more */", "[T]: Thesis. // note", "<A>: See https://x.org.", "<!-- a -->", "  <+ <A>", ""].join("\n");
    expect((await run(map, "map stats", project(text))).stats.text).toEqual({ files: 1, lines: 7, words: 16, commentLines: 4 });
  });
});

describe("map export", () => {
  it("writes <root>/tmp/map.png", async () => {
    const root = broken(() => {});
    const r = await run(map, "map export", root);
    expect(r.passed).toBe(true);
    expect(readFileSync(join(root, "tmp/map.png")).subarray(1, 4).toString()).toBe("PNG");
  });
  it("renders only the given sections, including their subsections", async () => {
    const root = broken((r) => writeFileSync(join(r, "reconstructions/map.argdown"),
      "# Pro\n\n[A]: a.\n  <+ <P>: p.\n\n## Detail\n\n[D]: d.\n  <+ <Q>: q.\n\n# Contra\n\n[C]: c.\n  <- <R>: r.\n"));
    const r = await map["map export"].run({ paths: paths(root), positionals: ["Pro"], force: false });
    expect(r.results.map((x: any) => x.file.replace(root, ""))).toEqual(["/tmp/map-pro.png"]);
    await expect(map["map export"].run({ paths: paths(root), positionals: ["Nope"], force: false })).rejects.toThrow(/no such section: Nope/);
  });
});

describe("spec", () => {
  it("lint passes on the shipped constraints; method schemas are cue-fmt formatted", async () => {
    expect((await run(spec, "spec lint", "work")).passed).toBe(true);
    expect(cue(["fmt", "--check", "method/schemas/argdown.cue", "method/schemas/spec.cue", "method/schemas/annotation.cue"]).status).toBe(0);
  });
  it("lint flags unformatted project constraints", async () => {
    const root = broken((r) => {
      mkdirSync(join(r, "constraints"));
      writeFileSync(join(r, "constraints/argdown.specs.cue"), "package caa\n\nx:    1\n");
    });
    expect((await run(spec, "spec lint", root)).results.map((x: any) => x.id)).toEqual(["cue.format"]);
  });
  it("validate: missing spec is fine, invalid fields fail", async () => {
    expect((await run(spec, "spec validate")).results.map((x: any) => x.id)).toEqual(["spec.missing"]);
    expect((await run(spec, "spec validate", "work")).passed).toBe(true);
    const withFront = (front: string) => broken((r) => writeFileSync(join(r, "spec.md"), `---\ntitle: t\nowner: o\n${front}\n---\n`));
    const bad = await run(spec, "spec validate", withFront("formalize: some"));
    expect(bad.results[0].message).toMatch(/^formalize: /);
    const unknown = await run(spec, "spec validate", withFront("foo: 1"));
    expect(unknown.results.map((x: any) => x.message)).toEqual([expect.stringMatching(/^foo: field not allowed/)]);
  });
});

describe("all lint, validate and evaluate", () => {
  it("validate passes on censorship and lists every check", async () => {
    const r = await run(all, "all validate");
    expect(r.passed).toBe(true);
    expect(Object.keys(r.stats.checks)).toEqual(CHECKS);
  });
  it("validate fails on a broken copy and names the failed checks", async () => {
    const root = broken((_r, replaceIn) => replaceIn(MAP, "censorship.yml:", "gone.yml:"));
    const r = await run(all, "all validate", root);
    expect(r.passed).toBe(false);
    expect(Object.entries(r.stats.checks).filter(([, v]) => v === "FAILED").map(([k]) => k)).toEqual(["alignment validate"]);
  });
  it("all lint runs only the lint checks", async () => {
    const r = await run(all, "all lint");
    expect(r.passed).toBe(true);
    expect(Object.keys(r.stats.checks).every((c) => c.endsWith(" lint"))).toBe(true);
  });
  it("attributes.yaml maps every check exactly once", () => {
    expect(attributes().flatMap((a) => a.checks ?? []).sort()).toEqual([...CHECKS].sort());
  });
  it("evaluate tags results with attributes", async () => {
    const r = await run(all, "all evaluate");
    expect(Object.keys(r.stats)).toEqual(["W", "A", "B", "C", "D", "E", "judgment"]);
    expect(r.results.every((x: any) => x.attribute)).toBe(true);
  });
  it("evaluate reports judgment questions as open", async () => {
    const r = await run(all, "all evaluate");
    const open = r.results.filter((x: any) => x.id.startsWith("judgment.")).length;
    expect(open).toBeGreaterThan(0);
    expect(r.stats.judgment).toEqual({ open });
    expect(formatText(r).split("\n").at(-1)).toBe(
      `all evaluate: passed: checks (0 errors, 0 warnings); ${open} judgment questions open, answered by review`);
  });
});

describe("stats and inspect", () => {
  it("map stats counts the map's nodes and edges, not titled statements and relations inside reconstructions", async () => {
    expect((await run(map, "map stats")).stats).toEqual({ arguments: 6, claims: 2, reconstructed: 3, supports: 3, attacks: 4, components: 1, isolated: 0,
      text: { files: 5, lines: 187, words: 712, commentLines: 33 } });
  });
  it("alignment stats", async () => {
    const s = (await run(alignment, "alignment stats")).stats;
    expect(s.arguments).toEqual({ count: 6, of: 6, ratio: 1 });
    expect(s.spans).toEqual({ count: 7, of: 7, ratio: 1 });
  });
  it("all stats merges artifact stats", async () => {
    const s = (await run(all, "all stats")).stats;
    expect(s.map.arguments).toBe(6);
    expect(s.alignment.spans.of).toBe(7);
  });
});

describe("env doctor", () => {
  it("returns a report with versions", async () => {
    const r = await env["env doctor"].run({ paths: paths(), positionals: [], force: false });
    expect(r.check).toBe("doctor");
    expect(r.stats?.node).toBeTruthy();
    expect(r.stats?.template).toMatch(/^\d+\.\d+\.\d+$/);
  });

  it("warns about empty keys of the providers models.yaml uses", () => {
    const dir = mkdtempSync(join(tmpdir(), "caa-models-"));
    const file = join(dir, "models.yaml");
    writeFileSync(file, [
      "default: a/m",
      "roles: { mapper: b/m }",
      "providers:",
      "  a: { api_key: '${CAA_TEST_KEY_A}' }",
      "  b: { api_key: '${CAA_TEST_KEY_B}' }",
      "  c: { api_key: '${CAA_TEST_KEY_C}' }",
    ].join("\n"));
    process.env.CAA_TEST_KEY_A = "set";
    delete process.env.CAA_TEST_KEY_B;
    delete process.env.CAA_TEST_KEY_C;
    try {
      const r = apiKeys(file);
      expect(r.map((x) => x.severity)).toEqual(["warning"]);
      expect(r[0].message).toMatch(/^CAA_TEST_KEY_B is empty: provider b/);
      expect(apiKeys(join(dir, "missing.yaml"))[0].severity).toBe("error");
    } finally {
      delete process.env.CAA_TEST_KEY_A;
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
