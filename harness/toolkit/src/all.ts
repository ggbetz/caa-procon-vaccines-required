/**
 * `caa all`: a function over every artifact — `lint`, `validate` (lint +
 * validate checks), `stats` (merged statistics) and `evaluate` (the attribute
 * view of method/attributes.yaml).
 */
import { readFileSync } from "node:fs";
import yaml from "js-yaml";
import { report, UsageError, type Report, type Result } from "./core/diagnostics.ts";
import type { Args, Command } from "./core/project.ts";
import * as modules from "./modules.ts";

/** Every lint and validate check, in the order `all validate` runs them. */
export const CHECKS = [
  "corpus lint", "synopsis lint", "spec lint", "spec validate",
  "annotation lint", "annotation validate", "map lint", "map validate",
  "reconstruction lint", "reconstruction validate", "formalization lint", "formalization validate",
  "alignment validate",
];
const LINTS = CHECKS.filter((c) => c.endsWith(" lint"));
export const STATS = ["corpus stats", "annotation stats", "map stats", "alignment stats"];

interface Attribute {
  id: string;
  name: string;
  checks?: string[];
  stats?: string[];
  judgment?: Record<string, string[]>;
}
export const attributes = (): Attribute[] => (yaml.load(readFileSync("method/attributes.yaml", "utf8")) as any).attributes;

// Resolved at run time: modules.ts also exports this module.
const command = (name: string): Command => Object.assign({}, ...Object.values(modules).map((m) => m.commands))[name];

/** Runs `names`; a check that cannot run (UsageError, e.g. no reconstructions yet) becomes an error result. */
export async function runAll(names: string[], args: Args): Promise<Record<string, Report>> {
  const reports: Record<string, Report> = {};
  for (const name of names) {
    try {
      reports[name] = await command(name).run({ ...args, positionals: [] });
    } catch (e) {
      if (!(e instanceof UsageError)) throw e;
      const [artifact, check] = name.split(" ");
      reports[name] = report(artifact, check, [{ id: "check.unavailable", file: args.paths.root, severity: "error", message: e.message }]);
    }
  }
  return reports;
}

/** `all validate` from the reports of every check. */
export function validateReport(reports: Record<string, Report>): Report {
  const checks = Object.fromEntries(CHECKS.map((n) => [n, reports[n].passed ? "passed" : "FAILED"]));
  return report("all", "validate", CHECKS.flatMap((n) => reports[n].results), { checks });
}

/** `all stats` from the reports of every stats command. */
export function statsReport(reports: Record<string, Report>): Report {
  return report("all", "stats", [], Object.fromEntries(STATS.map((n) => [n.split(" ")[0], reports[n].stats])));
}

/** `all evaluate` from the reports of every check and stats command. */
export function evaluateReport(reports: Record<string, Report>, root: string): Report {
  const results: Result[] = [];
  const stats: Record<string, unknown> = {};
  let open = 0;
  for (const a of attributes()) {
    for (const c of a.checks ?? []) results.push(...reports[c].results.map((r) => ({ ...r, attribute: a.id })));
    for (const [artifact, questions] of Object.entries(a.judgment ?? {})) {
      for (const q of questions) results.push({ id: `judgment.${artifact}`, file: root, severity: "info", message: q, attribute: a.id });
      open += questions.length;
    }
    stats[a.id] = {
      name: a.name,
      ...(a.checks && { checks: Object.fromEntries(a.checks.map((c) => [c, reports[c].passed ? "passed" : "FAILED"])) }),
      ...(a.stats && { stats: Object.fromEntries(a.stats.map((s) => [s, reports[s].stats])) }),
    };
  }
  stats.judgment = { open };
  return { ...report("all", "evaluate", results, stats), note: `${open} judgment questions open, answered by review` };
}

export const commands: Record<string, Command> = {
  "all lint": {
    usage: "all lint",
    help: "Run every lint check (well-formedness); stats list each check's outcome",
    async run(args) {
      const reports = await runAll(LINTS, args);
      const checks = Object.fromEntries(Object.entries(reports).map(([n, r]) => [n, r.passed ? "passed" : "FAILED"]));
      return report("all", "lint", Object.values(reports).flatMap((r) => r.results), { checks });
    },
  },

  "all validate": {
    usage: "all validate",
    help: "Run every lint and validate check (formalization coverage per spec); stats list each check's outcome",
    async run(args) {
      return validateReport(await runAll(CHECKS, args));
    },
  },

  "all stats": {
    usage: "all stats",
    help: "Merged statistics: corpus, annotation, map, alignment",
    async run(args) {
      return statsReport(await runAll(STATS, args));
    },
  },

  "all evaluate": {
    usage: "all evaluate",
    help: "Attribute view (method/attributes.yaml): check outcomes and stats per attribute A–E, plus judgment questions, answered by review",
    async run(args) {
      return evaluateReport(await runAll([...CHECKS, ...STATS], args), args.paths.root);
    },
  },
};
