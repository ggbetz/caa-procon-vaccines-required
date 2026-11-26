/** Synopsis commands: `lint` (optional, free-form; checks only the skeleton sections). */
import { existsSync, readFileSync } from "node:fs";
import { report, type Result } from "./core/diagnostics.ts";
import type { Args, Command } from "./core/project.ts";

const SECTIONS = ["Central thesis", "Argumentative outline"];

function lint({ paths }: Args) {
  const file = paths.synopsis;
  if (!existsSync(file)) return report("synopsis", "lint", [{ id: "synopsis.missing", file, severity: "info", message: "no synopsis (optional)" }]);
  const text = readFileSync(file, "utf8");
  if (!text.trim()) return report("synopsis", "lint", [{ id: "synopsis.empty", file, severity: "error", message: "synopsis is empty" }]);
  const headings = text.split("\n").map((l) => /^#{1,6}\s+(?:\d+[.)]\s*)?(.*?)\s*$/.exec(l)?.[1].toLowerCase()).filter((h) => h !== undefined);
  const results: Result[] = SECTIONS.filter((s) => !headings.some((h) => h!.startsWith(s.toLowerCase()))).map((s) => ({
    id: "synopsis.section", file, severity: "warning", message: `no heading for "${s}"`,
  }));
  return report("synopsis", "lint", results);
}

export const commands: Record<string, Command> = {
  "synopsis lint": { usage: "synopsis lint", help: "check the optional synopsis for its skeleton sections", run: lint },
};
