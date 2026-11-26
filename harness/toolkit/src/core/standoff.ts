/**
 * Standoff annotation (RFC 0007). An annotation file (YAML: front matter, then
 * a tree of sections, arguments and claims, each locating its span in the
 * primary text by a regex) is resolved into a flat model keyed by item ID
 * (step 1, `resolve`), vetted with method/schemas/annotation.cue (step 2,
 * `checkModel`), and rendered as the primary text with inline `xa:` markup
 * (`render`).
 */
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import yaml from "js-yaml";
import { cueVet } from "./cue.ts";
import type { Result } from "./diagnostics.ts";

export const SCHEMA = "method/schemas/annotation.cue";

const KINDS = ["section", "argument", "claim"];
const MAX_MATCHES = 10; // enough to call a regex ambiguous and list candidates

/**
 * A resolved item. Fields other than the computed ones (parent, prev, start,
 * end, line) are copied from the annotation file; their types are guaranteed
 * only after `checkModel` passes.
 */
export interface Item {
  kind: "section" | "argument" | "claim";
  parent?: string; // enclosing item; absent for top-level sections
  prev?: string; // preceding sibling in the annotation file
  start: number; // span offsets in the primary text
  end: number;
  line: number; // 1-based line of `start` in the primary text
  title?: string;
  summary?: string;
  supports?: string[];
  attacks?: string[];
  labels?: string[];
  [field: string]: unknown;
}

export interface Model {
  source: string;
  items: Record<string, Item>;
}

type Node = Record<string, unknown>;
type Fail = (rule: string, message: string, line?: number) => void;

/** An item of the annotation file, in file order (pre-order of the tree). */
interface Entry {
  id: string;
  node: Node;
  parent?: string;
  prev?: string;
  depth: number;
}

interface Span {
  start: number;
  end: number;
}

// --- Step 1: resolve ---------------------------------------------------------

/** Annotation file + primary text -> resolved model, or errors (each with the item's line in `file`). */
export function resolve(yamlText: string, primaryText: string, file = ""): { model?: Model; errors: Result[] } {
  const errors: Result[] = [];
  const fail: Fail = (rule, message, line) => errors.push({ id: rule, file, line, severity: "error", message });
  const lineOfItem = (id?: string) => (id ? itemLine(yamlText, id) : undefined);

  let docs: unknown[];
  try {
    docs = yaml.loadAll(yamlText);
  } catch (e) {
    const err = e as yaml.YAMLException;
    fail("yaml.syntax", err.reason ?? err.message, err.mark ? err.mark.line + 1 : undefined);
    return { errors };
  }
  while (docs.length > 2 && docs[docs.length - 1] == null) docs.pop(); // trailing ---
  const [front, list] = docs;
  if (docs.length !== 2 || !isNode(front) || !Array.isArray(list)) {
    fail("yaml.structure", "expected front matter (source) between --- lines, then a list of items");
    return { errors };
  }

  checkControlChars(primaryText, fail);
  const entries = collect(list, yamlText, fail);
  const spans = new Map<string, Span>();
  const ambiguous: [Entry, Span[]][] = [];
  for (const e of entries) {
    const found = match(e, primaryText, (rule, message) => fail(rule, message, lineOfItem(e.id)));
    if (found.length === 1) spans.set(e.id, found[0]);
    if (found.length > 1) ambiguous.push([e, found]);
  }

  // Sections: the regex marks the start, which must be a line start.
  const sections = entries.filter((e) => e.node.kind === "section" && spans.has(e.id));
  for (const s of sections) {
    const { start } = spans.get(s.id)!;
    if (start > 0 && primaryText[start - 1] !== "\n") {
      fail("section.line-start", `${s.id}: section must start at the start of a line (line ${lineOf(primaryText, start)})`, lineOfItem(s.id));
    }
  }
  setSectionEnds(sections, spans, primaryText.length);
  checkLeadingText(list, entries, spans, primaryText, (rule, message, id) => fail(rule, message, lineOfItem(id)));

  // Reported only now: the candidates are marked against the parent's span, which for a section parent needs its end.
  for (const [e, found] of ambiguous) {
    const parent = e.parent ? spans.get(e.parent) : undefined;
    fail("regex.ambiguous", `${e.id}: ${ambiguity(found, parent, primaryText)}`, lineOfItem(e.id));
  }
  if (errors.length) return { errors };

  const items: Record<string, Item> = {};
  for (const e of entries) {
    const { id: _id, regex: _regex, children: _children, ...fields } = e.node;
    const { start, end } = spans.get(e.id)!;
    items[e.id] = {
      ...(fields as Partial<Item>),
      kind: e.node.kind as Item["kind"],
      ...(e.parent && { parent: e.parent }),
      ...(e.prev && { prev: e.prev }),
      start,
      end,
      line: lineOf(primaryText, start),
    };
  }
  return { model: { source: front.source as string, items }, errors };
}

/** Walks the item tree in file order; checks that each item has an ID, a unique one, and a known kind. */
function collect(list: unknown[], yamlText: string, fail: Fail): Entry[] {
  const entries: Entry[] = [];
  const seen = new Map<string, number>(); // ID -> occurrences so far
  const visit = (nodes: unknown, parent: string | undefined, depth: number) => {
    if (!Array.isArray(nodes)) return fail("yaml.structure", `${parent}: children must be a list of items`, itemLine(yamlText, parent!));
    let prev: string | undefined;
    for (const node of nodes) {
      const id = isNode(node) ? node.id : undefined;
      if (isNode(node) && id != null && typeof id !== "string") {
        fail("item.id", `${String(id)}: id must be a string`, itemLine(yamlText, String(id)));
        continue;
      }
      if (!isNode(node) || typeof id !== "string" || !id) {
        fail("item.id", `item without id${parent ? ` in ${parent}` : ""}`, parent ? itemLine(yamlText, parent) : undefined);
        continue;
      }
      const n = seen.get(id) ?? 0;
      seen.set(id, n + 1);
      if (n > 0) {
        const lines = itemLines(yamlText, id);
        fail("ids.duplicate", `${id}: duplicate ID (first at line ${lines[0]})`, lines[n]);
        continue;
      }
      if (!KINDS.includes(node.kind as string)) {
        fail("item.kind", `${id}: kind must be one of ${KINDS.join(", ")}`, itemLine(yamlText, id));
        continue;
      }
      entries.push({ id, node, parent, prev, depth });
      prev = id;
      if (node.children === undefined) continue;
      if (node.kind === "claim") fail("item.children", `${id}: claims contain nothing; remove children`, itemLine(yamlText, id));
      else visit(node.children, id, depth + 1);
    }
  };
  visit(list, undefined, 0);
  return entries;
}

/** Spans of the item's regex in the text; reports an invalid regex or no match. */
function match(e: Entry, text: string, fail: (rule: string, message: string) => void): Span[] {
  const src = e.node.regex;
  if (typeof src !== "string" || !src) {
    fail("regex.invalid", `${e.id}: regex is missing or not a string`);
    return [];
  }
  let re: RegExp;
  try {
    re = new RegExp(src, "smdg");
  } catch (err) {
    fail("regex.invalid", `${e.id}: ${(err as Error).message}`);
    return [];
  }
  const found = findAll(re, text);
  if (!found.length) fail("regex.no-match", `${e.id}: ${noMatch(src, text)}`);
  return found;
}

/**
 * Matches counted per start position: after a match, the search resumes one
 * character after its start (RFC 0007, §5). The span is the named group
 * `span`, if present, else the whole match. Matches with the same span count
 * once (e.g. optional leading context).
 */
function findAll(re: RegExp, text: string): Span[] {
  const spans: Span[] = [];
  re.lastIndex = 0;
  let m: RegExpExecArray | null;
  while (spans.length < MAX_MATCHES && (m = re.exec(text))) {
    const [start, end] = m.indices?.groups?.span ?? [m.index, m.index + m[0].length];
    if (!spans.some((s) => s.start === start && s.end === end)) spans.push({ start, end });
    re.lastIndex = m.index + 1;
  }
  return spans;
}

/** No-match diagnostic: the longest prefix of the regex that compiles and matches, and where. */
function noMatch(src: string, text: string): string {
  const hint = "(line break? write \\s+; typographic quotes or dashes?)";
  for (let k = src.length - 1; k > 0; k--) {
    let m: RegExpExecArray | null;
    try {
      m = new RegExp(src.slice(0, k), "sm").exec(text);
    } catch {
      continue; // prefix does not compile, e.g. an open group
    }
    if (m) {
      const where = `line ${lineOf(text, m.index)} "${firstWords(text, m.index)}"`;
      return `regex matches nowhere; longest matching prefix '${src.slice(0, k)}' at ${where} ${hint}`;
    }
  }
  return `regex matches nowhere, nor does any prefix of it ${hint}`;
}

/** Several-matches diagnostic: candidates (line, first words), marked when inside the parent's span. */
function ambiguity(found: Span[], parent: Span | undefined, text: string): string {
  const inParent = (s: Span) => parent && s.start >= parent.start && s.end <= parent.end;
  const candidates = found.map(
    (s) => `line ${lineOf(text, s.start)} "${firstWords(text, s.start)}"${inParent(s) ? " (in parent)" : ""}`,
  );
  const count = found.length < MAX_MATCHES ? `${found.length}` : `at least ${MAX_MATCHES}`;
  return `regex matches ${count} times: ${candidates.join(", ")}; add context and mark the span with (?<span>…)`;
}

/**
 * A section ends where the next section at the same or a higher level starts,
 * else at the end of the text. If the next one starts no later (sections out
 * of order), at the end of the text too: CUE's order check then reports it.
 */
function setSectionEnds(sections: Entry[], spans: Map<string, Span>, textEnd: number): void {
  sections.forEach((s, i) => {
    const next = sections.slice(i + 1).find((t) => t.depth <= s.depth);
    const span = spans.get(s.id)!;
    const end = next ? spans.get(next.id)!.start : textEnd;
    span.end = end > span.start ? end : textEnd;
  });
}

/**
 * Text before the first top-level section must be whitespace only. Skipped if
 * the first item of the file did not resolve. The earliest top-level span
 * counts: sections out of order are left to CUE's order check.
 */
function checkLeadingText(
  list: unknown[],
  entries: Entry[],
  spans: Map<string, Span>,
  text: string,
  fail: (rule: string, message: string, id?: string) => void,
): void {
  if (!list.length) {
    if (/\S/.test(text)) fail("section.leading-text", "no sections: sections must cover the text");
    return;
  }
  if (entries[0]?.node !== list[0] || !spans.has(entries[0].id)) return;
  const top = entries.filter((e) => e.depth === 0 && spans.has(e.id));
  const first = top.reduce((a, b) => (spans.get(b.id)!.start < spans.get(a.id)!.start ? b : a));
  const at = text.slice(0, spans.get(first.id)!.start).search(/\S/);
  if (at >= 0) {
    fail("section.leading-text", `${first.id}: text before the first section must be whitespace only (line ${lineOf(text, at)} "${firstWords(text, at)}")`, first.id);
  }
}

/** XML 1.0 cannot hold these control characters, not even as character references. */
function checkControlChars(text: string, fail: Fail): void {
  const at = text.search(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/);
  if (at >= 0) {
    const code = text.charCodeAt(at).toString(16).toUpperCase().padStart(4, "0");
    fail("text.control-char", `primary text line ${lineOf(text, at)}: control character U+${code}, which XML cannot hold; remove it from the corpus file`);
  }
}

// --- Step 2: CUE -------------------------------------------------------------

/**
 * Vets the model with annotation.cue (plus e.g. the project's constraints).
 * Errors whose CUE path names an item (items."<ID>", _checks."<ID>") get that
 * item's line in the annotation file.
 */
export function checkModel(model: Model, yamlText: string, file: string, extraCueFiles: string[] = []): Result[] {
  const dir = mkdtempSync(join(tmpdir(), "caa-"));
  try {
    const json = join(dir, "model.json");
    writeFileSync(json, JSON.stringify(model, null, 2));
    const results = cueVet([SCHEMA, ...extraCueFiles, json], file, "cue").map((r) => {
      const m = /^\w+\.(?:"([^"]+)"|(\w+))/.exec(r.message); // items."C-a" or items.Cfoo
      const id = m?.[1] ?? m?.[2];
      return id && id in model.items ? { ...r, line: itemLine(yamlText, id) } : r;
    });
    // CUE's order is not the file's; errors without a line come last.
    return results.sort((a, b) => (a.line ?? Number.MAX_SAFE_INTEGER) - (b.line ?? Number.MAX_SAFE_INTEGER));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// --- Rendering -----------------------------------------------------------------

/** The primary text with inline `xa:` markup (RFC 0007, §8). Expects a model that passed `checkModel`. */
export function render(model: Model, primaryText: string): string {
  const children = new Map<string | undefined, string[]>();
  for (const [id, it] of Object.entries(model.items)) {
    children.set(it.parent, [...(children.get(it.parent) ?? []), id]);
  }
  for (const ids of children.values()) ids.sort((a, b) => model.items[a].start - model.items[b].start);

  const out = ['<xa:annotation xmlns:xa="urn:annotation:scheme:xa">'];
  let pos = 0;
  const emit = (id: string) => {
    const it = model.items[id];
    out.push(escapeText(primaryText.slice(pos, it.start)), openTag(id, it));
    pos = it.start;
    for (const child of children.get(id) ?? []) emit(child);
    out.push(escapeText(primaryText.slice(pos, it.end)), `</xa:${it.kind}>`);
    pos = it.end;
  };
  for (const id of children.get(undefined) ?? []) emit(id);
  out.push(escapeText(primaryText.slice(pos)), "</xa:annotation>\n");
  return out.join("");
}

function openTag(id: string, it: Item): string {
  const attrs: [string, string | undefined][] =
    it.kind === "section"
      ? [["id", id], ["title", it.title], ["summary", it.summary]]
      : [["id", id], ["sourceLine", String(it.line)], ["supports", it.supports?.join(" ")], ["attacks", it.attacks?.join(" ")]];
  let tag = `<xa:${it.kind}`;
  for (const [name, value] of attrs) if (value) tag += ` ${name}="${escapeAttr(value).replace(/"/g, "&quot;")}"`;
  // labels: a JSON list in single quotes, as in the hand-written annotations before RFC 0007
  if (it.labels?.length) tag += ` labels='${escapeAttr(JSON.stringify(it.labels)).replace(/'/g, "&apos;")}'`;
  return tag + ">";
}

// \r as a reference, else XML parsers turn \r\n into \n; in attribute values also \n and \t, else they become spaces.
const escapeText = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\r/g, "&#13;");
const escapeAttr = (s: string) => escapeText(s).replace(/\n/g, "&#10;").replace(/\t/g, "&#9;");

// --- Helpers -------------------------------------------------------------------

/**
 * Lines (1-based) of the items with this ID in the annotation file (`id: <ID>`,
 * optionally quoted, optionally with a comment). Block style only: an ID in a
 * flow mapping (`- {kind: claim, id: C-a}`) is not found.
 */
export function itemLines(yamlText: string, id: string): number[] {
  const quoted = id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`^[ \\t]*(?:-[ \\t]+)?id:[ \\t]*['"]?${quoted}['"]?(?:[ \\t]+#.*)?[ \\t]*$`, "gm");
  return [...yamlText.matchAll(re)].map((m) => lineOf(yamlText, m.index));
}

/** Line (1-based) of the first item with this ID in the annotation file. */
export function itemLine(yamlText: string, id: string): number | undefined {
  return itemLines(yamlText, id)[0];
}

/** 1-based line of `offset` in `text`. */
export function lineOf(text: string, offset: number): number {
  let line = 1;
  for (let i = text.indexOf("\n"); i !== -1 && i < offset; i = text.indexOf("\n", i + 1)) line++;
  return line;
}

/** Words of `text`, whitespace squashed: if more than head + tail, the first `head` … the last `tail`. */
export function excerpt(text: string, head = 5, tail = 5): string {
  const words = text.trim().split(/\s+/);
  if (words.length <= head + tail) return words.join(" ");
  return [...words.slice(0, head), "…", ...words.slice(words.length - tail)].join(" ");
}

/** The first words of `text` from `offset`. */
const firstWords = (text: string, offset: number) => excerpt(text.slice(offset, offset + 200), 6, 0);

function isNode(x: unknown): x is Node {
  return typeof x === "object" && x !== null && !Array.isArray(x);
}
