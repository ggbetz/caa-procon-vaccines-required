/** Corpus commands: `stats` (lines and words), `inspect` (heading outline) and `lint` (ftfy normalization). */
import { readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { UsageError, report, type Result } from "./core/diagnostics.ts";
import { listFiles, type Args, type Command } from "./core/project.ts";

/** Corpus files: the given FILEs, else all *.md under the corpus. */
const files = ({ paths, positionals }: Args) => (positionals.length ? positionals : listFiles(paths.corpus, ".md"));

function read(file: string): string {
  try {
    return readFileSync(file, "utf8");
  } catch {
    throw new UsageError(`file not found: ${file}`);
  }
}

function stats(args: Args) {
  const per: Record<string, { lines: number; words: number }> = {};
  const total = { files: 0, lines: 0, words: 0 };
  for (const file of files(args)) {
    const text = read(file);
    const c = { lines: text.split("\n").length - (text.endsWith("\n") ? 1 : 0), words: text.split(/\s+/).filter(Boolean).length };
    per[file] = c;
    total.files++;
    total.lines += c.lines;
    total.words += c.words;
  }
  return report("corpus", "stats", [], { total, files: per });
}

function inspect(args: Args) {
  const results: Result[] = [];
  for (const file of files(args)) {
    let fenced = false;
    read(file).split("\n").forEach((l, i) => {
      if (/^\s*(```|~~~)/.test(l)) fenced = !fenced;
      const h = !fenced && /^(#{1,6})\s+(.*?)\s*#*\s*$/.exec(l);
      if (h) results.push({ id: `h${h[1].length}`, file, line: i + 1, severity: "info", message: h[2] });
    });
  }
  return report("corpus", "inspect", results);
}

/** Runs `uvx ftfy` on each file: unnormalized files fail the check; `fix` rewrites them (same line count only). */
function normalize(args: Args, fix: boolean) {
  const results: Result[] = [];
  for (const file of files(args)) {
    const before = read(file);
    const run = spawnSync("uvx", ["ftfy", file], { encoding: "utf8", maxBuffer: 1 << 28 });
    if (run.error) throw new UsageError("uvx not found in PATH (needed to run ftfy)");
    const after = run.stdout;
    if (run.status !== 0) {
      results.push({ id: "corpus.ftfy", file, severity: "error", message: run.stderr.trim() || "ftfy failed" });
    } else if (after !== before) {
      const [a, b] = [before.split("\n"), after.split("\n")];
      const line = a.findIndex((l, i) => l !== b[i]) + 1 || undefined;
      if (!fix) {
        results.push({ id: "corpus.unnormalized", file, line, severity: "error", message: "ftfy would change this file (repair with corpus-fix)" });
      } else if (a.length !== b.length) {
        results.push({ id: "corpus.line-count", file, severity: "error", message: `refusing to fix: line count would change (${a.length} -> ${b.length})` });
      } else {
        writeFileSync(file, after);
        results.push({ id: "corpus.fixed", file, line, severity: "info", message: "normalized with ftfy" });
      }
    }
  }
  return report("corpus", fix ? "fix" : "lint", results);
}

export const commands: Record<string, Command> = {
  "corpus stats": { usage: "corpus stats [FILE...]", help: "count files, lines and words", run: stats },
  "corpus inspect": { usage: "corpus inspect [FILE...]", help: "outline of markdown headings", run: inspect },
  "corpus lint": { usage: "corpus lint [FILE...]", help: "check corpus encoding with ftfy", run: (args) => normalize(args, false) },
  "corpus fix": { usage: "corpus fix [FILE...]", help: "normalize corpus encoding with ftfy", writes: true, run: (args) => normalize(args, true) },
};
