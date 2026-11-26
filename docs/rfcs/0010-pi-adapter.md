---
title: "RFC 0010: pi adapter"
status: draft
owner: principal (template maintainer)
---

# RFC 0010: pi Adapter

## Status

**Draft.** Problem, aim, spike results and design (§1–§7); open questions
in §9; nothing implemented. Builds on RFC 0004 §10 (neutral agent
definitions, adapters).

## Terms

| Term | Meaning |
|---|---|
| pi | The pi coding agent ([pi.dev](https://pi.dev/), `@earendil-works/pi-coding-agent`) |
| pi home | pi's agent directory (`PI_CODING_AGENT_DIR`, default `~/.pi/agent/`): user settings, `models.json`, trust decisions, sessions |
| project trust | pi's switch for loading `.pi/` from the working directory; without it, `.pi/` is skipped |
| permission package | `@gotgenes/pi-permission-system` |
| subagent package | `pi-subagents` (nicobailon) |
| caa extension | The adapter's own pi extension (§5.3) |

## 1. Problem

There is one adapter, `adapters/opencode-v2/`. It depends on opencode
features pi does not have:

| opencode feature | pi |
|---|---|
| Named agents, primary and subagent | None built in |
| Delegation to subagents, depth 2 | None built in |
| Per-agent permission rules (read/edit paths, shell patterns, skills, subagents, MCP, web) | None built in; extensions can block tool calls (`tool_call` event) |
| Skills per agent | Skills are global; filter per process or per extension |

pi does cover the rest: `AGENTS.md` loads without trust, skills follow the
Agent Skills format, OpenAI-compatible providers go in `models.json`, MCP
servers in `.pi/mcp.json`.

## 2. Aim

1. **`adapters/pi/`** generates pi config from `agents/manifest.yaml`,
   `agents/roles/`, `skills/`, like `adapters/opencode-v2/` does.
2. **Same permissions** as opencode or stricter, per role.
3. **Fail closed:** pi does not run without the permission rules loaded.
4. **No change to the neutral sources.** Lint, prompts and skills stay
   framework-free.

## 3. Spike

Run 2026-11-13 in a throwaway directory. Versions: pi 1.5.2,
pi-subagents 0.88.1, pi-permission-system 42.0.0, Node 22.23. A scripted
OpenAI-compatible fake model made fixed tool calls and logged what each
agent was offered. `just` was a stub that logged what ran. Roles:
project-manager (main session), review-lead, reconstructor, annotator.

| Check | Result |
|---|---|
| Main session runs as a role | Works: the caa extension writes an `active_agent` session entry; the permission package applies that role's rules |
| Read/write paths per role | Enforced in the main session and in children |
| Recipes per role | Enforced (`just recon-check` allowed for reconstructor, `just all-validate` refused) |
| Quoted names, `;`, newline, `\|`, `$(…)`, backticks, paths outside the project | Refused by the permission package |
| `just a && just a`, `just a & just a`, `just a > work/plan.md` | **Allowed** by the permission package (the redirect overwrote the file); refused by the caa extension |
| Delegation PM → review-lead → reconstructor | Works, background and foreground |
| Delegation outside the role's list (review-lead → annotator) | Refused by the subagent package in a background run, **allowed in a foreground run**; refused by the caa extension |
| Skills per role | Reconstructor saw only its skill; the PM saw none, including the subagent package's bundled skills |
| Tools denied entirely | Hidden from the model |
| No project trust | `.pi/` skipped silently: no rules, PM read outside the project and wrote anywhere. Only the caa extension (passed with `-e`) still held |
| Parallel instances: three `subagent` calls in one reply | Only the first runs; the subagent package rejects the others ("Issue exactly ONE subagent call per turn") |
| Parallel instances: one call with `tasks: [{agent, task}, …]` (needs `disabledFeatures: ["workflow-scripts"]`) | Three annotators, 4 s each, started within 0.05 s and ended within 0.05 s; 6 s in total. Each child goes through a `subagent_launch` tool call carrying `agent`, which the permission package and the caa extension both see |
| Startup | 2 of ~10 runs hung before the first model request; identical reruns passed |

Further findings:

- Both packages read `permission:` in `.pi/agents/<name>.md`; the subagent
  package rejects path rules there. Subagent definitions must live in
  another directory (§5.2).
- In print mode (`pi -p`) the subagent package runs children in the
  background by default; the parent sees results only after its turn.
- pi needs Node ≥ 22.19.

## 4. Design overview

| Layer | Provides | Source |
|---|---|---|
| Subagent package | Named subagents, delegation, depth limit, per-agent tools, model and skills | `.pi/subagents/<role>.md` |
| Permission package | Deny-by-default rules per role: paths per tool, bash patterns, skills, MCP | `.pi/agents/<role>.md`, base config |
| caa extension | Main-session role, bare `just` only, delegation list, fail-closed check | `adapters/pi/extension/` (fixed code, generated role table) |
| Launcher `bin/pi` | Pinned pi, isolated pi home, trust, role selection | `adapters/pi/bin/pi` |

## 5. Design

### 5.1 Manifest mapping

| Manifest | pi output |
|---|---|
| `models.yaml` `providers` (RFC 0013) | pi home `models.json`: provider with `api: openai-completions`, `baseUrl`, `apiKey: "$VAR"`; per model `contextWindow`, `maxTokens`, `input` (`image` if `vision`), `samplingParams.temperature` |
| `models.yaml` `default`, `roles` (RFC 0013) | Main session: launcher `--model`; subagents: `model:` in the subagent definition |
| `mcp` | `.pi/mcp.json` |
| `mode: primary` | Role selectable with `bin/pi --role <role>`; first primary role is the default |
| `mode: subagent` | `.pi/subagents/<role>.md` |
| Role prompt | Body of the subagent definition; for primary roles, appended to the system prompt by the caa extension. Plus the generated `## Your recipes` section, as for opencode |
| `read`, `write` | `read`/`grep`/`find`/`ls` and `write`/`edit` path rules in `.pi/agents/<role>.md` (`dir/` → `dir/*`) |
| `recipes` | `bash` rules `just <recipe>` and `just <recipe> *`, one per concrete recipe (globs expanded, as for opencode); plus `just file-delete <path>` per write path |
| `skills` | Permission `skill` rules; for subagents also `skills:` with `inheritSkills: false` |
| `delegates_to` | Role table in the caa extension; `tools: subagent` and `allowedAgents` in the subagent definition |
| `mcp` per role | Permission `mcp` rules; `mcp:<server>` in `tools` |
| `web` | Open question (§9) |
| `question`, `todo` | Open question (§9) / nothing, as for opencode v2 |
| Skills dir | `.pi/settings.json` `skills: ["../skills"]` |
| `AGENTS.md` | Loaded by pi for the main session; subagents need `inheritProjectContext: true` |

### 5.2 Generated files

| File | Contents |
|---|---|
| `.pi/settings.json` | `packages` (paths into `adapters/pi/node_modules`), `skills`, `subagents.agentScanDirs: [.pi/subagents]`, `subagents.agentExcludeDirs: [.pi/agents]` |
| `.pi/subagents/<role>.md` | Subagent roles: `name`, `description`, `tools`, `model`, `skills`, `inheritSkills: false`, `inheritProjectContext: true`, `extensions` (permission package, caa extension; plus subagent package if the role delegates), `allowedAgents`, `async: false`; body = prompt |
| `.pi/agents/<role>.md` | All roles: `name`, `permission:` (path, bash, skill, mcp rules) |
| `.pi/extensions/pi-permission-system/config.json` | Base policy: deny everything |
| `.pi/extensions/caa/roles.json` | Per role: delegates, primary prompt file |
| `.pi/mcp.json` | MCP servers |
| `adapters/pi/home/settings.json`, `models.json` | pi home templates: provider, default model, `defaultProjectTrust: "always"` |
| `adapters/pi/home/extensions/subagent/config.json` | `disabledFeatures: ["workflow-scripts"]`: no model-written scripts; parallel delegation through `tasks` |

Subagent definitions stay out of `.pi/agents/` because both packages read
`permission:` there (§3).

### 5.3 caa extension

Fixed code, about 60 lines, plus the generated `roles.json`:

| Hook | Does |
|---|---|
| `--role` flag, `session_start` | Appends `active_agent` entry for the main session's role |
| `before_agent_start` | Reads the role from the `<active_agent>` tag (children); appends the primary prompt |
| `tool_call` on `bash` | Allows only `^just <name>( <plain arg>)*$`, plain args without quotes, `$`, `;`, `&`, `\|`, `<`, `>`, backticks, backslash, newline |
| `tool_call` on `subagent` | Allows only `{agent, task}` or `{tasks: [{agent, task}, …]}` with every `agent` in the role's `delegates_to`; refuses `chain` and anything else |
| `tool_call` on `subagent_launch` | Same check on the `agent` of each launched child |
| `tool_call`, any tool | Blocks everything if the project is untrusted or the permission package is not loaded |

### 5.4 Launcher and pi home

`adapters/pi/bin/pi`, on `PATH` via `devbox.json`, like `bin/opencode`:

- Sets `PI_CODING_AGENT_DIR=.devbox/pi-home/` and copies the templates
  there (`settings.json`, `models.json`).
- `defaultProjectTrust: "always"` in that home: `.pi/` loads in every mode,
  children inherit it.
- Runs the pinned pi from `adapters/pi/node_modules` with
  `-e` caa extension, `--role` (default: first primary role), `--model`.
- Optionally a startup timeout (see §3, hang).

Plain `pi` with the user's own home still loads `.pi/` after the user
trusts the project, caa extension included (it is also in
`.pi/extensions/`). Untrusted, it loads nothing of ours; documented as
unsupported.

### 5.5 Probe

| Target | Does |
|---|---|
| `check` | Fresh render equals the checked-in files |
| `probe` | One pi session per role against the scripted fake model (`adapters/pi/probe/fake-llm.mjs`), no `.env` needed. Replays the opencode probe cases (paths, recipes, quoted names, shell attacks, skills, delegation, MCP) as scripted tool calls; compares results with the effect the manifest implies. Runs in CI |
| `probe-live` | Short real sessions as for opencode (needs `.env`) |

The opencode probe's case list moves to a shared module so both adapters
use the same cases.

## 6. Changes

| File | Change |
|---|---|
| `adapters/pi/` | `Makefile` (`generate`, `check`, `probe`, `probe-live`), `generate.ts`, `permissions.ts`, `extension/`, `probe/`, `bin/pi`, `home/`, `package.json` pinning pi and both packages |
| `adapters/probe-cases.ts` (new) | Cases shared by both probes |
| `.pi/` | Generated (§5.2) |
| `devbox.json` | `npm ci` in `adapters/pi`; `adapters/pi/bin` on `PATH`; script `pi` |
| `.github/workflows/ci.yml`, `.githooks/pre-commit` | `make -C adapters/pi probe` / `check` |
| `docs/adapters.md` | Section "Permissions in pi"; update "one adapter" |
| `docs/environment.md`, `README.md` | Starting pi; choosing a role |
| `.gitignore` | `.devbox/pi-home/` |

## 7. Alternatives

| Alternative | Why not |
|---|---|
| Own subagent and permission extension, no packages | ~500 lines to write and probe; the packages cover most of it (§3) |
| `pi-open-agents` (reads opencode-style agent files) | Young project; bash matcher lets `just x && rm y` through |
| `@gotgenes/pi-subagents` with the permission package | Children cannot delegate (depth 1) |
| Rules in the pi home instead of `.pi/` (load without trust) | Plain `pi` with the user's home would then load nothing of ours, not even after trust |
| `pi-durable-subagents` (journaled, resumable runs) | No nested subagents (depth 1); no delegate list or permission model; extension loading in children not documented; workflow scripts cannot be disabled; tested with pi 1.0.2 only. Source of the resume idea in §9 |
| OS sandbox per role (bubblewrap, Seatbelt) | Background runs only in the subagent package; macOS/Linux differences. Possible second layer later |

## 8. Risks

| Risk | Mitigation |
|---|---|
| Package churn (permission package at major 42) | Pin exact versions; bump procedure in `docs/contributing.md` as for opencode |
| Packages change semantics silently | `probe` in CI on every bump |
| Startup hang (§3) | Find the cause before Phase 2; launcher timeout meanwhile |
| Rules not loaded | Fail-closed check in the caa extension; probe case for it |
| Two packages and our extension overlap | Each rule has one owner (§4); probe covers every rule |

## 9. Open questions

1. **Web access** for `web: true` (research-assistant): pi has no web tools
   built in. A package, an MCP server, or a recipe?
2. **`question: true`** (onboarding): does pi have an equivalent tool, or
   does the onboarding prompt ask in plain text?
3. ~~**Parallel instances**~~ Settled by the spike (§3): one `subagent`
   call per reply; parallel instances through `tasks`, with workflow
   scripts disabled. Role prompts that delegate in parallel name the
   `tasks` form.
4. **Switching primary roles** inside a session (opencode: Shift+Tab), or
   one role per launch?
5. **Startup hang:** pi, a package, or the spike setup?
6. **Model capability flags** beyond `vision`: does the KIT provider need
   `compat` settings in `models.json`?
7. **Context pruning:** pi compacts by itself; is that enough, or is a
   counterpart to opencode's DCP plugin needed?
8. **Resuming after a crash.** Long project runs lose in-flight subagent
   work when pi or a child process dies (stream drop, crash, restart). The
   baseline is the same as with opencode: state lives in `work/`, the
   project manager restarts from `work/plan.md`, and unfinished delegations
   are redone. Is that enough, or do subagent runs need a journal and
   resume, as in `pi-durable-subagents` (§7)? If so: own code in the caa
   extension, a contribution to the subagent package, or a later switch of
   packages once one supports depth 2 and the permission package.

## 10. Plan

| Phase | Content | Done when |
|---|---|---|
| 1 | Startup hang; open questions 1–3 | Answers recorded here |
| 2 | `generate`, `check`, caa extension, launcher | One role runs end to end against the fake model |
| 3 | Shared probe cases, `probe` in CI | All roles pass the opencode case list |
| 4 | `probe-live`, docs, devbox | A real project session with PM, review-lead and a subagent |
