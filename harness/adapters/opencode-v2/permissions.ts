/**
 * opencode v2 permission rules for a neutral role (RFC 0004 §10), and an
 * evaluator with v2's documented semantics, used by probe.ts.
 *
 * v2 semantics (https://opencode.ai/v2/docs/permissions/): rules are
 * `{action, resource, effect}`; `*` matches any characters including `/` and
 * spaces, `?` one character; the last matching rule wins; no match = ask.
 * Defaults are prepended, so a role's list starts with deny-all.
 */
import { allows, DELETE_RECIPE, grants, PATH_RECIPES, SEARCH_RECIPES, type Role } from "../manifest.ts";

export type Effect = "allow" | "deny" | "ask";
export interface Rule {
  action: string;
  resource: string;
  effect: Effect;
}

/** Manifest path (`dir/` = tree, else one file) as permission resources. */
function pathResources(p: string): string[] {
  return p.endsWith("/") ? [p.slice(0, -1), `${p}*`] : [p];
}

/** MCP tool actions of a server: `<server>_<tool>`; v2 maps unsupported name characters to `_`. */
export function mcpAction(server: string): string {
  return `${server.replace(/[^A-Za-z0-9_-]/g, "_")}_*`;
}

/**
 * Shell resources are the raw command text: the scanner does not undo quoting
 * (`echo --f''ix` does not match `echo *--fix*`; Phase 5 live probe). So a
 * deny exception inside an allowed pattern can always be evaded, while an
 * allow pattern fails closed (`just spec-l''int` matches nothing and falls to
 * deny-all). Hence every shell grant is an allow on an exact recipe name;
 * the denies below only add depth (they are not what keeps a role in scope).
 * v2 normalizes `\` to `/` in patterns, so no pattern may contain a backslash.
 *
 * Never part of a legitimate recipe call: redirection, chaining, substitution, background.
 * v2 checks each command of a chain (`&&`, `;`) and of a pipeline (`|`) on its
 * own, so `*&*` and `*;*` never see a chain: a chain or pipeline of granted
 * commands runs, one with any other command is refused (live probe). Hence no
 * `*|*` deny: it would also refuse a quoted `|` in an argument (a regex).
 */
const SHELL_DENY = ["*>*", "*<*", "*;*", "*&*", "*`*", "*$(*", "*\n*"];

/**
 * Filters for the end of a pipeline (`just map-stats | head -n 20`). They read
 * stdin only: a file argument would read past the role's read paths
 * (`head .env`), so the patterns allow no argument but a count of one or two
 * characters (`?` is any character; `head -n 1 *` would expand a glob).
 */
export const PIPE_FILTERS = ["head", "tail"].flatMap((c) => [c, `${c} -n ?`, `${c} -n ??`]);

/**
 * Tool of the context-pruning plugin (generate.ts: DCP). It only acts in
 * primary sessions (templates/dcp.jsonc: allowSubAgents false), so only
 * primary roles get it; deny-all would hide it otherwise.
 */
export const DCP_TOOL = "compress";

export function roleRules(role: Role, recipes: string[]): Rule[] {
  const rules: Rule[] = [];
  const add = (action: string, resources: string[], effect: Effect = "allow") =>
    resources.forEach((resource) => rules.push({ action, resource, effect }));

  add("*", ["*"], "deny");

  // Reading. v2's glob and grep match the search pattern, not a path, so they cannot be scoped:
  // denied (deny-all); searching goes through the search recipes, granted per read path (below).
  add("read", role.read.flatMap(pathResources));
  // v2's managed tool-output and shell-output dirs (truncated outputs), re-allowed after deny-all.
  for (const dir of ["*/opencode/tool-output/*", "*/opencode/shell/*"]) {
    add("external_directory", [dir]);
    add("read", [dir]);
  }

  // Writing: edit/write create and change files; deleting goes through the delete recipe.
  add("edit", role.write.filter((p) => !p.endsWith("/")).concat(role.write.filter((p) => p.endsWith("/")).map((p) => `${p}*`)));

  // Shell: exactly `just <granted recipe> [ARGS]`; recipe globs are expanded, since a leading `*`
  // in a shell pattern would also match across the recipe name into the arguments.
  const granted = grants(role);
  const runnable = recipes.filter((r) => !PATH_RECIPES.includes(r) && allows(granted, r));
  add("shell", runnable.map((r) => `just ${r} *`));
  if (role.write.length) add("shell", role.write.map((p) => `just ${DELETE_RECIPE} ${p.endsWith("/") ? `${p}*` : p}`));
  // PATH comes first; the toolkit refuses `..`, hidden segments and symlinks, so a prefix covers exactly that tree.
  for (const r of SEARCH_RECIPES) add("shell", role.read.flatMap((p) => (p.endsWith("/") ? [`just ${r} ${p}*`, `just ${r} ${p.slice(0, -1)} *`] : [`just ${r} ${p} *`])));
  add("shell", PIPE_FILTERS);
  add("shell", SHELL_DENY, "deny");

  add("skill", role.skills);
  add("subagent", role.delegates_to);
  if (role.question) add("question", ["*"]);
  if (role.web) add("webfetch", ["*"]); // no websearch: disabled in generate.ts
  for (const server of role.mcp) rules.push({ action: mcpAction(server), resource: "*", effect: "allow" });
  if (role.mode === "primary") add(DCP_TOOL, ["*"]);
  const bad = rules.find((r) => r.resource.includes("\\"));
  if (bad) throw new Error(`pattern with a backslash (v2 reads it as /): ${bad.resource}`);
  return rules;
}

/** v2 wildcard: whole-value match, `*` any characters, `?` exactly one. */
export function wildcard(pattern: string): RegExp {
  const body = [...pattern].map((c) => (c === "*" ? "[\\s\\S]*" : c === "?" ? "[\\s\\S]" : c.replace(/[.+^${}()|[\]\\]/g, "\\$&"))).join("");
  return new RegExp(`^${body}$`);
}

function matches(pattern: string, value: string, shell: boolean): boolean {
  // "A shell pattern ending in ` *` also matches the command without arguments."
  return wildcard(pattern).test(value) || (shell && pattern.endsWith(" *") && wildcard(pattern.slice(0, -2)).test(value));
}

/** Effect of `action` on `resource` under `rules` (last match wins; none = ask). */
export function evaluate(rules: Rule[], action: string, resource: string): Effect {
  const rule = rules.findLast((r) => matches(r.action, action, false) && matches(r.resource, resource, action === "shell"));
  return rule?.effect ?? "ask";
}
