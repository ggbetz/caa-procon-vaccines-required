/**
 * The project's model config (RFC 0013): models.local.yaml (gitignored, the
 * user's own) if it exists, else models.yaml. The schema is linted by
 * `make -C harness/adapters lint`; the toolkit reads only what it needs.
 */
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import yaml from "js-yaml";

export interface ModelConfig {
  default?: string;
  roles?: Record<string, string> | null;
  screening?: string;
  providers?: Record<string, {
    api?: "chat" | "systemone";
    base_url?: string;
    api_key?: string;
    concurrency?: number;
    models?: Record<string, { model_id?: string; revision?: string } | null>;
  }>;
}

/** models.local.yaml if it exists, else models.yaml (repository root); `CAA_MODELS_FILE` overrides both (tests). */
export function modelsFile(): string {
  if (process.env.CAA_MODELS_FILE) return process.env.CAA_MODELS_FILE;
  const local = fileURLToPath(new URL("../../../../models.local.yaml", import.meta.url));
  return existsSync(local) ? local : fileURLToPath(new URL("../../../../models.yaml", import.meta.url));
}

/** Parses a model config; throws on invalid YAML. */
export function loadModelConfig(file = modelsFile()): ModelConfig {
  return (yaml.load(readFileSync(file, "utf8")) ?? {}) as ModelConfig;
}

/** `${VAR}` in an api_key, filled from the environment. */
export const expandKey = (s: string) => s.replace(/\$\{(\w+)\}/g, (_, v) => process.env[v] ?? "");
