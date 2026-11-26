/** `caa alignment`: cross-links between annotation spans (labels) and Argdown nodes (annotation_ids). */
import { existsSync } from "node:fs";
import { join } from "node:path";
import { report, UsageError, type Result } from "./core/diagnostics.ts";
import { claims } from "./map.ts";
import type { CoreOutput } from "./lib/z3-service.ts";
import { ensureZ3, z3 } from "./reconstruction.ts";
import { OPERATORS, RELATIONS } from "./relations.ts";
import { listFiles, loadAnnotation, loadArgdown, type Command, type Paths } from "./core/project.ts";

type Kind = "argument" | "claim";

type Node = { kind: Kind; ids: Record<string, string[]> };

/** Argdown nodes by kind and title, with their annotation_ids ({file: [span ids]}). Argdown lets an argument and a claim share a title. */
function nodes(model: any): Record<Kind, Map<string, Node>> {
  const byKind = (kind: Kind, items: any) =>
    new Map<string, Node>(Object.entries<any>(items ?? {}).map(([title, n]) => [title, { kind, ids: n.data?.annotation_ids ?? {} }]));
  return { argument: byKind("argument", model.arguments), claim: byKind("claim", model.statements) };
}

type Span = { kind: Kind; labels: string[]; line: number; supports: string[]; attacks: string[] };
type Spans = Map<string, Span>;

/** Arguments and claims of an annotation file by ID; null if it does not resolve. Labels are checked by annotation.cue. */
function spansOf(file: string, p: Paths): Spans | null {
  const { model } = loadAnnotation(file, p);
  if (!model) return null;
  const spans = Object.entries(model.items).filter(([, it]) => it.kind !== "section");
  const list = (x: unknown) => (Array.isArray(x) ? (x as string[]) : []);
  return new Map(spans.map(([id, it]) => [id, { kind: it.kind as Kind, labels: list(it.labels), line: it.line,
    supports: list(it.supports), attacks: list(it.attacks) }]));
}

type RelType = "support" | "attack" | "contradictory";
type Rel = { type: RelType; from: string; to: string; file: string; line?: number };
type Arg = { file: string; premises: string[]; intermediates: string[]; conclusion: string };

const UNTITLED = /^Untitled \d+$/;
const where = (r: Rel) => `${r.file}${r.line ? `:${r.line}` : ""}`;

/**
 * Grounding of map edges (`[GROUNDING]` in argdown-reconstruction.md).
 * An edge is grounded when the relation it claims follows, by Z3, from the statement
 * relations declared in argument files: for an edge with an argument end, those in
 * the files of its arguments and of arguments concluding the source statement; for a
 * claim-to-claim edge, those in all argument files. Relations in the map file and
 * inferences never count. While the declared relations are inconsistent or force a
 * statement true or false, grounding is not checked. Undercuts, edges with an
 * unreconstructed argument, and claim-to-claim edges whose claims occur in no argument
 * file yet are counted as unchecked.
 */
export async function grounding(p: Paths): Promise<Result[]> {
  return (await groundingVerdicts(p)).results;
}

/** A map edge and its grounding verdict (RFC 0015 §4.5). */
export interface EdgeVerdict {
  from: string; // title of the source node
  fromType: "argument" | "statement";
  to: string;
  toType: "argument" | "statement";
  kind: string; // Argdown relationType
  line?: number; // line in map.argdown
  status: "grounded" | "ungrounded" | "unchecked" | "skipped";
}

/** Grounding of map edges: the diagnostics `grounding` reports, and a verdict per map edge. */
export async function groundingVerdicts(p: Paths): Promise<{ results: Result[]; edges: EdgeVerdict[] }> {
  const dir = p.entrypoint.replace(/main\.argdown$/, "");
  const mapFile = join(dir, "map.argdown");
  if (!existsSync(mapFile)) return { results: [], edges: [] };
  const files = listFiles(dir, ".argdown").filter((f) => f !== p.entrypoint && f !== mapFile);
  const map = await loadArgdown(mapFile);
  const args = new Map<string, Arg>();
  const concluding = new Map<string, string[]>(); // statement -> files of arguments concluding it
  const named = new Map<string, string[]>(); // file -> arguments reconstructed in it
  const reconstructed = new Set<string>(); // statements occurring in an argument file (pcs or declared relation)
  const rels: Rel[] = [];
  for (const file of [mapFile, ...files]) {
    const m = file === mapFile ? map : await loadArgdown(file);
    for (const [title, a] of Object.entries<any>(m.arguments ?? {})) {
      if (!a.pcs?.length) continue;
      const conclusion = a.pcs.find((s: any) => s.role === "main-conclusion")?.title;
      const titles = (role: string) => a.pcs.filter((s: any) => s.role === role).map((s: any) => s.title);
      args.set(title, { file, conclusion, premises: titles("premise"), intermediates: titles("intermediary-conclusion") });
      if (conclusion) concluding.set(conclusion, [...(concluding.get(conclusion) ?? []), file]);
      named.set(file, [...(named.get(file) ?? []), title]);
      if (file !== mapFile) for (const s of a.pcs) if (s.title) reconstructed.add(s.title);
    }
    if (file === mapFile) continue; // relations in the map file ground nothing
    for (const r of m.relations ?? []) {
      if (!RELATIONS[r.relationType] || r.from?.type !== "equivalence-class" || r.to?.type !== "equivalence-class") continue;
      rels.push({ type: r.relationType, from: r.from.title, to: r.to.title, file, line: r.occurrences?.[0]?.startLine });
      reconstructed.add(r.from.title).add(r.to.title);
    }
  }

  // One Boolean atom per statement (untitled statements are distinct per file), one
  // selector per argument file; each relation is asserted under its file's selector.
  const atoms = new Map<string, { name: string; label: string }>();
  const atom = (title: string, file: string) => {
    const key = UNTITLED.test(title) ? `${file}\0${title}` : title;
    if (!atoms.has(key)) atoms.set(key, { name: `s${atoms.size}`, label: `[${title}]` });
    return atoms.get(key)!.name;
  };
  const selector = new Map(files.map((f, i) => [f, `f${i}`]));
  const constraints = rels.map((r, i) => ({ name: `c${i}`, r,
    formula: `(=> ${selector.get(r.file)} ${RELATIONS[r.type](atom(r.from, r.file), atom(r.to, r.file))})` }));
  const shown = (core: string[] = []) =>
    constraints.filter((c) => core.includes(c.name)).map((c) => `\`[${c.r.from}] ${OPERATORS[c.r.type]} [${c.r.to}]\` (${where(c.r)})`);

  // Queries are collected first and answered in one Z3 call; each check reads its answers afterwards.
  const queries: string[][] = [];
  let answers: CoreOutput[] = [];
  const ask = (lits: string[]) => { const i = queries.push(lits) - 1; return () => answers[i]; };
  const all = [...selector.values()];
  /** Does the relation `kind` between s and t follow from the relations in `base`? */
  const follows = (kind: RelType, s: string, t: string, base: string[]) => {
    const qs = kind === "support" ? [ask([...base, s, `(not ${t})`])]
      : kind === "attack" ? [ask([...base, s, t])]
      : [ask([...base, s, t]), ask([...base, `(not ${s})`, `(not ${t})`])];
    return () => ({ ok: qs.every((q) => q()?.status === "unsat"), core: qs.flatMap((q) => q()?.core ?? []) });
  };

  // Gate: the declared relations are consistent and force no statement (atoms of relations only).
  const used = [...atoms.values()];
  const consistent = ask(all);
  const forced = used.map((a) => [ask([...all, a.name]), ask([...all, `(not ${a.name})`])]);

  let unchecked = 0;
  const verdicts: { edge: EdgeVerdict; check: () => Result }[] = [];
  const edges: EdgeVerdict[] = [];
  for (const r of map.relations ?? []) {
    const edge: EdgeVerdict = {
      from: r.from.title, fromType: r.from.type === "argument" ? "argument" : "statement",
      to: r.to.title, toType: r.to.type === "argument" ? "argument" : "statement",
      kind: r.relationType, line: r.occurrences?.[0]?.startLine, status: "unchecked",
    };
    edges.push(edge);
    if (r.relationType === "undercut") unchecked++;
    if (!["support", "attack", "contradictory"].includes(r.relationType)) continue;
    const kind: RelType = r.relationType;
    const fromArg = r.from.type === "argument", toArg = r.to.type === "argument";
    if (kind === "contradictory" && (fromArg || toArg)) continue;
    const A = fromArg ? args.get(r.from.title) : undefined;
    const B = toArg ? args.get(r.to.title) : undefined;
    if ((fromArg && !A) || (toArg && !B)) { unchecked++; continue; }
    // A claim-to-claim edge waits like an edge with an unreconstructed argument until one of its claims is reconstructed.
    if (!fromArg && !toArg && !reconstructed.has(r.from.title) && !reconstructed.has(r.to.title)) { unchecked++; continue; }
    const S: string = fromArg ? A!.conclusion : r.from.title;
    const sFile = A?.file ?? "";
    const targets: string[] = toArg ? B!.premises : [r.to.title];
    const tFile = B?.file ?? "";
    const c2c = !fromArg && !toArg;
    const baseFiles = c2c ? files : [...new Set([...(B ? [B.file] : []), ...(A ? [A.file] : []), ...(concluding.get(S) ?? [])])];
    const base = baseFiles.map((f) => selector.get(f)!).filter(Boolean);
    const local = targets.map((t) => follows(kind, atom(S, sFile), atom(t, tFile), base));
    const wider = c2c ? [] : targets.map((t) => follows(kind, atom(S, sFile), atom(t, tFile), all));
    // Split hints: the relation holds for an intermediate conclusion of B, or from one of A.
    const splitB = (B?.intermediates ?? []).map((i) => ({ i, f: follows(kind, atom(S, sFile), atom(i, tFile), all) }));
    const splitA = (A?.intermediates ?? []).flatMap((i) => [...targets, ...(B?.intermediates ?? [])]
      .map((t) => ({ i, t, f: follows(kind, atom(i, sFile), atom(t, tFile), all) })));

    const line = r.occurrences?.[0]?.startLine;
    const op = OPERATORS[kind];
    const name = `${fromArg ? `<${r.from.title}>` : `[${r.from.title}]`} ${op} ${toArg ? `<${r.to.title}>` : `[${r.to.title}]`}`;
    verdicts.push({ edge, check: (): Result => {
      const ok = local.map((f) => f()).find((x) => x.ok);
      if (ok) return { id: "alignment.grounded", file: mapFile, severity: "info",
        message: `${kind} edge ${name}${line ? ` (line ${line})` : ""} is grounded ${ok.core.length ? `by ${shown(ok.core).join(", ")}` : "without declared relations: source and target are the same statement"}` };
      const src = `[${S}]${fromArg ? ` (conclusion of <${r.from.title}>)` : ""}`;
      const tgt = toArg ? `a premise of <${r.to.title}> (${targets.map((t) => `[${t}]`).join(", ")})` : `[${r.to.title}]`;
      const scope = c2c ? "any argument file" : `the files of ${[...new Set(baseFiles.flatMap((f) => named.get(f) ?? []))].map((a) => `<${a}>`).join(", ")}`;
      const claim = kind === "support" ? `${src} entails ${tgt}`
        : kind === "attack" ? `${src} and ${tgt} are not both true` : `exactly one of ${src} and ${tgt} is true`;
      let message = `${kind} edge ${name}${line ? ` (line ${line})` : ""} is not grounded: the relations declared in ${scope} do not imply that ${claim}`;
      const hit = wider.map((f) => f()).find((x) => x.ok);
      if (hit) {
        const outside = shown(hit.core.filter((n) => !baseFiles.includes(constraints.find((c) => c.name === n)!.r.file)));
        message += `; it follows with ${outside.join(", ")}: declare ${outside.length > 1 ? "these" : "it"} in the argument file of ${toArg ? `<${r.to.title}>` : `<${r.from.title}>`}${fromArg && toArg ? ` or <${r.from.title}>` : ""}`;
      }
      const how = kind === "support" ? "entails" : "is incompatible with";
      const inB = splitB.find((x) => x.f().ok);
      const inA = splitA.find((x) => x.f().ok);
      if (inB) message += `; [${S}] ${how} [${inB.i}], an intermediate conclusion of <${r.to.title}>: split <${r.to.title}> after [${inB.i}] and target the second part, which has it as a premise`;
      else if (inA) message += `; [${inA.i}], an intermediate conclusion of <${r.from.title}>, ${how} [${inA.t}]: split <${r.from.title}> after [${inA.i}] and let the first part be the source`;
      const untitled = [S, ...targets].filter((t) => UNTITLED.test(t));
      if (untitled.length) message += `; ${untitled.map((t) => `[${t}]`).join(", ")} has no title, so no declared logical relation can reach it: give it one, then declare a relation that holds`;
      return { id: "alignment.ungrounded", file: mapFile, severity: "error", message };
    } });
  }

  const results: Result[] = [];
  if (verdicts.length) {
    await ensureZ3();
    const out = await z3.checkNamed(
      [...[...atoms.values()].map((a) => `(declare-const ${a.name} Bool)`), ...all.map((f) => `(declare-const ${f} Bool)`)],
      constraints.map(({ name, formula }) => ({ name, formula })),
      queries,
    );
    answers = out.queries;
    const skip = (why: string) => {
      for (const v of verdicts) v.edge.status = "skipped";
      results.push({ id: "alignment.grounding-skipped", file: mapFile, severity: "info",
        message: `grounding not checked: ${why}; fix this first (\`just reconstruction-validate\`)` });
    };
    if (out.base.status !== "sat" || consistent()?.status === "unknown") skip("Z3 could not decide the declared relations");
    else if (consistent()?.status === "unsat") skip(`the relations declared in argument files are inconsistent: ${shown(consistent()!.core).join("; ")}`);
    else {
      const defects = used.flatMap((a, i) => {
        const [asTrue, asFalse] = forced[i].map((q) => q());
        return [...(asFalse?.status === "unsat" ? [`${a.label} is logically true (${shown(asFalse.core).join("; ")})`] : []),
          ...(asTrue?.status === "unsat" ? [`${a.label} is logically false (${shown(asTrue.core).join("; ")})`] : [])];
      });
      if (defects.length) skip(`the relations declared in argument files force statements: ${defects.join("; ")}`);
      else for (const v of verdicts) {
        const res = v.check();
        v.edge.status = res.id === "alignment.grounded" ? "grounded" : "ungrounded";
        results.push(res);
      }
    }
  }
  if (unchecked) results.push({ id: "alignment.relations-unchecked", file: mapFile, severity: "info",
    message: `${unchecked} relation(s) involve unreconstructed arguments, claims not yet in any argument file, or undercuts; grounding not checked` });
  return { results, edges };
}

const SUPPORT = ["support", "entails"], ATTACK = ["attack", "undercut", "contrary", "contradictory"], SYMMETRIC = ["contrary", "contradictory"];

/**
 * Map edges against annotated relations: an annotated `supports`/`attacks` between two
 * labelled spans should appear in map.argdown as an edge of that kind and direction
 * between their nodes. An attack on a supporter of the target counts (`a -> X`, `X +> b`), and
 * so does a path through a claim node: `a +> [I] -> b` for an attack, `a +> [I] +> b` for a support.
 */
export async function edgeDirections(spans: Map<string, Spans | null>, p: Paths): Promise<Result[]> {
  const mapFile = join(p.entrypoint.replace(/main\.argdown$/, ""), "map.argdown");
  if (!existsSync(mapFile)) return [];
  const edges = ((await loadArgdown(mapFile)).relations ?? []).map((r: any) => ({ type: r.relationType as string, from: r.from?.title,
    to: r.to?.title, toClaim: r.to?.type === "equivalence-class" }));
  const has = (types: string[], a: string, b: string) => edges.some((e: any) => types.includes(e.type) &&
    ((e.from === a && e.to === b) || (SYMMETRIC.includes(e.type) && e.from === b && e.to === a)));
  // a +> [I], then [I] -> b (attack) or [I] +> b (support): the relation runs through a claim node.
  const viaClaim = (types: string[], a: string, b: string) => edges.some((e: any) => SUPPORT.includes(e.type) &&
    e.from === a && e.toClaim && e.to !== a && e.to !== b && has(types, e.to, b));
  const results: Result[] = [];
  for (const [file, byId] of spans) {
    for (const [id, span] of byId ?? []) {
      for (const [rel, kinds, other] of [["supports", SUPPORT, ATTACK], ["attacks", ATTACK, SUPPORT]] as const) {
        for (const target of span[rel]) {
          const pairs = span.labels.flatMap((a) => (byId!.get(target)?.labels ?? []).map((b) => [a, b] as const));
          if (!pairs.length) continue;
          const match = pairs.some(([a, b]) => has(kinds, a, b) || viaClaim(rel === "supports" ? SUPPORT : ["attack", ...SYMMETRIC], a, b) ||
            (rel === "attacks" && edges.some((e: any) => SUPPORT.includes(e.type) && e.to === b && has(ATTACK, a, e.from))));
          if (match) continue;
          const wrong = pairs.flatMap(([a, b]) => edges.filter((e: any) => (e.from === a && e.to === b && other.includes(e.type)) ||
            (e.from === b && e.to === a && [...kinds, ...other].includes(e.type) && !SYMMETRIC.includes(e.type))));
          const ann = `${id} ${rel} ${target}`;
          if (wrong.length) results.push({ id: "alignment.edge-mismatch", file, line: span.line, severity: "error",
            message: `${ann}, but map.argdown has ${wrong.map((e: any) => `${e.type} ${e.from} -> ${e.to}`).join("; ")}: the edge points the other way or has the other kind` });
          else results.push({ id: "alignment.edge-missing", file, line: span.line, severity: "warning",
            message: `${ann}, but map.argdown has no ${rel === "supports" ? "support" : "attack"} edge from ${[...new Set(pairs.map(([a]) => `'${a}'`))].join("/")} to ${[...new Set(pairs.map(([, b]) => `'${b}'`))].join("/")}` });
        }
      }
    }
  }
  return results;
}

const loadModel = (p: Paths) => {
  if (!existsSync(p.entrypoint)) throw new UsageError(`entrypoint not found: ${p.entrypoint}`);
  return loadArgdown(p.entrypoint);
};

export const commands: Record<string, Command> = {
  "alignment validate": {
    usage: "alignment validate",
    help: "Check annotation_ids and labels are consistent, symmetric and kind-correct, map edges match annotated relations and are grounded (Z3)",
    async run({ paths }) {
      const model = await loadModel(paths);
      const results: Result[] = [];
      const add = (id: string, file: string, message: string, severity: Result["severity"] = "error") =>
        results.push({ id: `alignment.${id}`, file, severity, message });
      const syntax = (model.exceptions ?? []) as Error[];
      if (syntax.length) {
        const message = syntax.map((e) => e.message).join("; ");
        results.push({ id: "argdown.syntax", file: paths.entrypoint, severity: "error", message });
        return report("alignment", "validate", results);
      }

      const titles = nodes(model);
      // Annotation files: everything in annotations/, plus files referenced from Argdown (loaded on demand).
      const spans = new Map<string, Spans | null>();
      const load = (f: string) => {
        if (!spans.has(f)) {
          spans.set(f, spansOf(f, paths));
          if (!spans.get(f)) add("bad-annotation", f, "does not resolve (see annotation-validate); cannot check alignment");
        }
      };
      listFiles(paths.annotations, ".yml").forEach(load);

      // Argdown -> annotations: referenced files and ids exist; the span labels the node back.
      for (const [title, node] of [...titles.argument, ...titles.claim]) {
        for (const [file, ids] of Object.entries(node.ids)) {
          if (!existsSync(file)) {
            add("missing-file", paths.entrypoint, `${node.kind} <${title}>: annotation_ids references '${file}', which does not exist`);
            continue;
          }
          load(file);
          for (const id of ids) {
            const span = spans.get(file)?.get(id);
            if (!span) {
              if (spans.get(file)) add("missing-id", paths.entrypoint, `${node.kind} <${title}>: ID '${id}' not found in ${file}`);
            } else if (!span.labels.includes(title)) {
              add("asymmetric", paths.entrypoint, `${node.kind} <${title}> references ${file}#${id}, but that span's labels ${JSON.stringify(span.labels)} do not include '${title}'`);
            }
          }
        }
      }

      // Annotations -> Argdown: labels name nodes of the right kind, which list the span back.
      const collisions = new Map<string, string[]>(); // label titling both an argument and a claim -> spans using it
      for (const [file, byId] of spans) {
        for (const [id, span] of byId ?? []) {
          for (const label of span.labels) {
            const node = titles[span.kind].get(label);
            const other = titles[span.kind === "argument" ? "claim" : "argument"].get(label);
            if (node && other) collisions.set(label, [...(collisions.get(label) ?? []), `${file}#${id}`]);
            if (!node && !other) add("unknown-label", file, `${id}: label '${label}' names no Argdown node`);
            else if (!node) {
              add("kind-mismatch", file, `${id}: ${span.kind} carries label '${label}', but '${label}' is an Argdown ${other!.kind} node`);
            } else if (!node.ids[file]?.includes(id)) {
              add("asymmetric", file, `${id} is labelled '${label}', but Argdown node <${label}> does not list '${id}' in annotation_ids for that file`);
            }
          }
        }
      }
      for (const [title, used] of collisions) {
        add("title-collision", paths.entrypoint, `'${title}' titles both argument <${title}> and claim [${title}], and is used as a label (${used.join(", ")}): ` +
          "labels and map edges cannot tell the two apart; rename one of the nodes, and every label and annotation_ids entry for it");
      }

      results.push(...(await edgeDirections(spans, paths)));
      results.push(...(await grounding(paths)));
      return report("alignment", "validate", results);
    },
  },

  "alignment stats": {
    usage: "alignment stats",
    help: "Share of Argdown nodes with annotation_ids and of annotation spans with labels",
    async run({ paths }) {
      const model = await loadModel(paths);
      const ratio = (n: number, of: number) => ({ count: n, of, ratio: of ? n / of : 0 });
      const linked = (items: any[]) =>
        items.filter((n) => Object.keys(n.data?.annotation_ids ?? {}).length > 0).length;
      const spans = listFiles(paths.annotations, ".yml").flatMap((f) => [...(spansOf(f, paths)?.values() ?? [])]);
      return report("alignment", "stats", [], {
        arguments: ratio(linked(Object.values(model.arguments)), Object.keys(model.arguments).length),
        claims: ratio(linked(claims(model).map(([, n]) => n)), claims(model).length),
        spans: ratio(spans.filter((s) => s.labels.length > 0).length, spans.length),
      });
    },
  },
};
