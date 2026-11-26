import { existsSync, mkdirSync, mkdtempSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { UsageError } from "../src/core/diagnostics.ts";
import { paths } from "../src/core/project.ts";
import { commands } from "../src/file.ts";

const run = (root: string, positionals: string[]) =>
  commands["file delete"].run({ paths: paths(root), positionals, force: false }) as any;

describe("file delete", () => {
  it("deletes exactly one file in normal form inside the root", () => {
    const root = mkdtempSync(join(tmpdir(), "caa-"));
    mkdirSync(join(root, "a"));
    writeFileSync(join(root, "a/x.xml"), "x");
    writeFileSync(join(root, "spec.md"), "s");
    for (const bad of [[], [`${root}/a/x.xml`, `${root}/spec.md`], [`${root}/a/../spec.md`], [`${root}/a/./x.xml`],
      [`${root}//a/x.xml`], [`${root}/a/`], ["/etc/hosts"], ["corpus/x.md"]]) {
      expect(() => run(root, bad)).toThrow(UsageError);
    }
    expect(run(root, [`${root}/a`]).results[0].id).toBe("file.directory");
    expect(run(root, [`${root}/a/y.xml`]).results[0].id).toBe("file.missing");
    expect(run(root, [`${root}/a/x.xml`]).passed).toBe(true);
    expect(existsSync(join(root, "a/x.xml"))).toBe(false);
    expect(existsSync(join(root, "spec.md"))).toBe(true);
  });
});

const search = (cmd: "grep" | "glob", positionals: string[], options: Record<string, string> = {}) =>
  commands[`file ${cmd}`].run({ paths: paths(), positionals, force: false, options }) as any;

describe("file grep and file glob", () => {
  const cwd = process.cwd();
  const setup = () => {
    const dir = mkdtempSync(join(tmpdir(), "caa-"));
    process.chdir(dir);
    mkdirSync("work/sub", { recursive: true });
    mkdirSync("work/.hidden");
    writeFileSync("work/a.md", "Premise one\nconclusion two\n");
    writeFileSync("work/sub/b.argdown", "<A>: premise\n");
    writeFileSync("work/.hidden/c.md", "premise\n");
    writeFileSync(".env", "KEY=premise\n");
    symlinkSync(join(dir, ".env"), "work/env.md");
    symlinkSync(join(dir, "work/sub"), "link");
  };

  it("checks PATH strictly", () => {
    setup();
    try {
      for (const bad of [[".", "x"], ["/etc", "x"], ["work/../.env", "x"], ["work/./a.md", "x"], ["work//a.md", "x"], ["work/.hidden", "x"],
        [".env", "x"], ["link", "x"], ["link/b.argdown", "x"], ["missing/", "x"], ["work/"], ["work/", "x", "corpus/"]]) {
        expect(() => search("grep", bad)).toThrow(UsageError);
        expect(() => search("glob", bad)).toThrow(UsageError);
      }
    } finally {
      process.chdir(cwd);
    }
  });

  it("greps below PATH, skipping hidden entries and symlinks", () => {
    setup();
    try {
      expect(search("grep", ["work/", "premise"]).text).toBe("work/sub/b.argdown:1: <A>: premise");
      expect(search("grep", ["work", "/premise|conclusion/i"]).text.split("\n")).toEqual(["work/a.md:1: Premise one", "work/a.md:2: conclusion two", "work/sub/b.argdown:1: <A>: premise"]);
      expect(search("grep", ["work/a.md", "two"]).text).toBe("work/a.md:2: conclusion two");
      expect(search("grep", ["work/", "nothing"]).text).toBe("no match in work");
      expect(search("grep", ["work/", "/premise/i"], { limit: "1" }).text).toMatch(/^work\/a.md:1: Premise one\n\(1 more matches/);
      expect(() => search("grep", ["work/", "("])).toThrow(UsageError);
    } finally {
      process.chdir(cwd);
    }
  });

  it("globs below PATH", () => {
    setup();
    try {
      expect(search("glob", ["work/", "*.md"]).text).toBe("work/a.md");
      expect(search("glob", ["work/", "**/*.{md,argdown}"]).text.split("\n")).toEqual(["work/a.md", "work/sub/b.argdown"]);
      expect(search("glob", ["work/", "sub/*"]).text).toBe("work/sub/b.argdown");
      expect(search("glob", ["work/", "*.xml"]).text).toMatch(/^no file matches/);
    } finally {
      process.chdir(cwd);
    }
  });
});
