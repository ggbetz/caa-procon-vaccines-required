/** `caa env doctor`: verify the toolchain required by RFC 0004 §4. */
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { basename } from "node:path";
import { fileURLToPath } from "node:url";
import { report, type Result } from "./core/diagnostics.ts";
import { loadModelConfig, modelsFile, type ModelConfig } from "./core/models.ts";
import type { Command } from "./core/project.ts";

/** External tools: name, version flag, minimum major[.minor] (undefined: presence is enough). */
const TOOLS: [string, string, [number, number]?][] = [
  ["z3", "--version", [4, 12]],
  ["xmllint", "--version"],
  ["cue", "version"],
  ["just", "--version"],
  ["uv", "--version"],
  ["git", "--version"],
];

const older = (v: number[], min: number[]) => v[0] < min[0] || (v[0] === min[0] && v[1] < min[1]);

export const commands: Record<string, Command> = {
  "env doctor": {
    usage: "env doctor",
    help: "Show the template version; check that node, z3, xmllint, cue, just, uv, git and toolkit dependencies (incl. qmd) are available, and that the API keys of the models in use are set",
    run() {
      const results: Result[] = [];
      const versions: Record<string, string> = {};
      const template = fileURLToPath(new URL("../../../VERSION", import.meta.url)); // the template release this project started from
      if (existsSync(template)) versions.template = readFileSync(template, "utf8").trim();
      const error = (id: string, message: string) => results.push({ id: `doctor.${id}`, file: id, severity: "error", message });

      const node = process.versions.node;
      versions.node = node;
      if (Number(node.split(".")[0]) < 22) error("node", `node ${node} found, need >= 22`);

      for (const [name, flag, min] of TOOLS) {
        const p = spawnSync(name, [flag], { encoding: "utf8" });
        if (p.error) {
          error(name, `${name} not found on PATH`);
          continue;
        }
        const v = (p.stdout + p.stderr).match(/\d+(\.\d+)+/)?.[0] ?? "unknown";
        versions[name] = v;
        if (min && older(v.split(".").map(Number), min)) error(name, `${name} ${v} found, need >= ${min.join(".")}`);
      }

      if (!existsSync(fileURLToPath(new URL("../node_modules", import.meta.url)))) {
        error("node_modules", "harness/toolkit/node_modules missing (run `npm ci` in harness/toolkit/)");
      } else {
        // qmd (search-* recipes, RFC 0008 §7): the package and its native SQLite binding.
        const qmd = fileURLToPath(new URL("../node_modules/@tobilu/qmd/package.json", import.meta.url));
        try {
          versions.qmd = JSON.parse(readFileSync(qmd, "utf8")).version;
          const Database = createRequire(qmd)("better-sqlite3");
          new Database(":memory:").close();
        } catch (e) {
          error("qmd", `@tobilu/qmd not usable (run \`just env-setup\`): ${(e as Error).message.split("\n")[0]}`);
        }
      }
      results.push(...apiKeys());
      return report("env", "doctor", results, versions);
    },
  },
};

/**
 * API keys (RFC 0013): every provider that the model config in use
 * (models.local.yaml if present, else models.yaml) uses (`default`, `roles`,
 * `screening`) needs its `${VAR}` set in the environment (.env via devbox). Warnings: the
 * checks run without keys, the agents don't.
 */
export function apiKeys(file = modelsFile()): Result[] {
  const name = basename(file);
  if (!existsSync(file)) return [{ id: "doctor.models", file: name, severity: "error", message: `${name} missing (RFC 0013)` }];
  let config: ModelConfig;
  try {
    config = loadModelConfig(file);
  } catch (e) {
    return [{ id: "doctor.models", file: name, severity: "error", message: `not valid YAML: ${(e as Error).message.split("\n")[0]}` }];
  }
  const used = new Set([config.default, ...Object.values(config.roles ?? {}), config.screening].filter(Boolean).map((m) => m!.split("/")[0]));
  const results: Result[] = [];
  for (const provider of used) {
    for (const [, v] of (config.providers?.[provider]?.api_key ?? "").matchAll(/\$\{(\w+)\}/g)) {
      if (!process.env[v]) {
        results.push({ id: "doctor.api-key", file: ".env", severity: "warning", message: `${v} is empty: provider ${provider} (${name}) needs it; fill in .env, then restart devbox shell` });
      }
    }
  }
  return results;
}
