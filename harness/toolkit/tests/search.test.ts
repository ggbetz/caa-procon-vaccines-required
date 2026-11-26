import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { commands, queryOf } from "../src/search.ts";
import { paths } from "../src/core/project.ts";
import { UsageError } from "../src/core/diagnostics.ts";

// Each test searches under a temporary root, so the index lands in <tmp>/.cache/qmd, not in the repository.
const roots: string[] = [];
const tempRoot = () => {
  const dir = mkdtempSync(join(tmpdir(), "caa-search-"));
  roots.push(dir);
  return dir;
};
afterAll(() => roots.forEach((d) => rmSync(d, { recursive: true, force: true })));

const run = (cmd: string, root: string, positionals: string[], options: Record<string, string> = {}) =>
  commands[`search ${cmd}`].run({ paths: paths(root), positionals, force: false, options }) as Promise<any>;

describe("search", () => {
  it("finds every matching line of a method document", async () => {
    const root = tempRoot(); // no corpus/ or work/ of its own: method/ is the shared one
    const r = await run("method", root, ["charitable interpretation"]);
    const file = "method/guidelines/framework_of_reference/Section-IV_D_ACCURACY.md";
    const hits = r.results.filter((x: any) => x.file === file);
    expect(hits.map((x: any) => x.line)).toEqual([15, 22, 45, 64]);
    expect(hits[0]).toMatchObject({ id: "search.hit", severity: "info" });
    expect(hits[0].message).toContain("charitable interpretation");
    expect(r.passed).toBe(true);
    expect(existsSync(join(root, ".cache/qmd/method.sqlite"))).toBe(true);
  });

  it("caps the matching lines listed per document", async () => {
    const root = tempRoot();
    mkdirSync(join(root, "corpus"));
    const lines = Array.from({ length: 8 }, (_, i) => `Line ${i}: the principle of charity applies.`);
    writeFileSync(join(root, "corpus", "a.md"), ["# A", "", ...lines, ""].join("\n"));
    const r = await run("corpus", root, ["principle of charity"]);
    const hits = r.results.filter((x: any) => x.id === "search.hit");
    expect(hits.map((x: any) => x.line)).toEqual([3, 4, 5, 6, 7]);
    expect(r.results.at(-1)).toMatchObject({ id: "search.more", message: "+3 more matching lines" });
    expect(r.text).toBe("1 document, ranked");
  });

  it("searches the corpus of a fixture root", async () => {
    const root = tempRoot();
    mkdirSync(join(root, "corpus"));
    writeFileSync(join(root, "corpus", "a.md"), "# A\n\nNothing here.\nThe zebra argument.\n");
    const r = await run("corpus", root, ["zebra"]);
    expect(r.results.map((x: any) => [x.file, x.line])).toEqual([[join(root, "corpus", "a.md"), 4]]);
    const none = await run("corpus", root, ["okapi"]);
    expect(none.results).toEqual([]);
    expect(none.passed).toBe(true);
    expect(none.text).toContain("no matches");
  });

  it("refreshes the index before each query", async () => {
    const root = tempRoot();
    mkdirSync(join(root, "work"), { recursive: true });
    writeFileSync(join(root, "work", "old.md"), "# Old\n\nnothing\n");
    expect((await run("work", root, ["quokka"])).results).toEqual([]);
    writeFileSync(join(root, "work", "new.md"), "# New\n\nA quokka appears.\n");
    const r = await run("work", root, ["quokka"]);
    expect(r.results.map((x: any) => [x.file, x.line])).toEqual([[join(root, "work", "new.md"), 3]]);
  });

  it("matches lines as qmd does: stemmed and punctuated queries", async () => {
    const root = tempRoot();
    mkdirSync(join(root, "corpus"));
    writeFileSync(join(root, "corpus", "a.md"), "# A\n\nThe principle of charity.\nNothing.\nCharity, again.\n");
    for (const q of ["charities", "charity,"]) {
      const r = await run("corpus", root, [q]);
      expect(r.results.map((x: any) => x.line)).toEqual([3, 5]);
    }
  });

  it("reports a matching document without a matching line as one row without line", async () => {
    const root = tempRoot();
    mkdirSync(join(root, "corpus"));
    writeFileSync(join(root, "corpus", "a.md"), "# A\n\nThe walrus.\n\nA narwhal.\n");
    const r = await run("corpus", root, ["walrus", "narwhal"]);
    expect(r.results).toEqual([
      { id: "search.doc", file: join(root, "corpus", "a.md"), severity: "info", message: "document matches; no single line contains all terms" },
    ]);
  });

  it("indexes YAML annotations in work, not tmp/ or the root's corpus", async () => {
    const root = tempRoot();
    for (const d of ["corpus", "annotations", "tmp"]) mkdirSync(join(root, d));
    writeFileSync(join(root, "corpus", "a.md"), "The capybara text.\n");
    writeFileSync(join(root, "annotations", "a.yml"), "spans:\n  - id: c1\n    note: capybara claim\n");
    writeFileSync(join(root, "tmp", "x.md"), "capybara scratch\n");
    const r = await run("work", root, ["capybara"]);
    expect(r.results.map((x: any) => [x.file, x.line])).toEqual([[join(root, "annotations", "a.yml"), 3]]);
  });

  it("supports negation and treats an argument with spaces as a phrase", async () => {
    expect(queryOf(["principle of charity"])).toBe('"principle of charity"');
    expect(queryOf(["charity", "-principle", '"a b"'])).toBe('charity -principle "a b"');
    const r = await run("method", tempRoot(), ["charitable", "-principle"]);
    expect(r.results.some((x: any) => x.file.endsWith("Section-IV_D_ACCURACY.md"))).toBe(false);
    expect(r.results.length).toBeGreaterThan(0);
  });

  it("normalizes the default root: work/ uses the repository cache and collections", async () => {
    const had = existsSync(".cache/qmd");
    const r = await run("work", "work/", ["spec"]);
    expect(r.results[0].file).toBe("work/spec.md");
    expect(existsSync(".cache/qmd/work.sqlite")).toBe(true);
    if (!had) rmSync(".cache/qmd", { recursive: true, force: true });
  });

  it("rejects modes other than keyword", async () => {
    await expect(run("method", tempRoot(), ["charity"], { mode: "vector" })).rejects.toThrow(UsageError);
  });

  it("index rebuilds from scratch", async () => {
    const root = tempRoot();
    mkdirSync(join(root, "corpus"));
    writeFileSync(join(root, "corpus", "a.md"), "# A\n");
    const r = await run("index", root, []);
    expect(r.passed).toBe(true);
    expect(r.stats.corpus.indexed).toBe(1);
    expect(r.stats.method.indexed).toBeGreaterThan(1); // the shared method/
  });
});
