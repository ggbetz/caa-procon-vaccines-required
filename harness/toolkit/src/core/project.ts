/**
 * Project layout and shared loaders. A project root (default `work`, or e.g.
 * `method/examples/censorship`) contains `annotations/`, `annotated/` and
 * `reconstructions/main.argdown`; its corpus is `<root>/corpus` if present,
 * else the top-level `corpus/`.
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { argdown } from "@argdown/node";
import yaml from "js-yaml";
import { UsageError, type Report, type Result } from "./diagnostics.ts";
import { resolve, type Model } from "./standoff.ts";

export interface Paths {
  root: string;
  corpus: string;
  annotations: string; // annotation files (<stem>.yml)
  annotated: string; // their renderings (<stem>.xml)
  entrypoint: string;
  spec: string;
  argdownConstraints: string; // project CUE constraints on the Argdown model (optional)
  annotationConstraints: string; // project CUE constraints on annotations (optional)
  synopsis: string;
}

export function paths(root = "work"): Paths {
  return {
    root,
    corpus: existsSync(join(root, "corpus")) ? join(root, "corpus") : "corpus",
    annotations: join(root, "annotations"),
    annotated: join(root, "annotated"),
    entrypoint: join(root, "reconstructions", "main.argdown"),
    spec: join(root, "spec.md"),
    argdownConstraints: join(root, "constraints", "argdown.specs.cue"),
    annotationConstraints: join(root, "constraints", "annotation.specs.cue"),
    synopsis: join(root, "synopsis.md"),
  };
}

/** Machine-readable spec fields (front matter of `<root>/spec.md`, typed in method/schemas/spec.cue). */
export interface Spec {
  formalize: "selected" | "all"; // which reconstructed arguments must carry formulas
  screening: { enabled: boolean; screens: string[]; threshold: number; tolerance: number }; // RFC 0012
}

export function loadSpec(p: Paths): Spec {
  const text = existsSync(p.spec) ? readFileSync(p.spec, "utf8") : "";
  const front = (yaml.load(/^---\n([\s\S]*?)\n---/.exec(text)?.[1] ?? "") ?? {}) as any;
  const s = front.screening ?? {};
  return {
    formalize: front.formalize ?? "selected",
    screening: {
      enabled: s.enabled ?? false,
      screens: s.screens ?? ["formalization", "relation", "edge"],
      threshold: s.threshold ?? 0.9,
      tolerance: s.tolerance ?? 0.15,
    },
  };
}

/** Files under `dir` with extension `ext`, recursively, sorted; [] if dir is missing. */
export function listFiles(dir: string, ext: string): string[] {
  if (!existsSync(dir)) return [];
  return (readdirSync(dir, { recursive: true }) as string[])
    .filter((f) => f.endsWith(ext))
    .map((f) => join(dir, f))
    .sort();
}

/** Path of `file` relative to `dir`, without extension: corpus/a/b.md -> a/b */
export function stem(file: string, dir: string): string {
  return relative(dir, file).replace(/\.[^./]+$/, "");
}

// --- Annotations -----------------------------------------------------------

export interface Annotation {
  file: string; // annotation file, <annotations>/<stem>.yml
  yaml: string; // its text
  text: string; // primary text, <corpus>/<stem>.md ("" if missing)
  model?: Model; // resolved model (RFC 0007, §7 step 1); absent if `errors`
  errors: Result[];
}

/** Reads an annotation file and its primary text and resolves the one against the other. */
export function loadAnnotation(file: string, p: Paths): Annotation {
  const source = readFileSync(file, "utf8");
  const primary = join(p.corpus, stem(file, p.annotations) + ".md");
  if (!existsSync(primary)) {
    return { file, yaml: source, text: "", errors: [{ id: "files.missing-primary", file, severity: "error", message: `no corpus file ${primary}` }] };
  }
  const text = readFileSync(primary, "utf8");
  return { file, yaml: source, text, ...resolve(source, text, file) };
}

// --- Argdown ----------------------------------------------------------------

/**
 * Parses an Argdown file (following @include) into the Argdown model
 * (`arguments`, `statements`, `relations`). Extra `processes` steps run after
 * `build-model`. Throws UsageError if the file is missing; Argdown syntax
 * errors are returned in `exceptions`.
 */
export async function loadArgdown(file: string, steps: string[] = [], extra: object = {}): Promise<any> {
  if (!existsSync(file)) throw new UsageError(`file not found: ${file}`);
  return argdown.runAsync({
    inputPath: file,
    process: ["load-file", "parse-input", "build-model", ...steps],
    logLevel: "error",
    ...extra,
  } as any);
}

/**
 * Parser errors of one Argdown file, from its own text only: @include is not
 * followed, since errors in included text would get lines of the merged input.
 */
export async function parseErrors(file: string): Promise<Result[]> {
  const text = readFileSync(file, "utf8");
  const r: any = await argdown.runAsync({ input: text, process: ["parse-input"], logLevel: "error" } as any);
  return [
    ...[...(r.lexerErrors ?? []), ...(r.parserErrors ?? [])].map((e: any) => ({
      id: "argdown.syntax", file, line: e.line ?? e.token?.startLine, severity: "error" as const, message: e.message,
    })),
    ...mixedMetadata(text).map((line) => ({
      id: "argdown.metadata-mixed", file, line, severity: "error" as const,
      message: "metadata block opens one-line style (`{key: …`) but does not close on the same line; "
        + "the parser silently drops the element it belongs to. Close it on this line, "
        + "or put `{` alone at the end of the line and write the keys on the following lines",
    })),
  ];
}

/**
 * Lines (1-based) where a metadata block opens one-line style — `{` followed by
 * content on the same line — but is still open at the end of the line. Argdown
 * accepts only fully one-line `{…}` or block form (`{` ending its line); a mix
 * silently drops the element it belongs to, with no parser error. Skips
 * comments, quoted strings inside braces, and lines inside an open block.
 */
export function mixedMetadata(text: string): number[] {
  const hits: number[] = [];
  let depth = 0; // brace depth carried across lines (block-form metadata)
  let inComment = false; // inside /* … */
  text.split("\n").forEach((line, i) => {
    const startDepth = depth;
    let opensInline = false; // a `{` on this line followed by content on this line
    let quote = "";
    for (let j = 0; j < line.length; j++) {
      const c = line[j];
      if (inComment) { if (c === "*" && line[j + 1] === "/") { inComment = false; j++; } continue; }
      if (quote) { if (c === "\\") j++; else if (c === quote) quote = ""; continue; }
      if (depth > 0 && (c === '"' || c === "'")) { quote = c; continue; }
      if (c === "/" && line[j + 1] === "/") break;
      if (c === "/" && line[j + 1] === "*") { inComment = true; j++; continue; }
      if (c === "{") { depth++; if (startDepth === 0 && line.slice(j + 1).trim() !== "") opensInline = true; }
      else if (c === "}" && depth > 0) depth--;
    }
    if (startDepth === 0 && opensInline && depth > 0) hits.push(i + 1);
  });
  return hits;
}

// --- Commands ----------------------------------------------------------------

export interface Args {
  paths: Paths;
  positionals: string[]; // after "<artifact> <function>"
  force: boolean;
  options?: Record<string, string | undefined>; // the command's own options (Command.options), as given
}

export interface Command {
  usage: string; // e.g. "map export [SECTION...]"
  help: string;
  writes?: boolean; // creates files under the root: refused with an explicit --root other than work
  options?: string[]; // names of its own string options, e.g. ["limit"] for `--limit N`
  run(args: Args): Report | Promise<Report>;
}
