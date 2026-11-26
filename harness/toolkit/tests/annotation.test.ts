import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { commands } from "../src/annotation.ts";
import { paths } from "../src/core/project.ts";

const FIXTURE = "method/examples/censorship";
const YML = "annotations/censorship.yml";
const XML = "annotated/censorship.xml";
const run = (cmd: string, root = FIXTURE) => commands[`annotation ${cmd}`].run({ paths: paths(root), positionals: [], force: false }) as any;
const ids = (r: any) => r.results.filter((x: any) => x.severity !== "info").map((x: any) => x.id);

/** Fresh copy of the fixture whose annotation file is edited by `mutate`. */
function broken(mutate: (yml: string) => string = (y) => y): string {
  const root = mkdtempSync(join(tmpdir(), "caa-"));
  cpSync(FIXTURE, root, { recursive: true });
  const f = join(root, YML);
  writeFileSync(f, mutate(readFileSync(f, "utf8")));
  return root;
}

describe("fixture", () => {
  it("passes lint", () => {
    expect(run("lint").passed).toBe(true);
  });

  it("passes validate and lists every span at its item's line", () => {
    const r = run("validate");
    expect(r.passed).toBe(true);
    expect(r.results).toHaveLength(9);
    expect(r.results.every((x: any) => x.id === "span.resolved")).toBe(true);
    expect(r.results.find((x: any) => x.message.startsWith("C-censorship"))).toMatchObject({
      line: 21,
      message: 'C-censorship claim line 7: "it is not the case … censorship is wrong in principle" (56 chars)',
    });
  });

  it("has expected stats", () => {
    const { stats } = run("stats");
    expect(stats).toEqual({
      corpusFiles: 1, annotatedFiles: 1, sections: 2,
      spans: { arguments: 6, claims: 1, labelled: 7 }, relations: { supports: 2, attacks: 4 },
      coverage: expect.closeTo(0.838, 3), emptySections: 0,
    });
  });
});

describe("lint", () => {
  it("missing annotation / missing primary", () => {
    const root = broken();
    rmSync(join(root, YML));
    expect(ids(run("lint", root))).toEqual(["files.missing-annotation"]);
    const root2 = broken();
    rmSync(join(root2, "corpus/censorship.md"));
    expect(ids(run("lint", root2))).toEqual(["files.missing-primary"]);
  });

  it("YAML syntax error with line", () => {
    const r = run("lint", broken((y) => y.replace("  title: Pro", "  title: [Pro")));
    expect(r.results).toMatchObject([{ id: "yaml.syntax", line: expect.any(Number) }]);
  });

  it("front matter missing or with a wrong source", () => {
    expect(ids(run("lint", broken((y) => y.replace(/^---\n.*\n---\n/, ""))))).toEqual(["yaml.front-matter"]);
    expect(ids(run("lint", broken((y) => y.replace("source: corpus/censorship.md", "source: corpus/other.md"))))).toEqual(["yaml.source"]);
  });
});

describe("validate", () => {
  it("resolve error at the item's line", () => {
    const r = run("validate", broken((y) => y.replace("'it is not the case that censorship", "'it is not the case that the censorship")));
    expect(r.passed).toBe(false);
    expect(r.results).toMatchObject([{ id: "regex.no-match", line: 21 }]);
  });

  it("CUE error at the item's line", () => {
    const r = run("validate", broken((y) => y.replace("supports: [C-censorship]", "supports: [C-nowhere]")));
    expect(r.passed).toBe(false);
    expect(r.results).toMatchObject([{ id: "cue", line: 16 }]);
  });

  it("project constraints in constraints/annotation.specs.cue", () => {
    const root = broken();
    mkdirSync(join(root, "constraints"));
    writeFileSync(join(root, "constraints/annotation.specs.cue"), "package caa\n\nitems: [string]: kind: \"section\" | \"claim\"\n");
    const r = run("validate", root);
    expect(r.passed).toBe(false);
    expect(r.results.find((x: any) => x.id === "cue")?.line).toBe(11);
  });

  it("missing, stale and orphaned renderings", () => {
    const missing = broken();
    rmSync(join(missing, XML));
    expect(ids(run("validate", missing))).toEqual(["rendering.missing"]);
    const stale = broken((y) => y.replace("labels: [Censorship]", "labels: [Censorship, Other]"));
    expect(ids(run("validate", stale))).toEqual(["rendering.stale"]);
    const orphaned = broken();
    cpSync(join(orphaned, XML), join(orphaned, "annotated/gone.xml"));
    expect(ids(run("validate", orphaned))).toEqual(["rendering.orphaned"]);
  });

  it("writes nothing", () => {
    const root = broken();
    rmSync(join(root, XML));
    run("validate", root);
    expect(existsSync(join(root, XML))).toBe(false);
  });
});

describe("render", () => {
  it("writes renderings and removes orphaned ones; validate then passes", () => {
    const root = broken((y) => y.replace("labels: [Censorship]", "labels: [Censorship, Other]"));
    cpSync(join(root, XML), join(root, "annotated/gone.xml"));
    expect(run("render", root).passed).toBe(true);
    expect(existsSync(join(root, "annotated/gone.xml"))).toBe(false);
    expect(readFileSync(join(root, XML), "utf8")).toContain(`labels='["Censorship","Other"]'`);
    expect(run("validate", root).passed).toBe(true);
  });

  it("writes nothing if a check fails", () => {
    const root = broken((y) => y.replace("supports: [C-censorship]", "supports: [C-nowhere]"));
    rmSync(join(root, XML));
    cpSync(join(FIXTURE, XML), join(root, "annotated/gone.xml"));
    expect(run("render", root).passed).toBe(false);
    expect(existsSync(join(root, XML))).toBe(false);
    expect(existsSync(join(root, "annotated/gone.xml"))).toBe(true);
  });
});

describe("stats", () => {
  it("an unresolved file is an error and not counted; an empty section is counted", () => {
    const bad = run("stats", broken((y) => y.replace("'^## Con'", "'^## Nope'")));
    expect(ids(bad)).toEqual(["annotation.unresolved"]);
    expect(bad.stats).toMatchObject({ annotatedFiles: 0, coverage: 0 });
    const empty = broken((y) => y.replace(/  regex: '\^## Con'\n  children:\n[\s\S]*$/, "  regex: '^## Con'\n"));
    expect(run("stats", empty).stats).toMatchObject({ sections: 2, emptySections: 1, spans: { arguments: 3 } });
  });
});
