/**
 * Loads the neutral agent definitions (RFC 0004 §10): harness/agents/manifest.yaml,
 * the role prompts harness/agents/roles/<role>.md and the skills harness/skills/<name>/SKILL.md;
 * and the project's model config models.yaml, or models.local.yaml if present (RFC 0013).
 * Shared by lint.ts and the framework adapters' generators.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import yaml from "js-yaml";
import { z } from "zod";

export const ROOT = join(import.meta.dirname, "../..");

const name = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);

const Role = z.strictObject({
  description: z.string().min(1),
  mode: z.enum(["primary", "subagent"]),
  read: z.array(z.string()),
  write: z.array(z.string()),
  recipes: z.array(z.string()),
  skills: z.array(name),
  delegates_to: z.array(name).default([]),
  mcp: z.array(z.string()).default([]),
  web: z.boolean().default(false),
  question: z.boolean().default(false),
  todo: z.boolean().default(false),
});

const Manifest = z.strictObject({
  principal: z.array(z.string()).default([]), // recipe grants only the principal uses
  mcp: z.record(z.string(), z.union([
    z.strictObject({ url: z.url() }),
    z.strictObject({ command: z.array(z.string()).min(1) }),
  ])),
  roles: z.record(name, Role),
});

/**
 * models.yaml (RFC 0013): project-owned; model references are `<provider>/<model>`.
 * `api: chat` providers serve the agents; `api: systemone` providers serve the
 * decision model of the screens (`screening`, RFC 0012) and are never given to agents.
 */
const Models = z.strictObject({
  default: z.string(),
  roles: z.record(name, z.string()).nullish().transform((r) => r ?? {}),
  screening: z.string().optional(), // model reference of the decision model; absent: no screens
  providers: z.record(name, z.strictObject({
    name: z.string(),
    api: z.enum(["chat", "systemone"]).default("chat"),
    base_url: z.url(),
    api_key: z.string().optional(), // `${VAR}` = variable in .env; required for chat providers (lint)
    headers: z.record(z.string(), z.string()).optional(), // extra request headers, e.g. X-HF-Bill-To
    concurrency: z.number().int().positive().optional(), // systemone: requests in flight (default 8)
    models: z.record(z.string(), z.strictObject({
      model_id: z.string().optional(), // ID sent to the provider; default: the key (a key can thus name a variant of a model)
      revision: z.string().optional(), // systemone: model revision, part of the screen cache key
      context: z.number().optional(),
      output: z.number().optional(),
      vision: z.boolean().default(false), // accepts image input (e.g. `just map-export` PNGs)
      temperature: z.number().optional(), // default: the provider's
      parallel_tool_calls: z.boolean().optional(), // default: the provider's
      reasoning_effort: z.enum(["low", "medium", "high"]).optional(), // default: the provider's
    })),
  })),
});

export type Manifest = z.infer<typeof Manifest>;
export type Models = z.infer<typeof Models>;
export type Role = z.infer<typeof Role>;

export interface Skill {
  dir: string; // folder name under harness/skills/
  frontmatter: Record<string, unknown>;
  body: string;
}

/** Parses harness/agents/manifest.yaml; throws a readable error if it does not match the schema. */
export function loadManifest(file = join(ROOT, "harness/agents/manifest.yaml")): Manifest {
  const parsed = Manifest.safeParse(yaml.load(readFileSync(file, "utf8")));
  if (!parsed.success) throw new Error(`${file}: ${z.prettifyError(parsed.error)}`);
  return parsed.data;
}

/** The model config in use: models.local.yaml (gitignored, the user's own) if it exists, else models.yaml. */
export function modelsFile(root = ROOT): string {
  const local = join(root, "models.local.yaml");
  return existsSync(local) ? local : join(root, "models.yaml");
}

/** Parses a model config (default: the one in use); throws a readable error if it does not match the schema. */
export function loadModels(file = modelsFile()): Models {
  const parsed = Models.safeParse(yaml.load(readFileSync(file, "utf8")));
  if (!parsed.success) throw new Error(`${file}: ${z.prettifyError(parsed.error)}`);
  return parsed.data;
}

/** The model reference a role runs on: its own in models.yaml `roles`, else `default`. */
export function roleModel(models: Models, role: string): string {
  return models.roles[role] ?? models.default;
}

/** Every declared model of providers with API `api` as `<provider>/<model>`. */
export function declaredModels(models: Models, api: "chat" | "systemone" = "chat"): string[] {
  return Object.entries(models.providers).filter(([, v]) => v.api === api).flatMap(([p, v]) => Object.keys(v.models).map((m) => `${p}/${m}`));
}

/** The providers that serve agents (`api: chat`). */
export function chatProviders(models: Models): Models["providers"] {
  return Object.fromEntries(Object.entries(models.providers).filter(([, v]) => v.api === "chat"));
}

/** The prompt body of a role (harness/agents/roles/<role>.md). */
export function rolePrompt(role: string): string {
  return readFileSync(join(ROOT, "harness/agents/roles", `${role}.md`), "utf8");
}

/**
 * Placeholders in role prompts, filled in from the manifest so the prompt
 * cannot drift from the grants:
 * - `{{skills:ROLE}}`: ROLE's skills, as a list of code spans
 * - `{{permissions}}`: "Who may run what", a table of the recipes of the role
 *   itself, of its delegates and of the principal
 */
const PLACEHOLDER = /\{\{([^}]*)\}\}/g;

export function expandPrompt(text: string, manifest: Manifest, self: string): string {
  return text.replace(PLACEHOLDER, (all, key: string) => {
    const skills = /^skills:([a-z0-9-]+)$/.exec(key);
    if (skills) {
      const role = manifest.roles[skills[1]];
      if (!role) throw new Error(`${all}: no role ${skills[1]} in the manifest`);
      return codes(role.skills);
    }
    if (key === "permissions") return permissionsTable(manifest, self);
    throw new Error(`${all}: unknown placeholder (known: {{skills:ROLE}}, {{permissions}})`);
  });
}

const codes = (xs: string[]) => xs.map((x) => `\`${x}\``).join(", ");

function permissionsTable(manifest: Manifest, self: string): string {
  const role = manifest.roles[self];
  if (!role) throw new Error(`{{permissions}}: no role ${self} in the manifest`);
  const rows = [
    `| ${self} (you) | ${codes(role.recipes)} |`,
    ...role.delegates_to.filter((d) => d !== self).map((d) => `| ${d} | ${codes(manifest.roles[d]?.recipes ?? [])} |`),
    ...(manifest.principal.length ? [`| principal only | ${codes(manifest.principal)} |`] : []),
  ];
  return [
    "### Who may run what",
    "",
    `Generated from \`harness/agents/manifest.yaml\`. Each role runs exactly these recipes; \`*\` matches any characters. Every role also has ${codes(SEARCH_RECIPES)} for the paths it may read, and a role that writes has \`${DELETE_RECIPE}\` for the paths it may write.`,
    "",
    "| Role | Recipes |",
    "|---|---|",
    ...rows,
  ].join("\n");
}

/** All harness/skills/<dir>/SKILL.md, split into YAML front matter and body. */
export function loadSkills(dir = join(ROOT, "harness/skills")): Skill[] {
  return readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => {
      const file = join(dir, d.name, "SKILL.md");
      const text = existsSync(file) ? readFileSync(file, "utf8") : "";
      const m = /^---\n([\s\S]*?)\n---\n?/.exec(text);
      return { dir: d.name, frontmatter: (m && (yaml.load(m[1]) as any)) || {}, body: text.slice(m?.[0].length ?? 0) };
    })
    .sort((a, b) => a.dir.localeCompare(b.dir));
}

/** Recipe names from `just --list`. */
export function listRecipes(): string[] {
  const listing = execFileSync("just", ["--list", "--unsorted"], { cwd: ROOT, encoding: "utf8" });
  return [...listing.matchAll(/^\s+([a-z][\w-]*)/gm)].map((m) => m[1]).filter((r) => r !== "default");
}

/** Recipe name → description and arguments, from the justfile doc comments. */
export function recipeDocs(): Record<string, { what: string; args: string }> {
  const dump: Record<string, { doc: string | null }> = JSON.parse(
    execFileSync("just", ["--dump", "--dump-format", "json"], { cwd: ROOT, encoding: "utf8" }),
  ).recipes;
  // The doc comment ends with the arguments, e.g. "… [FILE...] [--force]" or "… ARG".
  return Object.fromEntries(Object.entries(dump).map(([r, { doc }]) => {
    const [, what, args] = /^(.*?)((?:\s+(?:\[[^\]]*\]|[A-Z][A-Z.]*))*)$/.exec(doc ?? "")!;
    return [r, { what, args: args.trim() }];
  }));
}

/** Recipe-name glob (`*` = any characters) as a RegExp. */
export function recipePattern(glob: string): RegExp {
  return new RegExp(`^${glob.split("*").map((s) => s.replace(/[.+?^${}()|[\]\\-]/g, "\\$&")).join(".*")}$`);
}

/**
 * Deleting is part of `write` (§10). Frameworks whose edit tools cannot delete
 * grant this recipe instead, restricted to the role's write paths.
 */
export const DELETE_RECIPE = "file-delete";
/** Search recipes, implied by `read` and granted per read path (frameworks whose search tools cannot be scoped). */
export const SEARCH_RECIPES = ["file-grep", "file-glob"];
/** Recipes granted per path (write or read paths), never by name alone. */
export const PATH_RECIPES = [DELETE_RECIPE, ...SEARCH_RECIPES];

/** Recipe grants of a role, including the delete recipe implied by `write` and the search recipes implied by `read`. */
export function grants(role: Role): string[] {
  return [...role.recipes, ...(role.write.length ? [DELETE_RECIPE] : []), ...(role.read.length ? SEARCH_RECIPES : [])];
}

/** Whether recipe-name globs allow running `recipe`. Grants are per recipe, never per flag. */
export function allows(grants: string[], recipe: string): boolean {
  return grants.some((g) => recipePattern(g).test(recipe));
}

/** Run logs (RFC 0014 §3): no role may read or write runs/ or run the exporter. */
export const RUNS_DIR = "runs/";
export const RUN_LOG_RECIPE = "run-log";

/** Grants of roles that reach runs/: paths that are, contain or lie under it, and grants of the run-log recipe. */
export function runsGrants(manifest: Manifest): string[] {
  const reaches = (p: string) => {
    const dir = p.replace(/^\.\//, "");
    return dir === "" || dir === "." || dir === "/" || dir === "runs" || dir.startsWith(RUNS_DIR) || (dir.endsWith("/") && RUNS_DIR.startsWith(dir));
  };
  return Object.entries(manifest.roles).flatMap(([id, role]) => [
    ...role.read.filter(reaches).map((p) => `${id}: read ${p}`),
    ...role.write.filter(reaches).map((p) => `${id}: write ${p}`),
    ...role.recipes.filter((g) => recipePattern(g).test(RUN_LOG_RECIPE)).map((g) => `${id}: recipes ${g}`),
  ]);
}

export const SHOWCASE_PATHS = ["showcase.yaml", "showcase/", "showcase.tar.gz"];
export const SHOWCASE_RECIPE = "showcase-export";

/** Grants that reach showcase.yaml, the bundle or its export (RFC 0015 §3): none may exist. */
export function showcaseGrants(manifest: Manifest): string[] {
  const reaches = (p: string) => {
    const path = p.replace(/^\.\//, "");
    return ["", ".", "/", "showcase", ...SHOWCASE_PATHS].includes(path);
  };
  return Object.entries(manifest.roles).flatMap(([id, role]) => [
    ...role.read.filter(reaches).map((p) => `${id}: read ${p}`),
    ...role.write.filter(reaches).map((p) => `${id}: write ${p}`),
    ...role.recipes.filter((g) => recipePattern(g).test(SHOWCASE_RECIPE)).map((g) => `${id}: recipes ${g}`),
  ]);
}
