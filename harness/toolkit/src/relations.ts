/**
 * Global test of declared relations and inferences (RFC 0005 §5.5): one Boolean
 * atom per statement title, one named constraint per statement relation and per
 * inference, checked for coherence and for logically true or false statements
 * in one Z3 call.
 */
import type { Result } from "./core/diagnostics.ts";
import { loadArgdown } from "./core/project.ts";
import type { Z3Service } from "./lib/z3-service.ts";

interface Constraint {
  name: string;
  formula: string;
  file: string;
  line?: number;
  text: string;
}

const UNTITLED = /^Untitled \d+$/;
export const RELATIONS: Record<string, (a: string, b: string) => string> = {
  contradictory: (a, b) => `(xor ${a} ${b})`,
  attack: (a, b) => `(not (and ${a} ${b}))`,
  support: (a, b) => `(=> ${a} ${b})`,
};
export const OPERATORS: Record<string, string> = { contradictory: "><", attack: "->", support: "+>" };

/** Runs the global test over the map file and all argument files, each loaded on its own. */
export async function globalTest(files: string[], z3: Z3Service): Promise<Result[]> {
  const atoms = new Map<string, { name: string; label: string }>(); // key -> SMT name and display label
  const constraints: Constraint[] = [];

  for (const file of files) {
    const model = await loadArgdown(file);
    if ((model.exceptions ?? []).length > 0) continue; // reported by the per-file checks

    const atom = (title: string): string => {
      const untitled = UNTITLED.test(title);
      const key = untitled ? `${file}\0${title}` : title;
      let a = atoms.get(key);
      if (!a) {
        a = { name: `s${atoms.size}`, label: untitled ? `[${title}] in ${file}` : `[${title}]` };
        atoms.set(key, a);
      }
      return a.name;
    };
    const shown = (title: string) => `[${title}]`;
    const add = (formula: string, line: number | undefined, text: string) =>
      constraints.push({ name: `c${constraints.length}`, formula, file, line, text });

    for (const r of model.relations ?? []) {
      const build = RELATIONS[r.relationType];
      if (!build || r.from?.type !== "equivalence-class" || r.to?.type !== "equivalence-class") continue;
      add(build(atom(r.from.title), atom(r.to.title)), r.occurrences?.[0]?.startLine,
        `${shown(r.from.title)} ${OPERATORS[r.relationType]} ${shown(r.to.title)}`);
    }

    for (const [argTitle, arg] of Object.entries<any>(model.arguments ?? {})) {
      const pcs: any[] = arg.pcs ?? [];
      for (const [i, c] of pcs.entries()) {
        const from = c.inference?.data?.from;
        if (!c.inference || !Array.isArray(from)) continue;
        // `from` holds 1-based labels of PCS statements, as in the validity and tree checks
        const premises = from.map((n: number) => ({ n, s: pcs[n - 1] })).filter((p) => p.s);
        if (premises.length === 0) continue;
        const ps = premises.map((p) => atom(p.s.title));
        const label = (n: number, s: any) => `(${n})${UNTITLED.test(s.title) ? "" : ` ${shown(s.title)}`}`;
        add(`(=> ${ps.length === 1 ? ps[0] : `(and ${ps.join(" ")})`} ${atom(c.title)})`, c.startLine,
          `<${arg.title ?? argTitle}> ${label(i + 1, c)} from ${premises.map((p) => label(p.n, p.s)).join(", ")}`);
      }
    }
  }
  if (constraints.length === 0) return [];

  // Only atoms that occur in some constraint exist; every atom is queried both ways.
  const used = [...atoms.values()];
  const { base, queries } = await z3.checkNamed(
    used.map((a) => `(declare-const ${a.name} Bool)`),
    constraints.map((c) => ({ name: c.name, formula: c.formula })),
    used.flatMap((a) => [[a.name], [`(not ${a.name})`]]),
  );

  const core = (names: string[] = []) =>
    constraints.filter((c) => names.includes(c.name)).map((c) => `${c.text} (${c.file}${c.line ? `:${c.line}` : ""})`).join("; ");
  const first = (names: string[] = []) => constraints.find((c) => names.includes(c.name)) ?? constraints[0];
  const at = (names?: string[]) => ({ file: first(names).file, line: first(names).line });

  if (base.status === "unsat") {
    return [{ id: "reconstruction.relations-inconsistent", ...at(base.core), severity: "error",
      message: `declared relations and inferences are jointly inconsistent: ${core(base.core)}` }];
  }
  if (base.status === "unknown") {
    return [{ id: "reconstruction.relations-unknown", file: files[0], severity: "warning", message: "global test undecided" }];
  }
  const results: Result[] = [];
  used.forEach((a, i) => {
    for (const [k, truth] of [["false", queries[2 * i]], ["true", queries[2 * i + 1]]] as const) {
      if (truth?.status !== "unsat") continue;
      results.push({ id: "reconstruction.statement-forced", ...at(truth.core), severity: "warning",
        message: `${a.label} is logically ${k} given the declared relations and inferences: ${core(truth.core)}` });
    }
  });
  return results;
}
