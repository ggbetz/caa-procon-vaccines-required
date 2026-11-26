import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { commands } from "../src/corpus.ts";
import { paths } from "../src/core/project.ts";

const root = "method/examples/censorship";
const run = (cmd: string, positionals: string[] = []) =>
  commands[`corpus ${cmd}`].run({ paths: paths(root), positionals, force: false }) as any;

describe("corpus", () => {
  it("stats counts lines and words", () => {
    const { stats } = run("stats");
    expect(stats.total).toEqual({ files: 1, lines: 15, words: 274 });
    expect(stats.files[`${root}/corpus/censorship.md`]).toEqual({ lines: 15, words: 274 });
  });

  it("inspect outlines headings", () => {
    const r = run("inspect");
    expect(r.results.map((x: any) => [x.line, x.message])).toEqual([[1, "Censorship by the State"], [5, "Pro"], [11, "Con"]]);
  });
});

describe("corpus lint", () => {
  const lint = (root: string, positionals: string[] = [], fix = false) =>
    commands[fix ? "corpus fix" : "corpus lint"].run({ paths: paths(root), positionals, force: false }) as any;

  it("passes on the golden corpus", () => {
    expect(lint(root).passed).toBe(true);
  });

  it("flags curly quotes and corpus fix repairs them", () => {
    const dir = mkdtempSync(join(tmpdir(), "caa-"));
    const file = join(dir, "t.md");
    writeFileSync(file, "# T\n\nIt’s â€™ odd.\n");
    const r = lint(root, [file]);
    expect(r.results.map((x: any) => [x.id, x.line])).toEqual([["corpus.unnormalized", 3]]);
    expect(lint(root, [file], true).results[0].id).toBe("corpus.fixed");
    expect(readFileSync(file, "utf8")).toBe("# T\n\nIt's ' odd.\n");
    expect(lint(root, [file]).passed).toBe(true);
    rmSync(dir, { recursive: true });
  });
});
