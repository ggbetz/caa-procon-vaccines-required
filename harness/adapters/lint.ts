/**
 * `make -C harness/adapters lint`: consistency of harness/agents/manifest.yaml, harness/agents/roles/,
 * harness/skills/ and models.yaml — references resolve, skill front matter follows the Agent
 * Skills standard, every `just` command a role's prompt or skills name is an
 * existing recipe the role may run (RFC 0004 §6 gaps), and every recipe is
 * granted to some role or to the principal (D14 autonomy), and no role
 * reaches the run logs in runs/ (RFC 0014 §3).
 * Exit 1 on problems.
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { allows, declaredModels, DELETE_RECIPE, expandPrompt, grants, listRecipes, loadManifest, loadModels, loadSkills, PATH_RECIPES, recipePattern, rolePrompt, ROOT, runsGrants, SEARCH_RECIPES, showcaseGrants } from "./manifest.ts";

const problems: string[] = [];
const fail = (where: string, msg: string) => problems.push(`${where}: ${msg}`);

const manifest = loadManifest();
const roles = Object.keys(manifest.roles);
const skills = loadSkills();
const skillNames = new Set(skills.map((s) => s.dir));
const recipes = listRecipes();
const envVars = new Set([...readFileSync(join(ROOT, ".env.example"), "utf8").matchAll(/^(\w+)=/gm)].map((m) => m[1]));

// Text that must not appear in prompts or skills any more (v1 tooling).
const LEGACY = [/toolkit\/legacy/, /resources\//, /\.opencode/, /\bnpx\b/, /\bcue (vet|fmt|eval)\b/, /\blogic_\w+/, /read_file\(/, /\brm\s/, /work\/cues/];
const SKILL_KEYS = new Set(["name", "description", "license", "compatibility", "metadata", "allowed-tools"]);

// --- manifest ---------------------------------------------------------------

for (const m of JSON.stringify(manifest).matchAll(/\$\{(\w+)\}/g)) {
  if (!envVars.has(m[1])) fail("manifest", `\${${m[1]}} is not listed in .env.example`);
}
const roleFiles = readdirSync(join(ROOT, "harness/agents/roles")).map((f) => f.replace(/\.md$/, ""));
for (const f of roleFiles) if (!roles.includes(f)) fail(`harness/agents/roles/${f}.md`, "no role in the manifest");

for (const [id, role] of Object.entries(manifest.roles)) {
  const where = `role ${id}`;
  if (!roleFiles.includes(id)) fail(where, `prompt harness/agents/roles/${id}.md is missing`);
  for (const s of role.skills) if (!skillNames.has(s)) fail(where, `unknown skill ${s}`);
  for (const d of role.delegates_to) if (!roles.includes(d)) fail(where, `unknown delegate ${d}`);
  for (const m of role.mcp) if (!(m in manifest.mcp)) fail(where, `unknown mcp server ${m}`);
  for (const g of role.recipes) {
    if (!/^[a-z*][a-z0-9*-]*$/.test(g)) fail(where, `recipe grant ${JSON.stringify(g)}: only recipe-name globs (permissions are per recipe, never per flag)`);
    else if (!recipes.some((r) => recipePattern(g).test(r))) fail(where, `recipe pattern ${g} matches no recipe`);
  }
  for (const p of role.read) if (!existsSync(join(ROOT, p))) fail(where, `read path ${p} does not exist`);
  for (const p of role.write) {
    if (!p.startsWith("work/")) fail(where, `write path ${p} is outside work/`);
    else if (!existsSync(join(ROOT, p.endsWith("/") ? p : dirname(p)))) fail(where, `write path ${p}: directory does not exist`);
  }
}

// Run logs (RFC 0014 §3): runs/ is off limits to every role.
for (const g of runsGrants(manifest)) fail("manifest", `${g}: runs/ (run logs) is off limits to every role`);

// Showcase (RFC 0015 §3): showcase.yaml, the bundle and its export are the principal's.
for (const g of showcaseGrants(manifest)) fail("manifest", `${g}: showcase.yaml and the showcase bundle are off limits to every role`);

// --- models.yaml (RFC 0013) ---------------------------------------------------

// models.yaml must list its key variables in .env.example; models.local.yaml
// (gitignored, the user's own) replaces it when present and is checked too.
for (const [label, local] of [["models.yaml", false], ["models.local.yaml", true]] as const) {
  const file = join(ROOT, label);
  if (local && !existsSync(file)) continue;
  const modelConfig = loadModels(file);
  const models = declaredModels(modelConfig);
  if (!models.includes(modelConfig.default)) fail(label, `default ${modelConfig.default} is not declared in providers`);
  for (const [role, model] of Object.entries(modelConfig.roles)) {
    if (!roles.includes(role)) fail(label, `roles: no role ${role} in the manifest`);
    if (!models.includes(model)) fail(label, `roles: ${role}: model ${model} is not declared in providers`);
  }
  const screening = modelConfig.screening;
  if (screening && !declaredModels(modelConfig, "systemone").includes(screening)) fail(label, `screening ${screening} is not declared under a provider with api: systemone`);
  const CHAT_ONLY = ["context", "output", "temperature", "parallel_tool_calls", "reasoning_effort"] as const;
  for (const [id, p] of Object.entries(modelConfig.providers)) {
    const { api_key = "", ...rest } = p;
    if (/\$\{/.test(JSON.stringify(rest))) fail(label, `provider ${id}: \${VAR} is allowed in api_key only`);
    if (p.api === "chat") {
      if (!p.api_key) fail(label, `provider ${id}: api_key is required for api: chat`);
      if (p.concurrency !== undefined) fail(label, `provider ${id}: concurrency is for api: systemone only`);
      for (const [m, x] of Object.entries(p.models)) if (x.revision !== undefined) fail(label, `${id}/${m}: revision is for api: systemone only`);
    } else {
      for (const [m, x] of Object.entries(p.models)) {
        for (const k of CHAT_ONLY) if (x[k] !== undefined) fail(label, `${id}/${m}: ${k} is for api: chat only`);
        if (x.vision) fail(label, `${id}/${m}: vision is for api: chat only`);
      }
    }
    if (local) continue;
    for (const m of api_key.matchAll(/\$\{(\w+)\}/g)) {
      if (!envVars.has(m[1])) fail(label, `provider ${id}: \${${m[1]}} is not listed in .env.example`);
    }
  }
}

// Autonomy: every recipe is usable by some role, or is a principal step.
if (!recipes.includes(DELETE_RECIPE)) fail("justfile", `recipe ${DELETE_RECIPE} (implied by write) is missing`);
for (const r of SEARCH_RECIPES) if (!recipes.includes(r)) fail("justfile", `recipe ${r} (implied by read) is missing`);
for (const [id, role] of Object.entries(manifest.roles)) {
  for (const r of role.recipes) if (PATH_RECIPES.some((x) => recipePattern(r).test(x))) fail("manifest", `${id}: recipes: ${r} covers ${PATH_RECIPES.join(", ")}, which are granted per path (write, read)`);
}
const roleGrants = Object.values(manifest.roles).flatMap(grants);
for (const p of manifest.principal) if (!recipes.includes(p)) fail("manifest", `principal: no recipe ${p}`);
for (const r of recipes) {
  if (!allows(roleGrants, r) && !allows(manifest.principal, r)) fail("manifest", `recipe ${r}: no role may run it (grant it or list it under principal)`);
}

// --- skills -----------------------------------------------------------------

const used = new Set(Object.values(manifest.roles).flatMap((r) => r.skills));
for (const s of skills) {
  const where = `harness/skills/${s.dir}/SKILL.md`;
  const { name, description } = s.frontmatter as { name?: unknown; description?: unknown };
  if (name !== s.dir) fail(where, `front matter name ${JSON.stringify(name)} must equal the folder name`);
  if (typeof description !== "string" || !description.trim() || description.length > 1024) {
    fail(where, "description must be a non-empty string of at most 1024 characters");
  }
  for (const k of Object.keys(s.frontmatter)) if (!SKILL_KEYS.has(k)) fail(where, `unknown front matter key ${k}`);
  if (!used.has(s.dir)) fail(where, "not assigned to any role");
}

// --- prompts and skills: legacy text and recipes ------------------------------

const texts = new Map<string, string>([
  ...roles.filter((r) => roleFiles.includes(r)).map((r) => [`harness/agents/roles/${r}.md`, rolePrompt(r)] as [string, string]),
  ...skills.map((s) => [`harness/skills/${s.dir}/SKILL.md`, s.body] as [string, string]),
]);

// Placeholders in role prompts resolve ({{skills:ROLE}}, {{permissions}}).
for (const r of roles.filter((r) => roleFiles.includes(r))) {
  try { expandPrompt(rolePrompt(r), manifest, r); } catch (e) { fail(`harness/agents/roles/${r}.md`, (e as Error).message); }
}

for (const [file, text] of texts) {
  for (const re of LEGACY) if (re.test(text)) fail(file, `legacy reference ${re.source}`);
  for (const [cmd, recipe] of text.matchAll(/`just ([a-z][\w-]*)[^`]*`/g)) {
    if (!recipes.includes(recipe)) fail(file, `\`${cmd.slice(1, -1)}\`: no recipe ${recipe}`);
  }
}

// Every recipe a role's prompt and skills name must be granted to the role.
for (const [id, role] of Object.entries(manifest.roles)) {
  const own = [`harness/agents/roles/${id}.md`, ...role.skills.map((s) => `harness/skills/${s}/SKILL.md`)];
  for (const file of own) {
    const text = texts.get(file) ?? "";
    for (const [cmd, recipe] of text.matchAll(/`just ([a-z][\w-]*)[^`]*`/g)) {
      if (recipes.includes(recipe) && !allows(grants(role), recipe)) {
        fail(file, `role ${id} may not run \`just ${recipe}\``);
      }
    }
  }
}

for (const p of [...new Set(problems)]) console.log(p);
console.log(problems.length ? `\n${new Set(problems).size} problem(s)` : "agents and skills: ok");
process.exit(problems.length ? 1 : 0);
