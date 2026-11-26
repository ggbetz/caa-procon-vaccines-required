/**
 * `reconstruction` and `formalization` commands: wrap the Argdown logic plugins
 * (tree, syntax, validity, relevance) behind the uniform Report.
 */
import { existsSync } from "node:fs";
import { basename, dirname, normalize, relative } from "node:path";
import { argdown } from "@argdown/node";
import { FilterByArgumentLabelPlugin } from "../argdown-plugins/filter-by-argument-plugin.ts";
import { RelationCheckerPlugin } from "../argdown-plugins/relation-checker-plugin.ts";
import { RelevanceCheckerPlugin } from "../argdown-plugins/relevance-checker-plugin.ts";
import { SyntaxValidatorPlugin } from "../argdown-plugins/syntax-validator-plugin.ts";
import { TreeValidatorPlugin } from "../argdown-plugins/tree-validator-plugin.ts";
import { ValidityCheckerPlugin } from "../argdown-plugins/validity-checker-plugin.ts";
import { Z3Service } from "./lib/z3-service.ts";
import type { ValidationResult } from "./lib/validation-types.ts";
import { globalTest, OPERATORS, RELATIONS } from "./relations.ts";
import { report, UsageError, type Result } from "./core/diagnostics.ts";
import { listFiles, loadArgdown, loadSpec, parseErrors, type Args, type Command } from "./core/project.ts";

// Plugins only run when their step is in a request's `process`.
export const z3 = new Z3Service({ path: "z3", minVersion: "4.12.0", timeout: 30000 });
argdown.addPlugin(new FilterByArgumentLabelPlugin(), "filter-by-argument");
argdown.addPlugin(new TreeValidatorPlugin(), "validate-tree");
argdown.addPlugin(new SyntaxValidatorPlugin(z3), "validate-syntax");
argdown.addPlugin(new ValidityCheckerPlugin(z3), "check-validity");
argdown.addPlugin(new RelevanceCheckerPlugin(z3), "check-relevance");
argdown.addPlugin(new RelationCheckerPlugin(z3), "check-relations");

/** Spec `formalize: selected`: drops arguments without any formula, recording them in `unformalized`. */
argdown.addPlugin({
  name: "SkipUnformalizedPlugin",
  run(_request: any, response: any) {
    response.unformalized = [];
    for (const [title, a] of Object.entries<any>(response.arguments ?? {})) {
      if (a.pcs?.length && !a.pcs.some((s: any) => s.data?.formula)) {
        response.unformalized.push(title);
        delete response.arguments[title];
      }
    }
  },
} as any, "skip-unformalized");

const TREE = ["validate-tree"];
const SYNTAX = ["validate-syntax"];
export const ALL = ["validate-tree", "validate-syntax", "check-validity", "check-relevance", "check-relations"];

// Where each plugin leaves its ValidationResult[] on the response.
const OUTPUTS = ["treeValidation", "syntaxValidation", "validityValidation", "relevanceValidation", "relationValidation"];

let z3Ready: Promise<void> | undefined;

/** Initializes Z3 on first use; missing or too old z3 is an environment error (exit 2). */
export function ensureZ3(): Promise<void> {
  z3Ready ??= z3.initialize().catch((e) => {
    throw new UsageError(`z3 (>= 4.12) is required for this command: ${e.message}`);
  });
  return z3Ready;
}

export interface RawCheck {
  exceptions: any[]; // Argdown syntax errors; when present, nothing else ran
  arguments: string[]; // titles of the reconstructed arguments that were checked
  unformalized: string[]; // arguments dropped by `skip-unformalized`
  results: ValidationResult[]; // plugin output, unfiltered, in OUTPUTS order
}

/** Runs the given plugin steps on one Argdown file (optionally only on argument `argument`); raw plugin output. */
export async function checkFileRaw(file: string, steps: string[], argument?: string): Promise<RawCheck> {
  if (steps.some((s) => s !== "validate-tree")) await ensureZ3();
  const response = await loadArgdown(file, ["filter-by-argument", ...steps], { argument });
  const exceptions: any[] = response.exceptions ?? [];
  const args = Object.entries<any>(response.arguments ?? {}).filter(([, a]) => (a.pcs?.length ?? 0) > 0).map(([t]) => t);
  return {
    exceptions,
    arguments: exceptions.length ? [] : args,
    unformalized: response.unformalized ?? [],
    results: exceptions.length ? [] : OUTPUTS.flatMap((key) => (response[key] ?? []) as ValidationResult[]),
  };
}

/**
 * Runs the given plugin steps on one Argdown file (optionally only on argument
 * `argument`) and maps the plugins' ValidationResults to diagnostics.
 */
export async function checkFile(file: string, steps: string[], argument?: string): Promise<Result[]> {
  const raw = await checkFileRaw(file, steps, argument);
  if (raw.exceptions.length > 0) {
    return raw.exceptions.map((e) => ({ id: "argdown.syntax", file, line: e.startLine, severity: "error", message: e.message }));
  }
  const skipped: Result[] = raw.unformalized.map((arg: string) => ({
    id: "formalization.skipped", file, severity: "info", message: `<${arg}>: not formalized, skipped (spec: formalize: selected)`,
  }));
  return raw.results
    .filter((r) => r.status !== "pass")
    .map((r): Result => {
      const { argument: arg, line, statementNumber } = r.location as any;
      const prefix = `<${arg}>${statementNumber ? ` (${statementNumber})` : ""}`;
      return { id: r.checkType, file, line, severity: r.status as Result["severity"], message: `${prefix}: ${r.message}` };
    })
    .concat(skipped);
}

/** Standalone argument files under `<root>/reconstructions/` (everything but main.argdown). */
export function reconstructionFiles(args: Args): string[] {
  const dir = args.paths.entrypoint.replace(/main\.argdown$/, "");
  return listFiles(dir, ".argdown").filter((f) => f !== args.paths.entrypoint);
}

/** Arguments in `file`: every label, and whether the file reconstructs it (has its premises and conclusion). */
async function argumentsIn(file: string): Promise<{ title: string; reconstructed: boolean }[]> {
  return Object.entries<any>((await loadArgdown(file)).arguments ?? {}).map(([title, a]) => ({ title, reconstructed: (a.pcs?.length ?? 0) > 0 }));
}

/** Files of `files` that `input` names: the file name with or without `.argdown`, or its path (from the root or reconstructions/). */
function filesNamed(args: Args, files: string[], input: string): string[] {
  const dir = dirname(args.paths.entrypoint);
  const want = normalize(input);
  return files.filter((f) => [normalize(f), relative(dir, f), basename(f), basename(f, ".argdown")].includes(want));
}

const words = (s: string) => new Set(s.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean));

/** The titles closest to `input` by shared words, for an error message. */
function closest(input: string, titles: string[], n = 3): string[] {
  const w = words(input);
  return titles
    .map((t) => ({ t, score: [...words(t)].filter((x) => w.has(x)).length }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.t.length - b.t.length)
    .slice(0, n)
    .map((x) => x.t);
}

export interface Selection {
  files: string[];
  /** The argument title when ARG names one; undefined when it names a file, or is absent (all files). */
  argument?: string;
}

/**
 * Resolves ARG: an argument title selects the files that define it (and only that argument);
 * otherwise a file name selects that file with all its arguments. Titles take precedence.
 */
export async function select(args: Args, input?: string): Promise<Selection> {
  const files = reconstructionFiles(args);
  if (files.length === 0) throw new UsageError(`no reconstruction files in ${args.paths.root}/reconstructions`);
  if (!input) return { files };
  const all = new Map<string, { title: string; reconstructed: boolean }[]>();
  for (const f of files) all.set(f, await argumentsIn(f));
  const hits = files.filter((f) => all.get(f)!.some((a) => a.title === input));
  if (hits.length) return { files: hits, argument: input };
  const named = filesNamed(args, files, input);
  if (named.length > 1) throw new UsageError(`${input} names several files: ${named.join(", ")}; give the path`);
  if (named.length === 1) return { files: named };
  const titles = [...new Set([...all.values()].flat().filter((a) => a.reconstructed).map((a) => a.title))];
  const near = closest(input, titles);
  throw new UsageError(`argument not found: ${input} (ARG is an argument title or a file name${near.length ? `; closest titles: ${near.map((t) => `"${t}"`).join(", ")}` : ""})`);
}

/** ARG from the positionals: a multi-word title may come unquoted, as several words. */
const argOf = (args: Args): string | undefined => (args.positionals.length ? args.positionals.join(" ") : undefined);

/** The single argument `sel` names: its title, or the one argument its file reconstructs. */
async function single(sel: Selection, input: string): Promise<{ file: string; argument: string }> {
  if (sel.argument) return { file: sel.files[0], argument: sel.argument };
  const file = sel.files[0];
  const titles = (await argumentsIn(file)).filter((a) => a.reconstructed).map((a) => a.title);
  if (titles.length === 1) return { file, argument: titles[0] };
  throw new UsageError(titles.length
    ? `${input} reconstructs ${titles.length} arguments: ${titles.map((t) => `"${t}"`).join(", ")}; give the title`
    : `${input} reconstructs no argument`);
}

function checkCommand(usage: string, help: string, check: string, artifact: string, steps: string[], global?: (files: string[]) => Promise<Result[]>): Command {
  return {
    usage,
    help,
    async run(args) {
      const input = argOf(args);
      const { files, argument } = await select(args, input);
      const skip = artifact === "formalization" && loadSpec(args.paths).formalize === "selected";
      const results: Result[] = [];
      for (const f of files) results.push(...(await checkFile(f, skip ? ["skip-unformalized", ...steps] : steps, argument)));
      if (global && !input) results.push(...(await global(files)));
      return report(artifact, check, results, { files: files.length });
    },
  };
}

const inspect: Command = {
  usage: "reconstruction inspect ARG",
  help: "Show an argument's premise-conclusion structure",
  async run(args) {
    const input = argOf(args);
    if (!input) throw new UsageError("reconstruction inspect needs an argument title or file name");
    const { file, argument } = await single(await select(args, input), input);
    const model = await loadArgdown(file);
    const arg = model.arguments[argument];
    const results: Result[] = [
      { id: "inspect.argument", file, line: arg.pcs[0]?.startLine, severity: "info", message: `<${arg.title}>` },
    ];
    arg.pcs.forEach((s: any, i: number) => {
      const text = model.statements[s.title]?.members?.[0]?.text?.trim() || `[${s.title}]`; // bare references have no text
      results.push({ id: "inspect.statement", file, line: s.startLine, severity: "info", message: `(${i + 1}) ${s.role}: ${text}` });
      if (s.inference) {
        const from = s.inference.data?.from;
        results.push({ id: "inspect.inference", file, line: s.startLine, severity: "info",
          message: `(${i + 1}) inferred from [${Array.isArray(from) ? from.join(", ") : "?"}]` });
      }
    });
    // Logical relations declared in the file: what grounds this argument's map edges.
    for (const r of model.relations ?? []) {
      if (!RELATIONS[r.relationType] || r.from?.type !== "equivalence-class" || r.to?.type !== "equivalence-class") continue;
      results.push({ id: "inspect.relation", file, line: r.occurrences?.[0]?.startLine, severity: "info",
        message: `relation: [${r.from.title}] ${OPERATORS[r.relationType]} [${r.to.title}]` });
    }
    return report("reconstruction", "inspect", results);
  },
};

/**
 * Argdown syntax of each argument file (files in subdirectories of reconstructions/;
 * `map lint` covers the rest), of the given files (e.g. a snippet in tmp/), or of the
 * files ARG selects (argument title or file name, as for `reconstruction validate`).
 */
const lint: Command = {
  usage: "reconstruction lint [FILE...|ARG]",
  help: "Check Argdown syntax of each argument file, of the given files, or of the files of ARG",
  async run(args) {
    const dir = dirname(args.paths.entrypoint);
    const given = args.positionals;
    const files = !given.length ? listFiles(dir, ".argdown").filter((f) => dirname(f) !== dir)
      : given.every((f) => existsSync(f)) ? given
      : (await select(args, argOf(args))).files;
    const results: Result[] = [];
    for (const f of files) results.push(...(await parseErrors(f)));
    return report("reconstruction", "lint", results, { files: files.length });
  },
};

export const commands: Record<string, Command> = {
  "reconstruction lint": lint,
  "reconstruction validate": checkCommand("reconstruction validate [ARG]", "Check inference trees; without ARG also coherence of declared relations and inferences (Z3)", "validate", "reconstruction", TREE,
    async (files) => { await ensureZ3(); return globalTest(files, z3); }),
  "formalization lint": checkCommand("formalization lint [ARG]", "Check SMTLIB syntax and declarations", "lint", "formalization", SYNTAX),
  "formalization validate": checkCommand("formalization validate [ARG]", "Check validity, relevance and declared relations between formalized statements (Z3)", "validate", "formalization", ALL),
  "reconstruction inspect": inspect,
};
