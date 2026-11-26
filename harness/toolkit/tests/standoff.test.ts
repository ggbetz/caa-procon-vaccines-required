import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { checkModel, itemLine, render, resolve, type Model } from "../src/core/standoff.ts";

const FIXTURE_YML = readFileSync("method/examples/censorship/annotations/censorship.yml", "utf8");
const FIXTURE_TEXT = readFileSync("method/examples/censorship/corpus/censorship.md", "utf8");

/** Resolves the fixture with its annotation file edited by `mutate`. */
const fixture = (mutate = (y: string) => y) => resolve(mutate(FIXTURE_YML), FIXTURE_TEXT, "censorship.yml");

// Text content of the root element: drop the newline after </xa:annotation>, then the tags.
const strip = (xml: string) =>
  xml.replace(/\n$/, "").replace(/<[^>]*>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

// A small document and annotation file for error cases (line numbers below refer to it).
const TEXT = "# One\n\nAlpha beta gamma. Alpha delta.\n\n# Two\n\nEpsilon & <zeta> 'q' \"dq\".\n";
const YML = `---
source: corpus/t.md
---
- kind: section
  id: S-one
  title: One
  summary: s
  regex: '^# One'
  children:
    - kind: claim
      id: C-alpha
      regex: 'Alpha beta'
- kind: section
  id: S-two
  title: Two
  summary: s
  regex: '^# Two'
`;
const small = (from: string, to: string, text = TEXT) => resolve(YML.replace(from, to), text, "t.yml");

describe("resolve", () => {
  it("resolves the fixture: sections partition the text, lines and spans are right", () => {
    const { model, errors } = fixture();
    expect(errors).toEqual([]);
    const items = model!.items;
    expect(model!.source).toBe("corpus/censorship.md");
    expect(Object.keys(items)).toHaveLength(9);
    expect(items["S-pro"]).toMatchObject({ start: 0, end: items["S-con"].start, line: 1 });
    expect(items["S-con"]).toMatchObject({ prev: "S-pro", end: FIXTURE_TEXT.length, line: 11 });
    expect(items["C-censorship"]).toMatchObject({ kind: "claim", parent: "S-pro", prev: "A-racial-hatred", line: 7, labels: ["Censorship"] });
    expect(FIXTURE_TEXT.slice(items["C-censorship"].start, items["C-censorship"].end)).toBe("it is not the case that censorship is wrong in principle");
    expect(items["A-causal-link"]).toMatchObject({ line: 15, attacks: ["A-sex-violence"] });
    expect(items["A-no-harm"].prev).toBeUndefined();
  });

  it("the named group span sets the span", () => {
    const { model, errors } = small("regex: 'Alpha beta'", "regex: 'gamma\\. (?<span>Alpha)'");
    expect(errors).toEqual([]);
    const c = model!.items["C-alpha"];
    expect([c.start, c.end]).toEqual([TEXT.indexOf("Alpha delta"), TEXT.indexOf("Alpha delta") + 5]);
  });

  it("no match: names the longest matching prefix and where", () => {
    const { errors } = small("regex: 'Alpha beta'", "regex: 'Alpha beta delta'");
    expect(errors).toHaveLength(1);
    expect(errors[0]).toMatchObject({ id: "regex.no-match", line: 11, file: "t.yml" });
    expect(errors[0].message).toContain(`C-alpha: regex matches nowhere; longest matching prefix 'Alpha beta ' at line 3 "Alpha beta gamma.`);
  });

  it("several matches: lists the candidates, marked when in the parent", () => {
    const { errors } = small("regex: 'Alpha beta'", "regex: 'Alpha'");
    expect(errors).toHaveLength(1);
    expect(errors[0]).toMatchObject({ id: "regex.ambiguous", line: 11 });
    expect(errors[0].message).toMatch(/matches 2 times: line 3 "Alpha beta.*" \(in parent\), line 3 "Alpha delta\..*" \(in parent\)/);
    expect(errors[0].message).toContain("(?<span>…)");
  });

  it("section not at a line start", () => {
    const { errors } = small("regex: '^# Two'", "regex: 'Two'");
    expect(errors).toEqual([expect.objectContaining({ id: "section.line-start", line: 14 })]);
  });

  it("text before the first section", () => {
    const { errors } = small("", "", "Intro\n" + TEXT);
    expect(errors).toEqual([expect.objectContaining({ id: "section.leading-text", line: 5 })]);
    expect(errors[0].message).toContain('line 1 "Intro');
  });

  it("first section unresolved: no leading-text error besides the regex error", () => {
    expect(small("regex: '^# One'", "regex: '^# Uno'").errors.map((e) => e.id)).toEqual(["regex.no-match"]);
    expect(small("regex: '^# One'", "regex: '^# '").errors.map((e) => e.id)).toEqual(["regex.ambiguous"]);
  });

  it("control characters in the primary text", () => {
    const { errors } = small("", "", TEXT.replace("Epsilon", "\fEpsilon"));
    expect(errors).toEqual([expect.objectContaining({ id: "text.control-char" })]);
    expect(errors[0].message).toContain("primary text line 7: control character U+000C");
  });

  it("claims have no children", () => {
    const { errors } = small("regex: 'Alpha beta'", "regex: 'Alpha beta'\n      children: []");
    expect(errors).toEqual([expect.objectContaining({ id: "item.children", line: 11, message: "C-alpha: claims contain nothing; remove children" })]);
  });

  it("a trailing --- is ignored; a non-string id is named", () => {
    expect(resolve(YML + "---\n", TEXT).errors).toEqual([]);
    const { errors } = small("id: C-alpha", "id: 123");
    expect(errors).toEqual([expect.objectContaining({ id: "item.id", line: 11, message: "123: id must be a string" })]);
  });

  it("duplicate ID: reported at the second occurrence, naming the first", () => {
    const { errors } = small("id: S-two", "id: S-one");
    expect(errors).toEqual([expect.objectContaining({ id: "ids.duplicate", line: 14, message: "S-one: duplicate ID (first at line 5)" })]);
  });

  it("invalid regex", () => {
    const { errors } = small("regex: 'Alpha beta'", "regex: 'Alpha ('");
    expect(errors).toEqual([expect.objectContaining({ id: "regex.invalid", line: 11 })]);
  });

  it("YAML syntax error with line", () => {
    const { errors } = small("regex: 'Alpha beta'", "regex: 'Alpha beta");
    expect(errors[0]).toMatchObject({ id: "yaml.syntax" });
    expect(errors[0].line).toBeGreaterThan(0);
  });

  it("itemLine finds plain and quoted IDs", () => {
    expect(itemLine(YML, "C-alpha")).toBe(11);
    expect(itemLine("- kind: claim\n  id: 'C-x'\n", "C-x")).toBe(2);
    expect(itemLine(YML, "C-nope")).toBeUndefined();
    expect(itemLine("- kind: claim\n  id: C-x  # note\n", "C-x")).toBe(2);
  });
});

describe("render", () => {
  it("round-trips the primary text and is deterministic", () => {
    const { model } = fixture();
    const xml = render(model!, FIXTURE_TEXT);
    expect(strip(xml)).toBe(FIXTURE_TEXT);
    expect(render(model!, FIXTURE_TEXT)).toBe(xml);
    expect(xml).toContain(`<xa:section id="S-pro" title="Pro" summary="Title and source note`);
    expect(xml).toContain(`<xa:claim id="C-censorship" sourceLine="7" labels='["Censorship"]'>it is not the case`);
  });

  it("escapes text and attributes", () => {
    const yml = YML.replace("regex: 'Alpha beta'", "regex: 'Alpha beta'\n      labels: [\"it's <x> & y\"]")
      .replace("summary: s\n  regex: '^# Two'", "summary: 'say \"no\" & <go>'\n  regex: '^# Two'\n  children:\n    - kind: claim\n      id: C-zeta\n      regex: '& <zeta>'");
    const { model, errors } = resolve(yml, TEXT);
    expect(errors).toEqual([]);
    const xml = render(model!, TEXT);
    expect(strip(xml)).toBe(TEXT);
    expect(xml).toContain(`labels='["it&apos;s &lt;x&gt; &amp; y"]'`);
    expect(xml).toContain(`summary="say &quot;no&quot; &amp; &lt;go&gt;"`);
    expect(xml).toContain(`<xa:claim id="C-zeta" sourceLine="7">&amp; &lt;zeta&gt;</xa:claim>`);
  });

  it("CRLF text and multi-line attributes survive an XML parser", () => {
    const text = TEXT.replace(/\n/g, "\r\n");
    const { model, errors } = resolve(YML.replace("summary: s\n  regex: '^# Two'", "summary: \"a\\n\\tb\\r\"\n  regex: '^# Two'"), text);
    expect(errors).toEqual([]);
    const dir = mkdtempSync(join(tmpdir(), "caa-"));
    try {
      const file = join(dir, "t.xml");
      writeFileSync(file, render(model!, text));
      // xmllint appends a newline
      const xpath = (q: string) => spawnSync("xmllint", ["--xpath", q, file], { encoding: "utf8" }).stdout.replace(/\n$/, "");
      expect(xpath("string(/*)")).toBe(text);
      expect(xpath('string(//*[@id="S-two"]/@summary)')).toBe("a\n\tb\r");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("renders the fixture valid against annotation.xsd", () => {
    const dir = mkdtempSync(join(tmpdir(), "caa-"));
    try {
      const file = join(dir, "censorship.xml");
      writeFileSync(file, render(fixture().model!, FIXTURE_TEXT));
      const run = spawnSync("xmllint", ["--noout", "--schema", "method/schemas/annotation.xsd", file], { encoding: "utf8" });
      expect(run.stderr).toContain("validates");
      expect(run.status).toBe(0);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("CUE checks (annotation.cue)", () => {
  /** Resolves the edited fixture (must resolve) and vets it; returns [ID-in-message, line, message] per error. */
  function vet(mutate: (y: string) => string) {
    const yml = mutate(FIXTURE_YML);
    const { model, errors } = resolve(yml, FIXTURE_TEXT, "censorship.yml");
    expect(errors).toEqual([]);
    return { yml, results: checkModel(model as Model, yml, "censorship.yml") };
  }
  /** Expects exactly the given errors, each on the line of the given item. */
  function expectErrors(mutate: (y: string) => string, expected: [string, RegExp][]) {
    const { yml, results } = vet(mutate);
    expect(results.map((r) => r.message)).toEqual(expected.map(([, re]) => expect.stringMatching(re)));
    results.forEach((r, i) => {
      expect(r).toMatchObject({ id: "cue", file: "censorship.yml", severity: "error" });
      expect(r.line).toBe(itemLine(yml, expected[i][0]));
    });
  }

  it("passes on the fixture", () => {
    expect(vet((y) => y).results).toEqual([]);
  });

  it("ID pattern", () => {
    expectErrors((y) => y.replaceAll("C-censorship", "C-Censorship"), [["C-Censorship", /^items\."C-Censorship"\._id: invalid value/]]);
  });

  it("ID prefix matches the kind", () => {
    expectErrors((y) => y.replace("kind: claim\n      id: C-censorship", "kind: argument\n      id: C-censorship"), [
      ["C-censorship", /^_checks\."C-censorship"\.prefix: argument ID must start with A-/],
    ]);
  });

  it("section title required", () => {
    expectErrors((y) => y.replace("  title: Con\n", ""), [["S-con", /^items\."S-con"\.title: incomplete value/]]);
  });

  it("section titles unique", () => {
    expectErrors((y) => y.replace("title: Con", "title: Pro"), [
      ["S-pro", /^_checks\."S-pro"\.title: section title "Pro" is used more than once/],
      ["S-con", /^_checks\."S-con"\.title: section title "Pro" is used more than once/],
    ]);
  });

  it("parent kind", () => {
    const nested = "labels: [Argument from racial hatred]\n      children:\n        - kind: argument\n          id: A-inner\n          regex: 'racial hatred\\.'";
    expectErrors((y) => y.replace("labels: [Argument from racial hatred]", nested), [
      ["A-inner", /^_checks\."A-inner"\.nesting: argument cannot be nested in argument A-racial-hatred/],
    ]);
  });

  it("relation targets exist", () => {
    expectErrors((y) => y.replace("supports: [C-censorship]", "supports: [C-nope]"), [
      ["A-racial-hatred", /^_checks\."A-racial-hatred"\.supports\.0: supports C-nope: no argument or claim with this ID/],
    ]);
  });

  it("relation targets are arguments or claims", () => {
    expectErrors((y) => y.replace("attacks: [A-sex-violence]", "attacks: [S-pro]"), [
      ["A-causal-link", /^_checks\."A-causal-link"\.attacks\.0: attacks S-pro: no argument or claim with this ID/],
    ]);
  });

  it("span within the parent's span", () => {
    expectErrors((y) => y.replace("'Certain types of literature.*?no matter what their artistic merit\\.'", "'Censorship such as legislation'"), [
      ["A-sex-violence", /^_checks\."A-sex-violence"\.span: span is not within the span of parent S-pro/],
    ]);
  });

  it("no overlap with the preceding sibling", () => {
    expectErrors((y) => y.replace("'it is not the case that censorship is wrong in principle'", "'racial hatred\\. Therefore it is not'"), [
      ["C-censorship", /^_checks\."C-censorship"\.order: span starts before the end of preceding A-racial-hatred/],
    ]);
  });

  it("labels without brackets", () => {
    expectErrors((y) => y.replace("labels: [Censorship]", 'labels: ["Censor [ship]"]'), [
      ["C-censorship", /^items\."C-censorship"\.labels\.0: invalid value "Censor \[ship\]"/],
    ]);
  });

  it("fields per kind", () => {
    expectErrors((y) => y.replace("labels: [Censorship]", "labels: [Censorship]\n      title: x"), [
      ["C-censorship", /^items\."C-censorship"\.title: field not allowed/],
    ]);
  });
});

describe("CUE checks on the small document", () => {
  const vet = (yml: string) => {
    const { model, errors } = resolve(yml, TEXT, "t.yml");
    expect(errors).toEqual([]);
    return checkModel(model!, yml, "t.yml");
  };

  it("empty span", () => {
    expect(vet(YML.replace("regex: 'Alpha beta'", "regex: '(?<=Alpha beta )'"))).toEqual([
      expect.objectContaining({ line: 11, message: expect.stringMatching(/^items\."C-alpha"\.end: invalid value/) }),
    ]);
  });

  it("a child section may start at its parent's start", () => {
    const sub = "    - kind: section\n      id: S-sub\n      title: Sub\n      summary: s\n      regex: '^# One'\n      children:\n";
    expect(vet(YML.replace("  children:\n", "  children:\n" + sub).replace(/^ {4}(- kind: claim|  id: C-alpha|  regex: 'Alpha beta')/gm, "        $1"))).toEqual([]);
  });

  it("sections out of order: the order check reports it", () => {
    const [front, one, two] = YML.split(/^(?=- kind: section)/m);
    const results = vet(front + two + one);
    expect(results.map((r) => r.message)).toContainEqual(expect.stringMatching(/^_checks\."S-one"\.order: span starts before the end of preceding S-two \(at/));
    expect(results.find((r) => r.message.includes("S-one"))!.line).toBe(itemLine(front + two + one, "S-one"));
  });

  it("order: hint when the preceding sibling is a section", () => {
    const sub = "    - kind: section\n      id: S-sub\n      title: Sub\n      summary: s\n      regex: '^# One'\n";
    expect(vet(YML.replace("  children:\n", "  children:\n" + sub))).toEqual([
      expect.objectContaining({ line: 16, message: expect.stringMatching(/^_checks\."C-alpha"\.order: span starts before the end of preceding S-sub; items after a child section belong inside it/) }),
    ]);
  });

  it("two sections at the same start: the order check reports it", () => {
    expect(vet(YML.replace("regex: '^# Two'", "regex: '^# One'")).map((r) => r.message)).toEqual([
      expect.stringMatching(/^_checks\."S-two"\.order: span starts before the end of preceding S-one/),
    ]);
  });

  it("an ID that CUE writes unquoted keeps its line", () => {
    expect(vet(YML.replace("id: C-alpha", "id: Calpha"))).toContainEqual(
      expect.objectContaining({ line: 11, message: expect.stringMatching(/^items\.Calpha\._id: invalid value/) }),
    );
  });
});
