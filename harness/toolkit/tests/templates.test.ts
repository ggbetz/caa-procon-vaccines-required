import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { UsageError } from "../src/core/diagnostics.ts";
import { paths } from "../src/core/project.ts";
import { commands as templates } from "../src/templates.ts";
import { commands as synopsis } from "../src/synopsis.ts";

const tmp = () => mkdtempSync(join(tmpdir(), "caa-"));
const run = (cmds: any, cmd: string, root: string, positionals: string[] = [], force = false) =>
  cmds[cmd].run({ paths: paths(root), positionals, force }) as any;

describe("templates", () => {
  it("rfc new numbers consecutively and fills placeholders", () => {
    const root = tmp();
    const a = run(templates, "rfc new", root, ["Scope", "change"]);
    expect(a.results[0].file).toBe(join(root, "rfcs/0001-scope-change.md"));
    expect(readFileSync(a.results[0].file, "utf8")).toContain('title: "RFC 0001: Scope change"');
    expect(run(templates, "rfc new", root, ["Next"]).results[0].file).toBe(join(root, "rfcs/0002-next.md"));
    expect(() => run(templates, "rfc new", root)).toThrow(UsageError);
  });

  it("plan init refuses to overwrite without --force", () => {
    const root = tmp();
    expect(run(templates, "plan init", root).passed).toBe(true);
    expect(existsSync(join(root, "plan.md"))).toBe(true);
    expect(run(templates, "plan init", root).results[0].id).toBe("init.exists");
    expect(run(templates, "plan init", root, [], true).passed).toBe(true);
    expect(run(templates, "lessons init", root).passed).toBe(true);
    expect(existsSync(join(root, "LESSONS_LEARNED.md"))).toBe(true);
  });
});

describe("synopsis lint", () => {
  it("passes when missing, warns on missing sections, errors when empty", () => {
    const root = tmp();
    expect(run(synopsis, "synopsis lint", root).results[0].id).toBe("synopsis.missing");
    writeFileSync(join(root, "synopsis.md"), "# S\n\n## Central thesis / key issue\n");
    const r = run(synopsis, "synopsis lint", root);
    expect(r.results.map((x: any) => x.id)).toEqual(["synopsis.section"]);
    expect(r.passed).toBe(true);
    writeFileSync(join(root, "synopsis.md"), " \n");
    expect(run(synopsis, "synopsis lint", root).passed).toBe(false);
  });
});
