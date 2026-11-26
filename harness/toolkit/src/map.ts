/**
 * `caa map`: parse check, CUE constraints, PNG export, statistics and an outline
 * of the merged Argdown model (map + reconstructions).
 */
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { argdown } from "@argdown/node";
import { IArgument, IEquivalenceClass } from "@argdown/core";
import { installImageExport } from "@argdown/image-export";
import { report, UsageError, type Result } from "./core/diagnostics.ts";
import { cueVet } from "./core/cue.ts";
import { listFiles, loadArgdown, parseErrors, type Command } from "./core/project.ts";

const SCHEMA = "method/schemas/argdown.cue";

installImageExport(argdown); // export-png step (SVG -> PNG via sharp)

/** The map's own files: the Argdown files directly in reconstructions/ (main, map). */
const mapFiles = (entrypoint: string) => listFiles(dirname(entrypoint), ".argdown").filter((f) => dirname(f) === dirname(entrypoint));

/** Claims = explicitly titled statements (Argdown names the rest "Untitled N"). */
export const claims = (m: any): [string, any][] =>
  Object.entries<any>(m.statements).filter(([title]) => !/^Untitled \d+$/.test(title));

// Size of the Argdown sources under reconstructions/: lines, words, and lines holding a line, block or HTML comment.
export function textStats(files: string[]): { files: number; lines: number; words: number; commentLines: number } {
  let lines = 0, words = 0, commentLines = 0;
  for (const file of files) {
    let open: string | null = null; // closing token of the block comment we are in
    for (const line of readFileSync(file, "utf8").split("\n")) {
      lines++;
      words += line.split(/\s+/).filter(Boolean).length;
      let comment = open !== null, rest = line;
      while (rest) {
        if (open) {
          const i = rest.indexOf(open);
          if (i < 0) break;
          rest = rest.slice(i + open.length);
          open = null;
          continue;
        }
        const m = /\/\*|<!--|(?:^|\s)\/\//.exec(rest); // `//` after whitespace only, not in URLs
        if (!m) break;
        comment = true;
        if (m[0].endsWith("//")) break;
        open = m[0] === "/*" ? "*/" : "-->";
        rest = rest.slice(m.index + m[0].length);
      }
      if (comment) commentLines++;
    }
  }
  return { files: files.length, lines, words, commentLines };
}

interface Node { key: string; title: string; argument: boolean; ref: string; text?: string }
interface Edge { type: string; from: string; to: string }
interface Graph { components: string[][]; isolated: string[]; nodes: Map<string, Node>; edges: Edge[] }

// Argdown relation symbols, seen from the source (out) and from the target (in).
const OUT: Record<string, string> = { support: "+>", entails: "+>", attack: "->", contrary: "->", undercut: "_>", contradictory: "><" };
const IN: Record<string, string> = { support: "<+", entails: "<+", attack: "<-", contrary: "<-", undercut: "<_", contradictory: "><" };

/**
 * The map as a graph (Argdown's build-map: support/attack edges, including those
 * derived from reconstructions), split into connected components. Within a
 * component, nodes are ranked breadth-first against the edges, starting from the
 * roots (incoming but no outgoing edges; `><` is undirected and does not count),
 * else from the node with most incoming edges; nodes unreached that way are
 * added breadth-first along any edge.
 * Isolated = arguments and top-level titled claims that the map leaves out.
 */
async function graph(entrypoint: string): Promise<Graph> {
  const m = await loadArgdown(entrypoint, ["build-map"]);
  const nodes = new Map<string, Node>();
  const add = (n: any) => {
    const argument = n.type === "argument-map-node" || n.type === "argument";
    const key = `${argument ? "a" : "s"}:${n.title}`;
    if (nodes.has(key)) return key;
    const el = argument ? m.arguments[n.title] : m.statements[n.title];
    const text = (argument ? IArgument : IEquivalenceClass).getCanonicalMemberText(el)?.trim();
    nodes.set(key, { key, title: n.title, argument, ref: argument ? `<${n.title}>` : `[${n.title}]`, text: text || undefined });
    return key;
  };
  const flat = (ns: any[]): any[] => ns.flatMap((n) => [n, ...flat(n.children ?? [])]);
  for (const n of flat(m.map.nodes)) if (n.type !== "group-map-node") add(n);
  const seen = new Set<string>();
  const edges: Edge[] = [];
  for (const e of m.map.edges) {
    const edge = { type: e.relationType, from: add(e.from), to: add(e.to) };
    const id = `${edge.type}|${edge.from}|${edge.to}`;
    if (!seen.has(id)) seen.add(id), edges.push(edge);
  }
  const isolated = [
    ...Object.values<any>(m.arguments).filter((a) => !nodes.has(`a:${a.title}`)),
    ...claims(m).map(([, s]) => s).filter((s) => s.isUsedAsTopLevelStatement && !nodes.has(`s:${s.title}`)),
  ].map(add);

  const order = [...nodes.keys()].filter((k) => !isolated.includes(k)); // first appearance in the map
  const directed = edges.filter((e) => e.type !== "contradictory");
  const neighbours = (k: string) => edges.flatMap((e) => (e.from === k ? [e.to] : e.to === k ? [e.from] : []));
  const done = new Set<string>();
  const components: string[][] = [];
  for (const start of order) {
    if (done.has(start)) continue;
    const members = [start];
    done.add(start);
    for (let i = 0; i < members.length; i++) for (const n of neighbours(members[i])) if (!done.has(n)) done.add(n), members.push(n);
    members.sort((a, b) => order.indexOf(a) - order.indexOf(b));
    const inDegree = (k: string) => directed.filter((e) => e.to === k).length;
    let seeds = members.filter((k) => inDegree(k) > 0 && !directed.some((e) => e.from === k));
    if (!seeds.length) seeds = [members.reduce((best, k) =>
      inDegree(k) > inDegree(best) || (inDegree(k) === inDegree(best) && neighbours(k).length > neighbours(best).length) ? k : best)];
    const rank = new Map(seeds.map((k) => [k, 0]));
    const found = [...seeds];
    const visit = (next: (k: string) => string[]) => {
      for (let i = 0; i < found.length; i++) for (const n of next(found[i])) if (!rank.has(n)) rank.set(n, rank.get(found[i])! + 1), found.push(n);
    };
    visit((k) => directed.filter((e) => e.to === k).map((e) => e.from)); // against the edges
    visit(neighbours); // the rest, along any edge
    components.push(found.map((k, i) => [k, i] as const).sort((a, b) => rank.get(a[0])! - rank.get(b[0])! || a[1] - b[1]).map(([k]) => k));
  }
  components.sort((a, b) => b.length - a.length);
  return { components, isolated, nodes, edges };
}

/** Head of `map inspect`: the edges are Argdown's built map, not the relations as written in map.argdown. */
export const LEGEND = "/* Edges as Argdown builds the map, including those derived from reconstructions: a relation written "
  + "between arguments may appear on an argument's conclusion or premise claim when that claim is a map node. "
  + "For the relations as written, read map.argdown. */";

/** One node's block: its ref and text, then its outgoing and incoming relations, ordered by `pos`; a relation to a node not `inside` is marked. */
function block({ nodes, edges }: Graph, k: string, pos: Map<string, number>, inside?: Set<string>): string {
  const byPos = (a: [string, string], b: [string, string]) => pos.get(a[1])! - pos.get(b[1])!;
  const n = nodes.get(k)!;
  const out = edges.filter((e) => e.from === k).map((e) => [OUT[e.type] ?? e.type, e.to] as [string, string]).sort(byPos);
  const inc = edges.filter((e) => e.to === k).map((e) => [IN[e.type] ?? e.type, e.from] as [string, string]).sort(byPos);
  const line = ([sym, o]: [string, string]) => `  ${sym} ${nodes.get(o)!.ref}${inside && !inside.has(o) ? " /* outside */" : ""}`;
  return [n.text ? `${n.ref}: ${n.text}` : n.ref, ...[...out, ...inc].map(line)].join("\n");
}

const position = ({ components, isolated }: Graph) => new Map([...components.flat(), ...isolated].map((k, i) => [k, i]));

/** The graph as Argdown: a legend, then one block per node, its outgoing then its incoming relations. */
function outline(g: Graph): string {
  const pos = position(g);
  const sections = g.components.map((c, i) => [`/* Component ${i + 1} */`, ...c.map((k) => block(g, k, pos))]);
  if (g.isolated.length) sections.push(["/* Isolated */", ...g.isolated.map((k) => block(g, k, pos))]);
  return [LEGEND, ...sections.map((s) => s.join("\n\n"))].join("\n\n");
}

/**
 * The node a title names: `[Title]` a claim, `<Title>` (or `\x3CTitle\x3E`, as the shell
 * refuses `<` and `>`) an argument, a bare title either.
 */
function find({ nodes }: Graph, input: string): string {
  const s = input.trim();
  const m = /^\[(.*)\]$/.exec(s) ?? /^<(.*)>$/.exec(s) ?? /^\\x3C(.*)\\x3E$/i.exec(s);
  const kind = !m ? undefined : s.startsWith("[") ? false : true;
  const title = (m ? m[1] : s).trim();
  const hits = [...nodes.values()].filter((n) => n.title === title && (kind === undefined || n.argument === kind));
  if (hits.length === 1) return hits[0].key;
  if (hits.length > 1) throw new UsageError(`"${title}" is both a claim and an argument; write [${title}] for the claim`);
  const words = (t: string) => new Set(t.toLowerCase().split(/\W+/).filter(Boolean));
  const wanted = words(title);
  const near = [...nodes.values()]
    .map((n) => ({ n, shared: [...words(n.title)].filter((w) => wanted.has(w)).length }))
    .filter((x) => x.shared > 0).sort((a, b) => b.shared - a.shared).slice(0, 5).map((x) => x.n.ref);
  throw new UsageError(`no argument or claim titled "${title}" in the map (write the title without <>, e.g. just map-inspect 'Title')`
    + (near.length ? `; similar: ${near.join(", ")}` : ""));
}

/** The nodes within `depth` relations of `k` (either direction), breadth-first, then their blocks. */
function neighbourhood(g: Graph, k: string, depth: number): string {
  const dist = new Map([[k, 0]]);
  const found = [k];
  for (let i = 0; i < found.length; i++) {
    const d = dist.get(found[i])!;
    if (d === depth) continue;
    const next = g.edges.flatMap((e) => (e.from === found[i] ? [e.to] : e.to === found[i] ? [e.from] : []));
    for (const n of next) if (!dist.has(n)) dist.set(n, d + 1), found.push(n);
  }
  const pos = position(g);
  const component = g.components.findIndex((c) => c.includes(k));
  const where = component < 0 ? "isolated: no relations in the map"
    : `${found.length} of ${g.components[component].length} nodes in component ${component + 1}`;
  const head = `/* Neighbourhood of ${g.nodes.get(k)!.ref}, depth ${depth}: ${where} */`;
  return [LEGEND, head, ...found.map((n) => block(g, n, pos, new Set(found)))].join("\n\n");
}

const INCLUDE = /@include\(\s*["']?([^"')]+?)["']?\s*\)/g;

/** The @include invariant: every Argdown file under reconstructions/ is reachable from main.argdown, and no include dangles. */
function includes(ep: string): Result[] {
  const error = (id: string, file: string, message: string): Result => ({ id, file, severity: "error", message });
  if (!existsSync(ep)) return [error("includes.entrypoint", ep, "entrypoint not found")];
  // Follow @include transitively; targets that do not exist are dangling.
  const reachable = new Set<string>();
  const results: Result[] = [];
  const queue = [resolve(ep)];
  while (queue.length) {
    const f = queue.pop()!;
    if (reachable.has(f)) continue;
    reachable.add(f);
    if (!existsSync(f)) {
      results.push(error("includes.dangling", relative(".", f), "included target does not exist"));
      continue;
    }
    for (const m of readFileSync(f, "utf8").matchAll(INCLUDE)) queue.push(resolve(dirname(f), m[1]));
  }
  for (const f of listFiles(dirname(ep), ".argdown")) {
    if (!reachable.has(resolve(f))) results.push(error("includes.orphan", f, `not reachable from ${ep}`));
  }
  return results;
}

/**
 * Titles of the sections named in `wanted` and of all their subsections:
 * Argdown's `selectedSections` matches an element's innermost section only.
 */
function sectionTitles(sections: any[], wanted: string[]): string[] {
  const titles: string[] = [];
  const walk = (list: any[], inside: boolean) => {
    for (const s of list) {
      const hit = inside || wanted.includes(s.title);
      if (hit) titles.push(s.title);
      walk(s.children ?? [], hit);
    }
  };
  walk(sections, false);
  return titles;
}

/** Titles shared by an argument and a claim: valid Argdown, but annotation labels and map edges cannot tell the two apart. */
function titleCollisions(m: any, file: string): Result[] {
  return Object.keys(m.arguments ?? {}).filter((t) => t in (m.statements ?? {})).map((t) => ({
    id: "map.title-collision", file, severity: "warning",
    message: `'${t}' titles both argument <${t}> and claim [${t}]: annotation labels and map edges cannot tell them apart; rename one`,
  }));
}

export const commands: Record<string, Command> = {
  "map lint": {
    usage: "map lint",
    help: "Check the @include graph (no orphan or dangling files) and Argdown syntax of main.argdown and the map",
    async run({ paths }) {
      const results = includes(paths.entrypoint);
      if (existsSync(paths.entrypoint)) for (const f of mapFiles(paths.entrypoint)) results.push(...(await parseErrors(f)));
      return report("map", "lint", results);
    },
  },

  "map validate": {
    usage: "map validate",
    help: "Check the merged Argdown model against argdown.cue and the project's constraints (cue vet); keeps the vetted JSON in tmp/map.json",
    async run({ paths }) {
      const m = await loadArgdown(paths.entrypoint, ["build-map", "colorize", "export-json"]);
      const kept = join(paths.root, "tmp", "map.json");
      mkdirSync(dirname(kept), { recursive: true });
      writeFileSync(kept, m.json);
      const dir = mkdtempSync(join(tmpdir(), "caa-"));
      try {
        const json = join(dir, "main.json");
        writeFileSync(json, m.json);
        const schemas = existsSync(paths.argdownConstraints) ? [SCHEMA, paths.argdownConstraints] : [SCHEMA];
        const results = cueVet([...schemas, json], paths.entrypoint, "cue");
        results.push(...titleCollisions(m, paths.entrypoint));
        results.push({ id: "map.json-written", file: kept, severity: "info", message: "vetted JSON model written (inspect it before writing CUE constraints)" });
        return report("map", "validate", results);
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    },
  },

  "map export": {
    usage: "map export [SECTION...]",
    help: "Render the merged map, or only the given sections (subdebates), to <root>/tmp/map[-<section>].png (for agents that can view images)",
    writes: true,
    async run({ paths, positionals: wanted }) {
      let selection = {};
      let name = "map";
      if (wanted.length) {
        const titles = sectionTitles((await loadArgdown(paths.entrypoint)).sections ?? [], wanted);
        const missing = wanted.filter((w) => !titles.includes(w));
        if (missing.length) throw new UsageError(`no such section: ${missing.join(", ")}`);
        selection = { selectedSections: titles };
        name = `map-${wanted.join("-").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
      }
      // Argdown's svg pipeline plus export-png; density 72 = the SVG's natural size.
      const steps = ["build-map", "transform-closed-groups", "colorize", "export-dot", "export-svg", "export-png"];
      const m = await loadArgdown(paths.entrypoint, steps, { selection, image: { density: 72 } });
      const results: Result[] = (m.exceptions ?? []).map((e: any) => ({ id: "argdown.syntax", file: paths.entrypoint, line: e.startLine, severity: "error", message: e.message }));
      if (m.png) {
        const file = join(paths.root, "tmp", `${name}.png`);
        mkdirSync(dirname(file), { recursive: true });
        writeFileSync(file, m.png);
        results.push({ id: "export.written", file, severity: "info", message: "map image written" });
      }
      return report("map", "export", results);
    },
  },

  "map stats": {
    usage: "map stats",
    help: "Count arguments, map claims, reconstructions, map edges (attacks include undercuts and contradictions), connected components and isolated nodes in the merged map; size of the Argdown sources (files, lines, words, comment lines)",
    async run({ paths }) {
      const m = await loadArgdown(paths.entrypoint);
      const g = await graph(paths.entrypoint);
      // Map nodes and edges, not the model: premises and relations inside reconstructions don't count.
      const edges = (...types: string[]) => g.edges.filter((e) => types.includes(e.type)).length;
      return report("map", "stats", [], {
        arguments: Object.keys(m.arguments).length,
        claims: [...g.nodes.keys()].filter((k) => k.startsWith("s:")).length,
        reconstructed: Object.values<any>(m.arguments).filter((a) => a.pcs.length > 0).length,
        supports: edges("support", "entails"),
        attacks: edges("attack", "contrary", "undercut", "contradictory"),
        components: g.components.length,
        isolated: g.isolated.length,
        text: textStats(listFiles(dirname(paths.entrypoint), ".argdown")),
      });
    },
  },

  "map inspect": {
    usage: "map inspect [TITLE] [--depth N]",
    help: "Outline the map as Argdown: one block per argument or claim with all its relations, grouped by connected component, ranked breadth-first from the root claims; "
      + "with TITLE ('Title', '[Title]'), only that node and the nodes within N relations of it (default 1), relations leading out of that neighbourhood marked /* outside */",
    options: ["depth"],
    async run({ paths, positionals, options = {} }) {
      const g = await graph(paths.entrypoint);
      const depth = Number(options.depth ?? 1);
      if (!Number.isInteger(depth) || depth < 1) throw new UsageError(`--depth must be a positive integer, got ${options.depth}`);
      if (!positionals.length) {
        if (options.depth !== undefined) throw new UsageError("--depth needs a TITLE");
        return { ...report("map", "inspect", []), text: outline(g) };
      }
      return { ...report("map", "inspect", []), text: neighbourhood(g, find(g, positionals.join(" ")), depth) };
    },
  },
};
