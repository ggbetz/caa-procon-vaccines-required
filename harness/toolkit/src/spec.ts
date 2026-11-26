/**
 * `caa spec`: the project's CUE constraints (`lint`: syntax and formatting;
 * method/schemas/ is boilerplate, checked by the toolkit tests) and the spec's
 * front matter against method/schemas/spec.cue (`validate`).
 */
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { report, type Result } from "./core/diagnostics.ts";
import { cue, cueErrors, cueVet } from "./core/cue.ts";
import type { Args, Command } from "./core/project.ts";

const SCHEMA = "method/schemas/spec.cue";

/** `cue fmt --check` on the project constraints; `fix` formats them. */
function format({ paths }: Args, fix: boolean) {
  const files = [paths.argdownConstraints, paths.annotationConstraints].filter((f) => existsSync(f));
  const results: Result[] = [];
  for (const f of files) {
    const { status, out } = cue(["fmt", "--check", f]);
    if (status === 0) continue;
    if (!out.trim().endsWith(f.replace(/^\.\//, ""))) results.push(...cueErrors(out, f, "cue.syntax"));
    else if (fix) {
      cue(["fmt", f]);
      results.push({ id: "cue.formatted", file: f, severity: "info", message: "formatted (cue fmt)" });
    } else results.push({ id: "cue.format", file: f, severity: "warning", message: "not cue-fmt formatted (fix with spec-fix)" });
  }
  return report("spec", fix ? "fix" : "lint", results);
}

export const commands: Record<string, Command> = {
  "spec lint": { usage: "spec lint", help: "Check CUE syntax and formatting of the project constraints", run: (args) => format(args, false) },
  "spec fix": { usage: "spec fix", help: "Format the project constraints (cue fmt)", writes: true, run: (args) => format(args, true) },

  "spec validate": {
    usage: "spec validate",
    help: "Check the spec's front matter against method/schemas/spec.cue",
    run({ paths }) {
      if (!existsSync(paths.spec)) {
        return report("spec", "validate", [{ id: "spec.missing", file: paths.spec, severity: "info", message: "no spec; defaults in effect" }]);
      }
      const front = /^---\n([\s\S]*?)\n---/.exec(readFileSync(paths.spec, "utf8"))?.[1];
      if (front === undefined) {
        return report("spec", "validate", [{ id: "spec.front-matter", file: paths.spec, line: 1, severity: "error", message: "no YAML front matter" }]);
      }
      const dir = mkdtempSync(join(tmpdir(), "caa-"));
      try {
        writeFileSync(join(dir, "front.yaml"), front);
        return report("spec", "validate", cueVet([SCHEMA, join(dir, "front.yaml")], paths.spec, "spec.field"));
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    },
  },
};
