/**
 * Annotation commands (RFC 0007, §9): file correspondence and front matter
 * (`lint`), resolution and CUE checks with a listing of the resolved spans and
 * rendering checks (`validate`), writing the renderings (`render`) and `stats`.
 */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import yaml from "js-yaml";
import { report, type Result } from "./core/diagnostics.ts";
import { listFiles, loadAnnotation, stem, type Annotation, type Args, type Command, type Paths } from "./core/project.ts";
import { checkModel, excerpt, itemLine, render as renderXml, type Model } from "./core/standoff.ts";

const annotationFiles = (p: Paths) => listFiles(p.annotations, ".yml");
const renderingOf = (file: string, p: Paths) => join(p.annotated, stem(file, p.annotations) + ".xml");

/** Renderings in annotated/ without an annotation file. */
const orphans = (p: Paths) => {
  const known = new Set(annotationFiles(p).map((f) => renderingOf(f, p)));
  return listFiles(p.annotated, ".xml").filter((f) => !known.has(f));
};

// --- lint ---------------------------------------------------------------------

function lint({ paths }: Args) {
  const results: Result[] = [];
  const error = (id: string, file: string, message: string, line?: number) => results.push({ id, file, line, severity: "error", message });
  const known = new Set(annotationFiles(paths).map((f) => stem(f, paths.annotations)));
  for (const md of listFiles(paths.corpus, ".md")) {
    if (!known.has(stem(md, paths.corpus))) error("files.missing-annotation", md, "no annotation file for this corpus file");
  }
  for (const file of annotationFiles(paths)) {
    const name = stem(file, paths.annotations);
    const source = `corpus/${name}.md`;
    const primary = join(paths.corpus, name + ".md");
    if (!existsSync(primary)) error("files.missing-primary", file, `no corpus file ${primary}`);
    let front: unknown;
    try {
      front = yaml.loadAll(readFileSync(file, "utf8"))[0];
    } catch (e) {
      const err = e as yaml.YAMLException;
      error("yaml.syntax", file, err.reason ?? err.message, err.mark ? err.mark.line + 1 : undefined);
      continue;
    }
    if (typeof front !== "object" || front === null || Array.isArray(front)) {
      error("yaml.front-matter", file, `no front matter: start the file with ---, source: ${source}, ---`, 1);
    } else if ((front as { source?: unknown }).source !== source) {
      error("yaml.source", file, `front matter source is ${JSON.stringify((front as { source?: unknown }).source)}, expected ${source}`, 1);
    }
  }
  return report("annotation", "lint", results);
}

// --- validate / render --------------------------------------------------------


/** Resolves and CUE-checks every annotation file; `ok` holds the files that pass. */
function check({ paths }: Args): { results: Result[]; ok: (Annotation & { model: Model })[] } {
  const extra = existsSync(paths.annotationConstraints) ? [paths.annotationConstraints] : [];
  const results: Result[] = [];
  const ok: (Annotation & { model: Model })[] = [];
  for (const file of annotationFiles(paths)) {
    const a = loadAnnotation(file, paths);
    const errors = a.model ? checkModel(a.model, a.yaml, file, extra) : a.errors;
    results.push(...errors);
    if (a.model && !errors.length) ok.push({ ...a, model: a.model });
  }
  return { results, ok };
}

function validate(args: Args) {
  const { paths } = args;
  const { results, ok } = check(args);
  const error = (id: string, file: string, message: string) => results.push({ id, file, severity: "error", message });
  for (const a of ok) {
    for (const [id, it] of Object.entries(a.model.items)) {
      results.push({ id: "span.resolved", file: a.file, line: itemLine(a.yaml, id), severity: "info",
        message: `${id} ${it.kind} line ${it.line}: "${excerpt(a.text.slice(it.start, it.end))}" (${it.end - it.start} chars)` });
    }
    const xml = renderingOf(a.file, paths);
    if (!existsSync(xml)) error("rendering.missing", xml, "no rendering; write it with annotation-render");
    else if (readFileSync(xml, "utf8") !== renderXml(a.model, a.text)) error("rendering.stale", xml, `differs from a fresh rendering of ${a.file}; rewrite it with annotation-render`);
  }
  for (const xml of orphans(paths)) error("rendering.orphaned", xml, "no annotation file for this rendering; remove it with annotation-render");
  return report("annotation", "validate", results);
}

/** Writes the renderings and removes orphaned ones, only if every annotation file passes. */
function render(args: Args) {
  const { paths } = args;
  const { results, ok } = check(args);
  if (results.some((r) => r.severity === "error")) return report("annotation", "render", results);
  const info = (id: string, file: string, message: string) => results.push({ id, file, severity: "info", message });
  for (const a of ok) {
    const xml = renderingOf(a.file, paths);
    mkdirSync(dirname(xml), { recursive: true });
    writeFileSync(xml, renderXml(a.model, a.text));
    info("rendering.written", xml, `rendered from ${a.file}`);
  }
  for (const xml of orphans(paths)) {
    rmSync(xml);
    info("rendering.removed", xml, "removed: no annotation file");
  }
  return report("annotation", "render", results);
}

// --- stats --------------------------------------------------------------------

function stats({ paths }: Args) {
  const results: Result[] = [];
  const corpus = listFiles(paths.corpus, ".md");
  const counts = { sections: 0, arguments: 0, claims: 0, labelled: 0, supports: 0, attacks: 0, emptySections: 0 };
  let annotated = 0;
  let covered = 0;
  for (const file of annotationFiles(paths)) {
    const a = loadAnnotation(file, paths);
    if (!a.model) {
      results.push({ id: "annotation.unresolved", file, severity: "error", message: "does not resolve; not counted (see annotation-validate)" });
      continue;
    }
    annotated++;
    const { items } = a.model;
    const spans = Object.values(items).filter((it) => it.kind !== "section");
    // Empty section: no argument or claim among its descendants.
    const filled = new Set<string>();
    for (const s of spans) for (let p = s.parent; p; p = items[p]?.parent) filled.add(p);
    for (const [id, it] of Object.entries(items)) {
      if (it.kind === "section") {
        counts.sections++;
        if (!filled.has(id)) counts.emptySections++;
      } else {
        counts[it.kind === "argument" ? "arguments" : "claims"]++;
        if (Array.isArray(it.labels) && it.labels.length) counts.labelled++;
        counts.supports += Array.isArray(it.supports) ? it.supports.length : 0;
        counts.attacks += Array.isArray(it.attacks) ? it.attacks.length : 0;
      }
    }
    const inSpan = new Array<boolean>(a.text.length).fill(false);
    for (const s of spans) inSpan.fill(true, s.start, s.end);
    for (let i = 0; i < a.text.length; i++) if (inSpan[i] && /\S/.test(a.text[i])) covered++;
  }
  // Coverage: share of the non-whitespace characters of all corpus files (annotated or not) inside an argument or claim span.
  const total = corpus.reduce((n, md) => n + readFileSync(md, "utf8").replace(/\s/g, "").length, 0);
  return report("annotation", "stats", results, {
    corpusFiles: corpus.length,
    annotatedFiles: annotated,
    sections: counts.sections,
    spans: { arguments: counts.arguments, claims: counts.claims, labelled: counts.labelled },
    relations: { supports: counts.supports, attacks: counts.attacks },
    coverage: total ? covered / total : 0,
    emptySections: counts.emptySections,
  });
}

export const commands: Record<string, Command> = {
  "annotation lint": {
    usage: "annotation lint",
    help: "check file correspondence, YAML syntax and front matter (source)",
    run: lint,
  },
  "annotation validate": {
    usage: "annotation validate",
    help: "resolve spans and check them against the CUE schema; list the spans; report missing, stale or orphaned renderings",
    run: validate,
  },
  "annotation render": {
    usage: "annotation render",
    help: "if annotation-validate's checks pass, write the renderings to annotated/ and remove orphaned ones",
    writes: true,
    run: render,
  },
  "annotation stats": {
    usage: "annotation stats",
    help: "count files, sections, spans, relations, empty sections and corpus coverage",
    run: stats,
  },
};
