---
title: "RFC 0004: Argunauts v2 — framework-agnostic, self-contained boilerplate"
status: implemented
owner: principal (template maintainer)
branch: v2 (from main @ tag v1-final)
---

# RFC 0004: Argunauts v2

## Status

**Implemented (2026-10-06).** All phases done. Current behaviour is documented in `README.md` and `docs/`; this RFC records how it was designed and is not kept in sync. This RFC is the self-contained handoff document for the v2
refactor. It records the design conversation (tooling inventory, gaps, options
considered, decisions) so that Phases 1–8 can be executed by another agent or a
fresh session without the original chat. Spike results (§11) are added after
the opencode v2 spike. Deviations during implementation go into the decision
log (§14) *before* work continues.

Session protocol for implementers: one phase per session; start by reading this
RFC and `AGENTS.md`; end with the phase's *Verify* gate green and one commit on
branch `v2`.

## 1. Motivation

- The boilerplate is bound to **legacy opencode v1**. Custom tools
  (`.opencode/tools/logic.ts`), a PATH plugin (`.opencode/plugins/argdown-path.ts`),
  npm dependencies and the Argdown/Z3 validation backend (`.opencode/backend/`)
  all live inside the framework folder.
- **opencode v2** breaks this: V1 plugins do not run (new `{id, setup(ctx)}`
  API, package `@opencode/plugin`); agent frontmatter changes (`prompt`→`system`,
  `permission`→ ordered `permissions[]` of `{action, resource, effect}`,
  `bash`→`shell`, `task`→`subagent`, `write`/`patch`→`edit`, `model#variant`);
  config changes (`mcp.servers` with `disabled`, `providers`, `skills` as
  ordered array, top-level `tools` replaced by permissions); **LSP config is
  accepted but language servers are not run**. V1 and V2 share config locations.
- Tooling is **heterogeneous**: bash and Python scripts (`resources/scripts/`),
  a TS custom tool, raw `npx @argdown/cli` / `cue` calls embedded in skills, two
  LSPs, five MCP doc servers, two plugins.
- Runtime dependencies (node via nvm, z3, xmllint, cue, python3, uvx/ftfy) are
  **undeclared**.
- A per-agent inventory (§5) found several **permission bugs and blocked
  workflows** (§6).

Goal: a framework-agnostic, self-contained CAA boilerplate in which framework
specifics are thin, generated adapters, and which runs **fully autonomously**
once the corpus is normalized and (optionally) the spec is onboarded (D14).

## 2. Decisions and rationale

| # | Decision | Rationale / alternatives rejected |
|---|---|---|
| D1 | **CLI-first tooling; no MCP adapter for now.** | CLIs work in every framework, for humans, hooks and CI; no persistent context cost (MCP tool schemas sit in every agent's context). MCP only pays off for shell-less clients or to remove shell entirely; can be added later as a thin wrapper over the same core. |
| D2 | **`just` as the single CAA command surface.** All skills call `just` recipes for anything executable; reading/grepping stays with built-in tools. | vs Task (go-task): just has natural positional args (short, allowlistable agent calls), shebang recipes; Task's incremental builds/parallel deps not needed. Make/npm-scripts less suited. |
| D3 | **justfile = CAA project tooling only.** Boilerplate maintenance (adapter generation, manifest lint) lives in Makefiles under `adapters/`. | Keeps the agent/human-facing surface free of meta tasks. |
| D4 | **Code and recipes organized by artifact**; recipe names `<artifact>-<function>`. Framework-of-reference attributes (A–E) are a *reporting view* (`method/attributes.yaml`), not the code structure. | Tools depend on format/technology (xmllint ↔ annotations, argdown+Z3 ↔ map/reconstruction, CUE ↔ cross-artifact/spec). |
| D5 | **Functions: init, lint, fix, validate, export, stats, inspect.** "score" dropped (evaluation is LLM judgment in skills); "fix" only for lint findings (validate findings are semantic, rarely auto-fixable) — as a recipe of its own (`<artifact>-fix`), not a `--fix` flag, so permissions can be granted per recipe name (§15, Phase 5). | Deterministic stats (coverage) give evidence for Scope (A). Inspect gives cheap deterministic navigation (replaces grep heuristics in `read-*` skills). |
| D6 | **TypeScript toolkit** (`toolkit/`, CLI `caa`) for logic we own; port Python (`validate-includes`, `validate-alignment`) and bash (`validate-annotations`, `init-annotation`). External CLIs called **directly from just** (`cue`, `uvx ftfy`); toolkit wraps an external CLI only when its output must merge into one report (`xmllint --schema` inside `annotation-lint`). | Backend is already TS/Argdown plugins; one language, one diagnostics format. `normalize-corpus` becomes a just recipe over `uvx ftfy`. |
| D7 | **Uniform diagnostics**: `--json` everywhere, one schema, exit codes 0 pass / 1 validation failure / 2 usage or environment error. | Agent-friendly, CI-friendly. |
| D8 | **Neutral agent definitions** (`agents/manifest.yaml` + `agents/roles/*.md`) and **Agent-Skills-standard `skills/`**; framework config is **generated** by an adapter (`adapters/opencode-v2/`, own Makefile); generated output checked in, never hand-edited. Only the opencode v2 adapter for now. | Framework switches become: regenerate config. |
| D9 | **Devbox** declares the whole toolchain (`devbox.json` + lock); the **devcontainer is generated** from it (`devbox generate devcontainer`); CI uses the Devbox GitHub Action. | Considered: mise (not self-contained: no z3/xmllint, user-level shared installs), pixi (project-local, but devcontainer separately maintained; cue availability unverified), Nix flake / devenv (Nix language, heavier; devenv's tasks/processes/hooks duplicate just/CI), plain devcontainer (needs Docker for everyone). Devbox: JSON config, Nix packages incl. z3/libxml2/cue/just, one source for native + container + CI. |
| D10 | **opencode v2 is a project-local npm dev dependency** (`@opencode/cli` in `adapters/opencode-v2/package.json`), put on PATH by the Devbox init hook. | v2 ships only on npm (`@opencode/cli`, real binary linked by postinstall from a platform package); avoids clashing with a global Homebrew opencode v1. |
| D11 | **`work/` becomes an empty skeleton**; uncommitted v1 vaccines run is discarded; `method/examples/censorship` stays the only golden fixture. Vaccines is re-run from scratch in acceptance (Phase 8). | Clean template. |
| D12 | **Layout separates three layers**: (1) boilerplate (method, toolkit, agents, skills), (2) project instance (corpus, work), (3) framework adapters (generated). | New project = fill (2); boilerplate upgrade = touch (1); framework switch = touch (3). |
| D14 | **Autonomy: every tool has an agent consumer.** Every recipe is granted to at least one role; the only principal (human) steps are declared in the manifest (`principal`: `env-setup` = bootstrap, `corpus-fix` = corpus normalization; no agent modifies `corpus/`) plus onboarding (interactive, optional) and — configurable via spec front matter `approve_breaking_changes` (default `true`; `false` since 2026-11-22) — approval of breaking spec changes; with `false` the governance-steward records the RFC as accepted and the run continues. Tools no agent needs are removed. `make -C adapters lint` enforces the coverage. | A pipeline meant to run unattended cannot depend on tools only a human can invoke; human touchpoints are explicit and few. |
| D13 | **LSPs are replaced** by explicit lint recipes (`map-lint`/`reconstruction-lint` via Argdown CLI; `spec-lint` via `cue fmt --check` + `cue vet`), enforced as gates (hooks/CI), since v2 does not run LSPs. | Note: LSPs were the only checks that ran without being called. |

## 3. Target layout

```
devbox.json  devbox.lock  .envrc     # toolchain; direnv optional
.devcontainer/                       # generated from devbox.json
justfile                             # CAA project tooling only
AGENTS.md  README.md  .env.example
method/                              # reusable method; read-only for agents
  guidelines/                        # ← resources/guidelines
  background/                        # ← resources/background
  templates/                         # ← resources/onboarding/charter-template.md (+ spec, plan, lessons templates)
  profiles/                          # ← resources/onboarding/profiles
  schemas/annotation.xsd             # ← resources/schemes/annotation_scheme.xsd
  schemas/argdown.cue                # generic part of work/cues/main.cue
  schemas/spec.cue                   # new: structured spec fields incl. rationality standard
  examples/censorship/               # ← resources/examples/censorship (golden fixture)
  attributes.yaml                    # attribute (A–E) × artifact → recipes + LLM judgment
  index.md                           # replaces resources/index.md, work/index.md
toolkit/                             # TS CLI `caa`
  package.json  argdown.config.js
  argdown-plugins/                   # ← .opencode/backend/plugins
  src/lib/                           # ← .opencode/backend/lib (z3-service, argdown-validator, types)
  src/core/diagnostics.ts
  src/{corpus,synopsis,annotation,map,reconstruction,formalization,alignment,caa,spec}/
  tests/fixtures/logic/              # ← misc/test_logic_checks (untracked today!)
agents/manifest.yaml  agents/roles/*.md
skills/                              # ← .opencode/skills (29)
corpus/                              # ← resources/primary
work/                                # empty skeleton: spec.md (plan.md, synopsis.md, LESSONS_LEARNED.md created lazily)
                                     #   rfcs/0000-project-charter.md annotations/ reconstructions/{main,map}.argdown
                                     #   reconstructions/arguments/ constraints/project.cue tmp/ (gitignored)
adapters/Makefile  package.json      # lint (manifest/skills): lint.ts; manifest.ts = schema + loaders shared with generators
adapters/opencode-v2/                # Makefile, package.json (@opencode/cli, tsx), generate.ts, templates/, README.md
.opencode/  opencode.jsonc           # GENERATED
docs/rfcs/                           # ← rfcs/ (boilerplate development RFCs; this file)
docs/{recipes.md, adapters.md, environment.md, contributing.md}
.github/workflows/ci.yml  .githooks/pre-commit   # Phase 6
```

Project RFCs (`work/rfcs/`) are distinct from boilerplate RFCs (`docs/rfcs/`).

Since RFC 0016, `agents/`, `skills/`, `toolkit/` and `adapters/` live in `harness/`.

## 4. Software requirements

User installs **one** of: Devbox (native; installs Nix on first use) · Docker
(+ VS Code / devcontainer CLI) · nothing (GitHub Codespaces).

| Package (devbox.json) | Used for |
|---|---|
| `nodejs@22` | toolkit `caa`, Argdown CLI/libs, opencode v2 |
| `just` | CAA command surface |
| `cue` | structural / spec constraints |
| `z3` (≥ 4.12, checked by z3-service) | formalization checks |
| `libxml2` (xmllint) | annotation XSD |
| `uv` | `corpus-lint` (`uvx ftfy`; Python fetched on demand) |
| `git`, `gnumake` | versioning; adapter generation |

- npm, project-local: `toolkit/` → `@argdown/{cli,core,node}` ^2, `zod` ^4,
  `fast-xml-parser`; dev `vitest`, `tsx`. `adapters/opencode-v2/` →
  `@opencode/cli` (pinned 2.x).
- Credentials (`.env` from `.env.example`): LLM provider key (currently
  `ki-toolbox-scc`, openai-compatible, models `kit.glm-5.3`,
  `kit.deepseek-v4-flash`), optional `CONTEXT7_API_KEY`; network access for
  gitmcp.io doc servers.
- Optional: `@tarquinen/opencode-dcp` (context pruning) if v2-compatible.
- Devbox `init_hook`: `npm ci` in `toolkit/` and `adapters/opencode-v2/` when
  needed; prepend both `node_modules/.bin` to PATH (`caa`, `opencode` = v2).
  Documented entry point: `devbox run opencode` (agents inherit PATH).
- **Dropped vs v1**: nvm/`.nvmrc`, python3 scripts, argdown & cue LSP,
  `@opencode-ai/plugin`, `argdown-path` plugin.

## 5. v1 tooling inventory (condensed)

Agents: PM project-manager, GS governance-steward, ON onboarding, AN annotator,
MA mapper, RE reconstructor, RL review-lead, RA research-assistant.
**M** = mutating.

### 5.1 Project-specific tools

| # | Tool / command | Kind | Artifact | Function | Used by |
|---|---|---|---|---|---|
| 1 | `resources/scripts/init-annotation <primary.md>` **M** | bash (sed XML-escape) | annotation | init | AN |
| 2 | `resources/scripts/validate-annotations {files,schema,text,ids,all} [--file --primary-dir --annotations-dir --xsd -v]` | bash, 457 lines (xmllint, diff, sed, mktemp) | annotation (vs corpus) | validate | AN, PM, RL |
| 3 | `resources/scripts/normalize-corpus [--diff] [FILE…]` | bash (`uvx ftfy`) | corpus | check | PM |
| 4 | `resources/scripts/normalize-corpus --fix` **M** | bash | corpus | fix | user only (PM denied) |
| 5 | `resources/scripts/validate-alignment [--entrypoint --annotations-dir --json]` | python stdlib, 215 lines; shells `npx @argdown/cli json`; label existence, kind match, symmetry | annotation ↔ map ↔ reconstruction | validate | AN, MA, RE, RL, PM |
| 6 | `resources/scripts/validate-includes [--entrypoint]` | python stdlib, 99 lines; orphan/dangling `@include` | reconstruction | validate | RE, RL, PM (MA's skill wants it, blocked) |
| 7 | `check_inference_tree` (exposed `logic_check_inference_tree`) | opencode custom tool | reconstruction | validate | RE |
| 8 | `check_formalizations_syntax` | custom tool | formalization | lint/validate | RE |
| 9 | `check_deductive_validity` | custom tool (Z3) | formalization | validate | RE |
| 10 | `check_deductive_relevance` | custom tool (Z3) | formalization | validate | RE |
| 11 | `run_all_checks` (exposed `logic_run_all_checks`) | custom tool | formalization | validate | RE (permission unclear) |
| 12 | `npx @argdown/cli <file>` | external CLI | map, reconstruction | check (compile) | MA, RE, RL, PM, GS, ON |
| 13 | `npx @argdown/cli json <in> work/tmp` **M** | external CLI | map, reconstruction | export | MA, RE, RL, GS, ON |
| 14 | `cue vet work/cues/main.cue work/tmp/main.json` | external CLI | map, reconstruction, constraints | validate | MA, RE, RL, GS, PM |
| 15 | `validate-argdown` skill chain: 13 `&&` 14 `&&` `rm` **M** | composite shell line | map, reconstruction | validate | MA, RE, RL |
| 16 | `cue fmt` / `cue eval` (fmt **M**) | external CLI | CUE constraints | fix / query | GS (via `cue *`) |
| 17 | snippet compile: write `work/tmp/snippet.argdown`, then 13 **M** | ad hoc | method spec | validate | ON, GS (GS cannot write the file) |
| L1 | Argdown LSP (`@argdown/language-server`, `.argdown/.ad`) | LSP | map, reconstruction | lint (passive) | all (implicit) |
| L2 | CUE LSP (`cue lsp serve`, `.cue`) | LSP | CUE constraints | lint (passive) | GS (implicit) |

Backend behind 7–11 (reusable without opencode): `@argdown/core` plugins
`validate-tree`, `validate-syntax`, `check-validity`, `check-relevance`,
`filter-by-argument`; processes `tree-check`, `syntax-check`, `validity-check`,
`relevance-check`; `z3-service.ts` spawns `z3 -smt2 -in` (min 4.12.0, 30 s
timeout); args `{file, argument?}`; output `validation_reports[]` with
`checkType, passed, results[] (status, location, message), summary`. Only
opencode coupling: `import { tool } from "@opencode-ai/plugin"`. Caveats: mixed
`.js`/extensionless imports, `@ts-ignore` for node types, z3 initialised at
module top level.

`work/cues/main.cue` (151 lines): generic part = `#Data`
(`annotation_ids`, `formula`, `declarations`, `isInMap`), `#PC`, `#Argument`,
`#Statement`, `#Relation` mirroring `@argdown/cli json`; RECON-NUMBERED-PREMISES;
bindings `arguments/statements/relations`; derived counts; `argumentCount >= 1`.
Project part = section 5 (commented examples). Must stay green on censorship.

### 5.2 Generic agent tools

- Read-only shell: `grep`, `wc`, `ls` (RA also `cat`, `head`, `tail`).
- Scoped deletes **M**: `rm work/tmp/*`; `rm work/annotations/*` (AN);
  `rm work/reconstructions/arguments/*` (RE); `rm work/rfcs/*`, `rm work/cues/*` (GS).
- Built-ins: `read`/`write`/`edit` path-scoped per agent; `skill` per-agent
  allowlists (29 skills); `task` delegation graph (PM → all but ON; RL →
  AN/MA/RE/RA; ON → RA; AN/MA/RE → self + RA; GS none); `question` (ON only);
  `webfetch`/`websearch` (RA only); `todowrite`, `glob` ungoverned.
- Pseudo-tools in skill prose: `read_file(path, start, max)`,
  `grep → (line, text)` — do not exist.

### 5.3 Infrastructure

- MCP (doc lookup only): argdown-docs (RA, RE, MA), z3-docs / smtlib-docs /
  cue-lang-docs (RA only; globally disabled via `tools` toggles), context7
  (enabled, ungoverned), opencode-docs (disabled).
- Plugins: `argdown-path.ts` (shell.env: `.opencode/node_modules/.bin` + nvm
  node from `.nvmrc`); `@tarquinen/opencode-dcp` (context pruning,
  `.opencode/dcp.jsonc`; `allowSubAgents: false` → effectively PM/ON only).
- Hidden runtime deps: node (nvm, v22.14.0), `@argdown/*`, cue, z3, xmllint,
  python3, uvx/ftfy, diff/sed/mktemp, `CONTEXT7_API_KEY`, provider key.

### 5.4 Path coupling (for Phase 1/4/7 rewrites)

`resources/` referenced in ~40 files (mostly agent/skill prose; top:
`skills/validate-annotations`, `agents/project-manager`, `agents/annotator`,
`resources/scripts/validate-annotations`, `work/spec.md`,
`examples/censorship/README.md`); `.opencode/` in 13; `work/cues` in 9;
`resources/scripts` in 15. Hard-coded defaults in scripts: `resources/primary`,
`work/annotations`, `resources/schemes/annotation_scheme.xsd`,
`work/reconstructions/main.argdown`, `FIXTURE = resources/examples/censorship`.
10 of 29 skills contain commands: compile-method-source, onboard-project,
validate-alignment, validate-annotations, validate-argdown,
partition-into-sections, reconstruct-first-pcs, formalize-smtlib,
refine-inference-tree, validate-inferences.

## 6. Gaps and mismatches found (v1)

1. **Skill names vs permissions** (verified): folders `read-annotation`,
   `read-argdown`, `read-markdown` declare frontmatter names
   `navigating-xml-annotations`, `navigating-argdown-files`,
   `navigating-markdown-documents`; `"read-*": allow` may match nothing.
2. **Logic-tool permission pattern** (verified): `logic_check_*` misses
   `logic_run_all_checks` (RE not explicitly allowed; 7 agents not explicitly
   denied). RL may load `validate-inferences` but is denied the tools it calls.
3. **Shell bypasses write scopes**: Argdown JSON export and `rm` write to
   `work/tmp` even for "read-only" agents (RL).
4. **Fragile shell allowlist patterns**: `&&` chains and `VAR=… cmd` prefixes in
   `validate-argdown`; bare calls vs `script *` patterns; bare `validate-includes`
   without path in some skills.
5. **Blocked workflows**: MA cannot run `validate-includes`; GS cannot write the
   snippet its own skill requires; PM can only `edit` (not create)
   `LESSONS_LEARNED.md`; RL's CI snapshot omits alignment, include and
   inference checks; GS has no way to run the CUE validation chain.
6. **Prompt ↔ permission conflicts**: RA prompt says "ask for clarification"
   but `question` is denied; RL told to recommend "via" PM/GS but cannot
   delegate to them.
7. **Over-broad wildcards**: `npx @argdown/cli *`, `cue *` (any subcommand,
   any output path).
8. **Ungoverned / undeclared**: context7, `todowrite`, `glob`; all runtime deps.

Also: `read-markdown` aimed at `resources/primary`, outside RL's read scope;
annotator cannot read map/reconstruction labels needed by `align-annotations`
except via `validate-alignment` output; mapper self-delegation shares one
writable file (`map.argdown`) → concurrent-edit risk; dialectical-relation
checks only "planned" (RFC 0001).

## 7. Coverage matrix (v2 target)

Rows = artifacts per framework of reference §II (+ formalization sub-row,
alignment, CAA/workspace, governance). Numbers refer to §5.1.

| | init | lint / fix | validate | export | stats | inspect |
|---|---|---|---|---|---|---|
| corpus | – | 3/4 (ftfy) | – | – | – | outline |
| synopsis | template | `synopsis-lint` (new) | – | – | – | – |
| annotation | 1 | 2 (schema, ids) | 2 (text fidelity) | – | coverage (new) | list ids (new) |
| map | – | 12, replaces L1 | 14 | PNG for vision models | size (new) | outline (new) |
| reconstruction | – | 12, replaces L1 | 7 | – | – | show arg (new) |
| ↳ formalization | – | 8 | 9, 10, 11 | – | – | – |
| alignment E.1–E.3 | – | – | 5; relations (label-based, RFC 0001) | – | coverage (new) | – |
| CAA / workspace | – | – | 6; run-all per spec §III | – | summary (new) | – |
| spec & rationality standard | template | replaces L2 (`cue fmt --check`, `cue vet`) | spec fields vs `spec.cue` (new) | – | – | – |
| plan, RFCs, lessons | template | – | – | – | – | – |

"Dialectical relations" is not a separate artifact: relations live in the map;
their consistency with reconstructions is alignment E.2.

## 8. Framework-of-reference mapping

Framework sections: I Purpose, II Definitions (corpus, synopsis, annotation,
map, reconstruction, CAA), III Standard of rationality, IV Attributes
A Scope, B Scale, C Exactness, D Accuracy, E Alignment (E.1 ann↔map,
E.2 map↔recon, E.3 recon↔ann), each per artifact. Mapping (tentative — based
on headings only; to be refined when writing `method/attributes.yaml`):

| Attribute | Deterministic contribution | Tools / recipes |
|---|---|---|
| (precondition) well-formedness | lint on all artifacts | 2, 3, 8, 12, L1/L2 replacements |
| A Scope | coverage stats; adequacy is judgment | `*-stats` |
| B Scale | little (granularity stats at most) | – |
| C Exactness | inference-tree structure, formalization syntax, label/ID discipline | 7, 8, 2 (ids) |
| D Accuracy | verbatim text fidelity; deductive validity / relevance | 2 (text), 9, 10 |
| E Alignment | ann ↔ map ↔ recon, dialectical relations | 5, 14, relations (planned) |
| III Rationality standard | spec selects which validators are required | spec → `all-validate` config |

## 9. Recipe surface (justfile)

Every recipe is named `<scope>-<function>` — scope = an artifact, `all` (the function over every artifact) or `env` — and is a thin `caa <scope> <function> "$@"` (external CLIs —
xmllint, cue, ftfy — run inside `caa`, see §15); all accept `--root DIR`
(default `work`, e.g. `--root method/examples/censorship`; writing commands —
`*-init`, `*-fix`, `rfc-new`, `file-delete` — refuse any other root) and `--json`;
arguments are validated by the CLI, never interpolated into shell chains.
**Names frozen in Phase 3 (table below = `just --list`) — Phase 4 depends on them.**

| Artifact | Recipes |
|---|---|
| env | `env-setup` (npm ci), `env-doctor` |
| corpus | `corpus-lint`, `corpus-fix` (principal only), `corpus-stats`, `corpus-inspect` |
| synopsis | `synopsis-lint` |
| annotation | `annotation-init FILE`, `annotation-lint` (XSD, ids), `annotation-validate` (text fidelity), `annotation-stats`, `annotation-inspect ID` |
| map | `map-lint` (include graph; syntax of main/map files), `map-validate` (cue: argdown.cue + project.cue on the merged model), `map-export [SECTION...]` (`<root>/tmp/map[-section].png`, for agents with vision models; sections = subdebate headings incl. their subsections), `map-stats`, `map-inspect` |
| reconstruction | `reconstruction-lint [FILE...]` (syntax per argument file, or of given files, e.g. snippets), `reconstruction-validate [ARG]` (inference tree), `reconstruction-inspect ARG` |
| formalization | `formalization-lint [ARG]`, `formalization-validate [ARG]` (validity + relevance) |
| alignment | `alignment-validate` (E.1–E.3; unimplemented parts as `info` stubs), `alignment-stats` |
| all (every artifact) | `all-lint` (all lint checks), `all-validate` (all lint + validate checks), `all-stats`, `all-evaluate` (A–E view of `method/attributes.yaml`) |
| spec | `spec-lint`, `spec-fix` (`cue fmt --check` / `cue fmt` on `<root>/constraints/project.cue`; `method/schemas/` is checked by the toolkit tests), `spec-validate` (front matter vs `spec.cue`) |
| templates | `rfc-new TITLE`, `plan-init`, `lessons-init` |
| file | `file-delete PATH` (one file in normal form inside `work/`; granted implicitly for a role's `write` paths, for frameworks whose edit tools cannot delete) |

Diagnostics schema (`toolkit/src/core/diagnostics.ts`, zod):
`{tool, artifact, check, passed, results: [{id, file, line?, severity, message, attribute?}], summary, stats?}`.

## 10. Agent manifest schema (`agents/manifest.yaml`)

> Amended by RFC 0013: `model`, `providers` and the per-role `model` moved
> to the project-owned `models.yaml`.

Per role: `model` (+ variant), `mode` (primary | subagent), `read` (top-level
dirs/globs), `write` (`work/` subpaths), `recipes` (globs, e.g.
`annotation-*`), `skills`, `delegates_to`, `mcp` (doc servers), `web`,
`question`, `todo`. Shell access = `just <allowed recipe>` only (closes gap 3).

Implemented in Phase 4 (§15): paths with a trailing `/` = directory tree;
`write` = create, edit and delete; `recipes` entries are recipe-name globs
(never flags); top-level `model` (default),
`temperature`, `principal` (recipe grants only the principal uses, D14),
`providers` (`name`, `base_url`, `api_key`, `models`), `mcp`
(`url` | `command`); `${VAR}` = environment variable from `.env.example`. Role
prompts are plain Markdown (`agents/roles/<role>.md`); `description` lives in
the manifest. `make -C adapters lint` checks schema, references, skill front
matter (Agent Skills standard), legacy tooling text, and that every `just`
recipe named in a role's prompt or skills exists and is granted to the role,
and (D14) that every recipe is granted to some role or listed under
`principal`.

Gap fixes to encode: RL gets formalization/`all-*` recipes; MA gets `map-lint` (include graph); GS
may write `work/tmp`; PM may create `work/LESSONS_LEARNED.md`; RA `question`
consistent with prompt; context7/todo/glob explicit; RL/PM report-only links
documented in prompts.

Adapter mapping (opencode v2): ordered `permissions[]` — deny-all first, then
read/edit resource globs, `shell` allow per recipe glob, `subagent` per
delegate, MCP/web/question; `skills: ["skills/"]`; `mcp.servers`;
`providers`; DCP per spike; no LSP. Generated files carry a
"generated — do not edit" header; `make -C adapters/opencode-v2 check` diffs a
fresh render against the checked-in output.

## 11. Phase 0 spike (done)

Planned in the devcontainer; **run natively instead with an isolated home**
(`HOME`, `XDG_{CONFIG,DATA,STATE,CACHE}_HOME`, `TMPDIR` pointed to a scratch
dir) — same isolation, much faster. Verified that the real
`~/.config/opencode` / `~/.local/share/opencode` stayed unchanged.

- [x] devbox packages resolve on macOS arm64 (devbox 0.18.4): node 22.23.3,
      just 1.58.0, z3 5.1.0, libxml2 2.15.4, uv 0.12.22, git 2.55.0, make
      4.4.1; cue reports `(devel)` (nixpkgs build quirk — check real version).
      Linux: covered by CI (`ubuntu-latest`, Phase 6).
- [x] `@opencode/cli` 2.0.23 installs project-locally; inside `devbox run`
      `opencode` resolves to v2 while the global Homebrew v1 (1.18.31) stays.
- [x] **v2 uses the same XDG locations as v1** (`~/.config/opencode`,
      `~/.local/share/opencode` incl. `opencode.db`, `~/.local/state/opencode`,
      `~/.cache/opencode`) **plus `$TMPDIR/opencode`** → conflict risk is real.
      Decision: set the XDG vars + `TMPDIR` per project in `devbox.json`
      (`env`) to `.devbox/opencode-home/…` (gitignored), so native use is
      isolated from global v1. Note v2 also runs a **background service**
      (`--standalone` avoids it); check that it is per-XDG-home.
- [x] **v2 reads the v1 project config in compatibility mode without
      warnings** and translates it (`opencode debug config`, `debug agents`):
      `tools` toggles → `permissions` deny rules; `permission.*` → ordered
      `permissions[]`; `bash` → `shell`; `task` → `subagent`; `write` and
      `edit` → `edit` (duplicated rules); `temperature` → `request.body`;
      model → `{id, providerID}`; new action `browser` (default deny for our
      agents); `mcp` → `mcp.servers` with `disabled`; `provider` →
      `providers` with `package: "aisdk:@ai-sdk/openai-compatible"` and
      `settings.baseURL`; `plugin` → `plugins`. **Use these translated shapes
      as the adapter's output templates.** All 8 agents + built-ins (build,
      plan, explore, general, compaction, summary, title) listed.
- [x] `mcp.servers`: all gitmcp servers + context7 connect (`opencode mcp
      list`). context7 key `{env:CONTEXT7_API_KEY}` resolved to empty (not set
      in shell) yet still connected.
- [x] `providers`: `ki-toolbox-scc/kit.glm-5.3` and `kit.deepseek-v4-flash`
      listed by `opencode models`. Auth: pending (no credentials in isolated
      home).
- [x] DCP plugin `@tarquinen/opencode-dcp` 3.2.0 is listed **with an ID** →
      appears v2-compatible (runtime behaviour pending). `argdown-path.ts`
      listed without ID (v1 plugin; dropped anyway).
- [x] **Per-project isolation implemented** (no throwaway home needed):
      `adapters/opencode-v2/bin/opencode` wrapper sets
      `XDG_{CONFIG,DATA,STATE,CACHE}_HOME` + `TMPDIR` to
      `.devbox/opencode-home/…` and execs the project-local v2; devbox
      `init_hook` puts the wrapper first on PATH. `HOME` is left unchanged.
      Verified: global v1 dirs untouched.
- [x] **v2 background service** listens on a fixed default port (49374);
      two isolated homes collide. Wrapper derives a stable per-project port
      (41000 + cksum(project path) % 8000) and sets it once via `opencode
      service set port` (marker `.devbox/opencode-home/service-port`).
      The service inherits the environment it was started with → after
      changing `.env` run `opencode service restart`.
- [x] **Auth = env vars + `.env`** (decision, see §15): `.env.example` lists
      `KI_TOOLBOX_API_KEY`, `CONTEXT7_API_KEY`; devbox `env_from: ".env"`;
      provider config uses `settings.apiKey: "{env:KI_TOOLBOX_API_KEY}"`
      (accepted by v2, shown masked in `debug config`). Runtime auth: pending
      (key not yet in `.env`).
- [x] **v2-native agent frontmatter works** (`permissions:` list of
      `{action, resource, effect}`, `mode`, `model: provider/model`). v2
      prepends its defaults (`* * allow`, `.env` reads ask,
      `external_directory` allowances for its own dirs) and appends
      `browser * deny`; **last matching rule wins**, so the adapter's own
      rules (deny-all first, then allows) take precedence.
- [x] **Skills**: in a scratch project both `"skills": ["skills/"]` and
      `.agents/skills/` are discovered (IDs from folder names). Global
      `~/.claude/skills` (HOME-based) are discovered too → user's personal
      Claude skills leak into opencode; harmless with per-agent skill
      allowlists (`skill * deny` + explicit allows) — the adapter must always
      emit them. In the v1 repo the list is empty, apparently because instance
      init hits the failing v1 plugin `argdown-path.ts` ("Plugin must export a
      default definition with an id …") — irrelevant after Phase 5.
      Note: `opencode api skill.list` defaults to `$HOME` as location; pass
      `location[directory]` URL-encoded via `GET /api/skill?…`.
- [x] **Provider, native v2 shape** (from v2 docs; works):
      `"model": "<provider>/<model>"` (top-level default — without it v2
      falls back to its own free "opencode/…" models → "FreeTierError … not
      available in your country"), and
      `providers.<id> = {name, package: "@opencode/ai/providers/openai-compatible",
      env: ["KI_TOOLBOX_API_KEY"], settings: {baseURL}, models: {…}}`.
      No `opencode auth login` needed. (The v1→v2 compat translation emits
      `package: "aisdk:@ai-sdk/openai-compatible"` + `settings.apiKey` —
      adapter should emit the native shape.)
- [x] **Models served by KIT changed**: endpoint serves
      `kit.glm-5.3-flash` (not `kit.glm-5.3`, which all 8 v1 agents use),
      `kit.deepseek-v4-flash`, `kit.mistral-small-4-119b-a8b`, plus azure.*,
      google.* (incl. Claude/Gemini), alias.* models. Latency for a tiny
      completion: deepseek-v4-flash 3.6 s, mistral-small-4 5.1 s,
      glm-5.3-flash **36 s**. → manifest must use valid model IDs; consider
      deepseek/mistral as defaults for speed; `just env-doctor` (or adapter
      check) should verify configured model IDs against `GET /models`.
- [x] **First end-to-end v2 run OK**: `opencode run --standalone --agent
      prober` with deepseek-v4-flash executed the allowed `just
      annotation-lint` (≈65 s wall time, mostly standalone server startup).
- [x] **Background service hang — investigated, not reproducible, not
      devbox-related.** Observed once: after `opencode service restart` the
      service answered 503 on `/api/info` and every `opencode run` hung (no
      further log entries). Investigation (start → run → restart → run, each
      in a fresh isolated home, with timeouts):

      | scenario | result |
      |---|---|
      | same v2 binary **outside devbox** (plain shell) | restart OK; runs OK (40 s cold, 10 s warm) |
      | **inside devbox** | start/restart ready in 0 s; runs 6 s / 6 s |
      | inside devbox + DCP plugin 3.2.0 | OK; runs 11 s / 15 s (DCP adds a few s) |
      | restart **while a run is in flight** | in-flight run aborted cleanly ("socket closed"); next run OK in 3 s |
      | service first touched the **v1 repo** (failing v1 plugin, `logic.ts`), then restart | OK; next run 22 s |
      | the **real project home** (`.devbox/opencode-home`, via wrapper) | restart ready in 1 s; run OK in 3 s |
      | `--standalone`, warm caches | 6 s / 9 s (the earlier ≈65 s was a cold start) |

      Note: `/api/info` returns **401** when the service is up (auth
      required) and 503 while an instance boots — health checks must treat
      401 as "up". Most likely cause of the one-off hang: transient state
      from several interrupted tool calls (orphaned `opencode run` clients
      and services against the same data dir/DB) and/or a cold plugin
      install inside the service; could not be pinned down.
      **Resolved in Phase 5 (§15): not a service fault** — `opencode run`
      reads stdin to EOF whenever it is not a terminal; an inherited stdin
      that never closes hangs every run. The paragraphs below are superseded.
      → Consequences: the background service is fine for interactive use;
      the wrapper (Phase 5) gets a cheap health check — if `/api/info` is
      not 200/401 within ~30 s, `service stop`, kill leftover
      `serve --service` processes for this project's port, start again;
      docs mention `opencode service restart` after `.env` changes and the
      recovery steps. Also: models must be declared in the provider's
      `models` map — an undeclared model fails with `provider.no-route`.
- [x] custom tools `.opencode/tools/logic.ts` under v2 — not checked; deleted
      in Phase 5 (replaced by `just` recipes).
- [x] **Shell-permission semantics** (agent rules: `* * deny`, `read * allow`,
      `skill * allow`, `shell "just annotation-*" allow`; deepseek-v4-flash,
      `--standalone`): `just annotation-lint` ran; `just annotation-validate
      foo` ran (args OK); denied: `just map-lint`, `… && just map-lint`,
      `…; echo X`, `… | cat`, bare `just`, `just annotation-validate $(echo X)`.
      → Recipe globs are a sound access-control boundary; chaining, pipes and
      command substitution are rejected. (Not tested: a chain of two allowed
      commands — irrelevant, skills issue one recipe per call.)
- [x] **Env visibility**: `KI_TOOLBOX_API_KEY` **is visible inside recipes**
      run by agents (recipe printed `key-visible-in-recipe: yes`). Accepted
      risk under D-auth: agents cannot run arbitrary shell, recipes must
      never echo env; optionally the justfile can unset provider keys
      (`unset KI_TOOLBOX_API_KEY` via `set export` / per-recipe env) — decided
      in Phase 3: not unset (§15).
- [x] **Skills in a session**: `skill` tool loaded `hello-skill` (from the
      `skills` config path) and the agent followed it.
- [x] DCP plugin runtime behaviour: loads under v2 (`opencode plugin list`,
      "loading plugin" per service start) and registers its `compress` tool
      (Phase 5 live probe). Pruning over a long session: observed in Phase 8 (§15).

## 12. Phases

0. Preparation & spike (this RFC; branch `v2`; tag `v1-final`; Devbox; spike).
1. Layout move (`git mv` per §3; split CUE; empty `work/` skeleton; keep old
   scripts working via patched paths). *Verify*: `rg 'resources/|work/cues'`
   shows only prose leftovers; old scripts pass on censorship.
2. Toolkit (TS port per D6; diagnostics; stats/inspect/doctor; vitest with
   logic fixtures; parity snapshots old vs new on censorship before deleting
   old scripts). *Verify*: `npm test --prefix toolkit` green in devbox shell.
3. justfile (§9; `attributes.yaml`; `spec.cue` + spec front-matter).
   *Verify*: `just all-validate --root method/examples/censorship` green; broken
   copy exits 1 with valid JSON.
4. Neutral agents & skills (§10; rewrite 29 skills; fix gaps §6;
   `adapters/Makefile lint`). *Verify*: `make -C adapters lint`.
5. opencode v2 adapter (generator, Makefile, delete `.opencode/{tools,backend,plugins,package.json}`
   and `.nvmrc`; permission probe matrix). *Verify*: `make check` clean; 8
   agents listed; probes pass.
6. CI & hooks (Devbox action; toolkit tests; fixture validation; adapter lint
   + check; devcontainer up to date).
7. Docs (README quickstarts: Codespaces / devcontainer / devbox shell;
   `docs/environment.md`, `AGENTS.md`, `method/index.md`, `toolkit/README.md`,
   `docs/recipes.md`, `docs/adapters.md`; guideline path updates).
8. End-to-end acceptance (§13).

Ordering: 0 → 1 → 2 → 3; 4 once recipe names are frozen; 5 needs 0 + 4;
6 needs 3 + 5; 7 alongside; 8 last.

## 13. Acceptance criteria

Fresh clone of `v2` in the devcontainer (and once natively via
`devbox shell`), censorship text in `corpus/`, opencode v2. The principal
normalizes the corpus (`just corpus-fix`) and optionally runs
onboarding; then **one prompt to the project-manager** drives the whole run
(annotator → mapper → reconstructor incl. formalization → review-lead
`all-evaluate`) without further human input (`approve_breaking_changes:
false`).

- no human intervention after the start, except declared principal steps;
- no permission errors on legitimate actions; denied actions are denied;
- every executable step went through `just`;
- `just all-validate` green on the result;
- `all-stats` comparable to the golden fixture;
- second run from scratch on the vaccines corpus.
- the *Tooling and method feedback* sections of both runs are reviewed and
  turned into boilerplate issues.

## 14. Risks

- Nix install on host intrusive for some users → devcontainer / Codespaces.
- Nix package lag (cue, z3) → pin via nixhub; `doctor` checks minimums.
- v2 shared global config next to v1 → spike; fallback per-project `XDG_*`.
- v2 shell-permission globs / chaining → spike + probe matrix; recipes never
  shell-interpolate args.
- DCP plugin v2 support → optional.
- Port fidelity of bash xpath/diff logic → parity snapshots before deletion.
- E.1/E.3 and relation checks not designed → `info` stubs, stable surface.
- Drift of generated `.opencode/` / `.devcontainer/` → `make check` + CI.
- `misc/` is gitignored → copy `misc/test_logic_checks/*` into
  `toolkit/tests/fixtures/logic/` in Phase 2 or the fixtures are lost.

## 15. Decision log

| Date | Phase | Decision / deviation |
|---|---|---|
| 2026-10-05 | 0 | RFC drafted from design session; plan approved. |
| 2026-10-05 | 0 | RFC kept in `rfcs/` with 0001–0003; all four move to `docs/rfcs/` in Phase 1. Tag `v1-final` + branch `v2` created. |
| 2026-10-05 | 0 | `devbox.json` (unversioned packages, exact pins via `devbox.lock`) and `adapters/opencode-v2/package.json` pinning `@opencode/cli` 2.0.23 (npm `latest`). DCP plugin current version: 3.2.0 (v2 compatibility to check in spike). |
| 2026-10-05 | 0 | Spike run natively with isolated XDG dirs instead of the devcontainer (equivalent isolation, faster); devcontainer kept for Linux/CI checks. |
| 2026-10-05 | 0 | **Auth: env vars + `.env`** (devbox `env_from`; adapter renders `{env:VAR}`; secret managers like `op run` optional on top). Rejected as default: opencode credential store (per-project manual login, opencode-specific, not CI-friendly) — documented as alternative for users who want keys out of the agents' environment. Manifest gets a `providers` section (id, base URL, models, key env var name). |
| 2026-10-05 | 0 | **Design spec: provider and models must be easily configurable and swappable** — defined once in the neutral manifest (`providers` + per-role `model`, with a project-wide default that roles inherit unless overridden); adapters render them; no model IDs hard-coded in role prompts or skills. Dev default: `kit.deepseek-v4-flash`. |
| 2026-10-05 | 0 | Not pursued: DCP runtime check, `logic.ts` under v2 (replaced by recipes). |
| 2026-10-05 | 0 | Per-project opencode v2 isolation via wrapper `adapters/opencode-v2/bin/opencode` (XDG + TMPDIR → `.devbox/opencode-home/`, per-project service port). |
| 2026-10-05 | 1 | Framework-coupled sources move in the phase that rewrites them, not in Phase 1: `.opencode/backend` → `toolkit/` in Phase 2; `.opencode/agents` → `agents/roles/` and `.opencode/skills` → `skills/` in Phase 4. Keeps v1 runnable meanwhile; their path references were updated in Phase 1. |
| 2026-10-05 | 1 | Old scripts parked in `toolkit/legacy/` (paths patched; removed in Phase 2 after parity). Logic fixtures copied from `misc/` to `toolkit/tests/fixtures/logic/`. |
| 2026-10-05 | 1 | CUE split: `method/schemas/argdown.cue` (generic, read-only) + `work/constraints/project.cue` (project tightenings); no `package` clause, vetted together by listing both files: `cue vet method/schemas/argdown.cue work/constraints/project.cue <json>`. |
| 2026-10-05 | 1 | `work/` skeleton unchanged in semantics: `synopsis.md` and `rfcs/0000-project-charter.md` stay lazily created (absent charter = shipped defaults). Plan/lessons templates in `method/templates/` deferred to Phase 3 (`plan-init`, `lessons-init`). `work/index.md` merged into `method/index.md`. Historical RFCs 0001–0003 keep their v1 paths. |
| 2026-10-05 | 1 | Port note (Phase 2): v1 `validate-annotations all` exits 0 even when XSD validation fails — the TS port must exit 1 (D7). On the empty skeleton, `cue vet` fails by design (`argumentCount >= 1`). |
| 2026-10-05 | 2 | CLI shape: `caa <artifact> <function> [ARGS] [--root DIR] [--json] [--force]`; every command returns one diagnostics Report. Artifact names as in §9, so `caa-lint` → `caa caa lint`, `doctor` → `caa env doctor`. One module per artifact (`toolkit/src/{corpus,annotation,map,reconstruction,alignment,caa,env}.ts`; `formalization` lives in `reconstruction.ts`) instead of `src/<artifact>/` dirs. Argdown runs in-process via `@argdown/node` (no `npx` export, no `argdown.config.js`). `tsx` is a runtime dependency; `toolkit/bin/caa` is on the devbox PATH. No `tsc` typecheck yet. |
| 2026-10-05 | 2 | Diagnostics details: `results[].id` is a rule id (`ids.format`, `alignment.asymmetric`, `tree`, …); severity `error`/`warning`/`info`; `summary` = counts; `init`/`inspect` emit `info` results, `stats` fill `stats`. |
| 2026-10-05 | 2 | Project root rule: `--root` (default `work`) holds `annotations/` and `reconstructions/main.argdown`; corpus is `<root>/corpus` if present, else top-level `corpus/`. Fixture `method/examples/censorship/primary/` renamed to `corpus/` accordingly. |
| 2026-10-05 | 2 | Logic plugin fixes found while porting: validity/relevance read `from` at `inference.from` instead of `inference.data.from`, so every local inference with an intermediate conclusion failed (censorship *racial hatred* now passes); precondition checks are now per argument (relevance used to abort the whole file on any validity error) and a skipped check is a `warning`, not a second error. |
| 2026-10-05 | 2 | Formalization coverage is spec-driven (principal decision): `work/spec.md` front matter `formalize: selected | all` (default `selected`), typed in a first, minimal `method/schemas/spec.cue` (extended in Phase 3). With `selected`, `formalization lint/validate` skip arguments without any formula (`info` result `formalization.skipped`) and fully check partially or fully formalized ones; with `all`, every reconstructed argument must be formalized. Censorship (no spec → `selected`) now passes; all three profiles fit `selected`. |
| 2026-10-05 | 2 | Parity before deletion: annotations (fixture + 10 broken copies) and includes/alignment (fixture + 8 broken copies) agree with the legacy scripts on pass/fail and problem sets. Intended differences: lint exits 1 on XSD failure (v1 bug), ftfy hint dropped, missing primary reported once, Argdown parse failures are error results. Deleted the four ported scripts; `toolkit/legacy/normalize-corpus` stays until the `corpus-lint` recipe (Phase 3). v1 agents/skills still name the deleted scripts until the Phase 4 rewrite; `.opencode/tools/logic.ts` keeps working via patched imports. |
| 2026-10-05 | 2 | RFC 0001 folded in, label-based part only (principal decision): `alignment validate` checks grounding of map relations in reconstructions per Argdown's normalization (reconstructed source → its conclusion; premise-grounded attacks dropped by Argdown): statement → reconstructed argument support needs the statement among its premises, attack needs a declared incompatibility (`><`/contrary/attack) with one; statement → statement relations count as declared; unreconstructed arguments and undercuts → one `info` count. Replaces the E.2 info stub. SMT-based equivalence/contradiction stays open in RFC 0001. Censorship passes (3 relations unchecked). |
| 2026-10-05 | 3 | **External CLIs run inside `caa`** (principal decision, amends D6): `cue` (`map validate`, `spec lint/validate`) and `uvx ftfy` (`corpus lint [--fix]`) are wrapped like xmllint, so every recipe is a thin `caa … "$@"` with one diagnostics format and `caa-validate` merges all checks into one report. `toolkit/legacy/normalize-corpus` deleted. |
| 2026-10-05 | 3 | Root is passed as `--root DIR`, not `root=DIR`: just only treats `NAME=VALUE` as a variable override *before* the recipe name. Verify gate reads `just caa-validate --root method/examples/censorship`. |
| 2026-10-05 | 3 | Recipe surface frozen as in §9. Dropped `reconstruction-export` (`map-export` exports the merged model incl. reconstructions, to `<root>/tmp/map.FORMAT`). `map-lint`/`reconstruction-lint` parse each file on its own text (errors inside `@include`d text would get merged-input line numbers); CUE runs once, in `map-validate`, on the merged model (it also carries the per-argument constraints). |
| 2026-10-05 | 3 | `argdown.cue` and `project.cue` share `package caa`: without it `project.cue` cannot reference `#PC`/`#Argument` (the commented examples there could not work). `spec-lint` is `cue fmt --check` per file (syntax error → error, unformatted → warning, `--fix` formats); a semantic compile check without data is impossible since `argumentCount >= 1` needs data. |
| 2026-10-05 | 3 | `spec.cue` is closed (`#Spec`), adds only `profile` (systematic, exegetic, constructive); all three profiles share the same rationality standard (classical deductive validity, no redundant premises), so no further machine fields — add one only when a check consumes it. Missing `spec.md` = defaults (`info`). |
| 2026-10-05 | 3 | `caa-validate` runs the 14 lint/validate checks (incl. corpus and spec); a check that cannot run (UsageError) becomes an error result, so the report is always one JSON. `method/attributes.yaml` (W precondition + A–E: checks, stats, judgment questions per artifact) drives `caa-evaluate`; a test keeps its checks equal to `caa-validate`'s. |
| 2026-10-05 | 3 | Templates: `method/templates/{rfc,plan,lessons}.md`; `work/plan.md` and `work/LESSONS_LEARNED.md` leave the skeleton, created by `plan-init`/`lessons-init` (`rfc-new TITLE` numbers RFCs). `synopsis-lint`: missing = info, skeleton sections missing = warning. |
| 2026-10-05 | 3 | Provider keys are not unset in recipes (principal decision): accepted risk per D-auth; agents only run recipes, recipes never print env; provider var names belong to the Phase 4 manifest. |
| 2026-10-05 | 3 | **Recipe names strictly `<scope>-<function>`** (principal decision, supersedes the `caa` artifact row): `caa-validate/-stats/-evaluate` → `all-validate/-stats/-evaluate` (`all` = the function over every artifact; CLI `caa all …`, ending the `caa caa` stutter), new `all-lint`; the include-graph check (old `caa-lint`) moves into `map-lint` (main.argdown is the map's entrypoint); `setup`/`doctor` → `env-setup`/`env-doctor`. Rationale: an agent that runs both `all-validate` and `map-validate` always sees the scope it acts on; reports' `artifact`/`check` match recipe names; permission globs per scope (`all-*`, `map-*`). |
| 2026-10-05 | 4 | **Manifest and lint as in §10.** Lint/loader live in `adapters/{lint,manifest}.ts` with their own `adapters/package.json` (js-yaml, zod, tsx; installed by the devbox init hook); the Phase 5 generator imports `manifest.ts`. Default model `kit.deepseek-v4-flash` (`kit.glm-5.3` is no longer served; `kit.glm-5.3-flash` and `kit.mistral-small-4-119b-a8b` declared). |
| 2026-10-05 | 4 | **Shell = `just` recipes only**: v1 `grep/wc/ls/cat` → framework read/search tools; no `rm` for any agent (an emptied argument file is reported by `map-lint` as `info` `includes.empty`, not as an orphan error; humans delete). `denied_flags: [--fix, --root]` — `--fix` can write outside an agent's scope (e.g. `spec-lint --fix` formats `method/schemas/`), so it is user-only; `--root` would point mutating recipes elsewhere. `map-export` is granted to no agent (human-facing). The v1 annotator write/edit split cannot be expressed (v2 has one `edit` action) — kept as prose rule; `annotation-validate` enforces fidelity. |
| 2026-10-05 | 4 | `reconstruction-lint [FILE...]` (name unchanged) replaces the snippet compile (`npx @argdown/cli json work/tmp/snippet.argdown`) for onboarding/governance-steward. |
| 2026-10-05 | 4 | Gap fixes (§6): read-* skill names = folder names; RL gets `all-*` and every lint/validate/stats/inspect; MA gets `map-lint`; GS writes `work/tmp/`, runs `map-validate`, `rfc-new`, delegates doc lookups to RA; PM creates plan/lessons via `plan-init`/`lessons-init`; RA has no `question` and reports open questions to its caller; RL's spec/RFC recommendations go to PM in its report; context7 only for RA; `todo` for PM and ON. Mapper no longer self-delegates (single writer of `map.argdown`). All 29 skills kept (validate-* now thin wrappers over recipes). |
| 2026-10-05 | 4 | **D14 autonomy** (principal decision, after Phase 4 review; supersedes the "Shell = `just` recipes only" row's `denied_flags`, no-delete and `includes.empty` parts): principal steps are only onboarding, corpus normalization (`corpus-lint --fix`; no agent modifies `corpus/`) and — if spec `approve_breaking_changes: true` (new `spec.cue` field, default `true`, set only by the principal; default `false` since 2026-11-22, see decision log) — breaking-change approval. `map-export` removed (text-only agents get overviews from `map-inspect`; no human consumer). `spec-lint` covers only the project constraints, so its `--fix` is granted to governance-steward. `--root` is refused by the toolkit for writing commands (`*-init`, `rfc-new`, `--fix`) and therefore allowed for agents on read-only recipes. `write` includes delete (Phase 5: render and probe it; if the framework cannot delete, add a recipe). Lint enforces recipe/flag coverage (`principal` list in the manifest). §13: one PM prompt drives the run. |
| 2026-10-05 | 4 | **`map-export` restored as PNG only** (principal decision; amends the D14 row): models are swappable (e.g. Qwen vision models), and an image shows what `map-inspect`'s outline hides (clusters, isolated nodes, duplicate edges — e.g. a doubled support edge in the censorship map). `@argdown/image-export` 2.0.1 renders in-process via sharp (no browser; its README is outdated), density 72 = natural SVG size; writes `<root>/tmp/map.png` (writing command). Granted to mapper and review-lead ("if you can view images"). Phase 5 probe: does the framework's read tool pass the PNG to the model. `work/tmp/*` gitignored. |
| 2026-10-05 | 4 | `map-export [SECTION...]`: renders only the named sections (subdebate headings) of the merged model via Argdown's `selection.selectedSections`, expanded to their subsections (Argdown matches an element's innermost section only); unknown section → usage error. Keeps cross-file relations (selection on the merged model, not per file); answers the large-map limit (opencode's read tool downsizes images to ≤ 2000×2000 px by default, `auto_resize`; no image config needed for now). |
| 2026-10-05 | 4 | **Tooling and method feedback** (principal decision): agents report shortfalls of tools, skills, guidelines or permissions under "Tooling feedback" in their reports; the project-manager records them in a new section of `work/LESSONS_LEARNED.md` (template `method/templates/lessons.md`), to be harvested by the boilerplate maintainer after a run (first source: Phase 8 acceptance runs). Routing rule in `invariants.md §3`; no new permissions. |
| 2026-10-05 | 5 | **Repairs are recipes, not flags** (principal decision; amends D5, D14, §9, §10; recipe surface: + `corpus-fix`, `spec-fix`): live probe — an agent allowed `echo *` with a deny rule `echo *--fix*` ran `echo a --f''ix` (output `a --fix`): v2's shell scanner matches the raw command text and does not undo quoting, and v2 reads `\` in patterns as `/` (a deny meant for backslashes denied every argument with a path). A deny exception inside an allowed pattern can always be evaded; an allow pattern fails closed (`just spec-l''int` matches nothing → deny-all). So every shell grant is an exact recipe name; `caa` no longer accepts `--fix` (`* lint --fix` → exit 2); `corpus-fix` is a principal step, `spec-fix` is granted to governance-steward; manifest `recipes` accept only recipe-name globs (lint). |
| 2026-10-05 | 5 | **Deleting = `just file-delete PATH`** (amends D14 "write includes delete"): v2's edit/write tools cannot delete; only `patch` can, and v2 offers `patch` only to GPT models. The recipe deletes one existing file, path in normal form (no `..`, `./`, `//`), inside `work/`, one argument only (a second path would otherwise ride on the same allow pattern); the adapter grants `just file-delete <write path>` per `write` entry; lint counts it as granted to every role with `write`. Documented in `invariants.md §1` and `split-merge-arguments`. |
| 2026-10-05 | 5 | **`opencode run` hang = open stdin, not the service** (resolves the §11 "background service hang"): the run handler reads stdin to EOF whenever it is not a TTY (`process.stdin.isTTY ? void 0 : await text(process.stdin)`, appended to the message) before contacting any server; an inherited stdin that never closes (here: the agent harness's socket) hangs every run, service or `--standalone`, with only `cli starting` in the log. Isolated in 13 capped runs (stdin `/dev/null` / closing pipe / open pipe / inherited socket × service / standalone × devbox / perl guard / scratch dir): only stdin matters; a 401 from `/api/info` says nothing about it, `service restart` does not help. Fix: the wrapper runs `opencode run` with `</dev/null` when stdin is not a terminal (opt out: `OPENCODE_RUN_STDIN=1`); verified with an inherited socket (1.7 s). Also: a time guard in front of `devbox run` does not stop opencode (put it inside devbox); `InterruptError: All fibers interrupted` is logged after every request and means nothing; the devbox script `opencode` now forwards its arguments (`opencode "$@"`). |
| 2026-10-05 | 5 | **opencode v2 adapter** (`adapters/opencode-v2/`: `generate.ts`, `permissions.ts`, `probe.ts`, `templates/dcp.jsonc`, Makefile `generate`/`check`/`probe`/`probe-live`): renders `opencode.jsonc` (top-level `model`, `default_agent` = the primary role, `skills: ["skills"]` — relative to the working directory, so start opencode in the repo root —, `formatter: false` so annotation XML/Argdown are never reformatted, providers in the native shape with `capabilities.input` from the new manifest model field `vision`, MCP servers with `oauth: false` and `codemode: false` so their tools are `<server>_<tool>` permission actions, DCP pinned to 3.2.0) and `.opencode/agents/<role>.md` (frontmatter + role prompt; header comment "generated — do not edit"). Per role: `* * deny`, then reads (`dir/` → `dir` and `dir/*`), edits, one `just <recipe> *` allow per expanded recipe glob (a leading `*` in a shell pattern would match across the recipe name into the arguments), `just file-delete <write path>`, metacharacter denies (`;`, `&`, `\|`, `>`, `<`, `` ` ``, `$(`, newline; depth only), skills, subagents, question/web, MCP; re-allowed after deny-all: v2's managed tool-output/shell-output dirs (`*/opencode/tool-output/*`, read + external_directory), `glob`/`grep` (v2 matches them against the search pattern, so they cannot be path-scoped: a known limit of read scopes), DCP's `compress` for primary roles (DCP acts only there, `allowSubAgents: false`). Manifest `temperature` goes to the provider `body` (v2 does not send agent-level request overlays yet). `todo` has no v2 tool (v2 dropped `todowrite`); the field renders to nothing. Deleted `.opencode/{tools,plugins,package.json}`, `.nvmrc`; `.opencode/dcp.jsonc` is now generated from the template. Note: `opencode debug agents` resolves against `$HOME`, not the project; the probe reads `opencode api agent.list --param location[directory]=<repo>`. |
| 2026-10-05 | 5 | **Probes** (verify gate): offline matrix, 284 probes per role (reads/edits/deletes on sample paths, every recipe with and without `--root`, quoted recipe names, shell attacks, skills, subagents incl. built-ins, question, web, MCP, `compress`, `execute`, `browser`), evaluated with v2's documented semantics against the rules opencode actually resolves — all 8 roles pass; a deliberately removed rule is caught. Live (`make probe-live`, 1.5 min): granted recipe runs, quoted recipe name and `corpus-fix` denied, own file deleted / foreign file denied, both declared vision models see a PNG through the read tool (open point "images" settled; `kit.mistral-small-4-119b-a8b` refuses to call read on images unless told that it returns images — now said in the mapper and review-lead prompts), granted MCP server callable / ungranted unavailable, `compress` reaches project-manager. **Model IDs** (open point): `make -C adapters models` checks the manifest against the provider's `GET /models`; all three declared models are served. |
| 2026-10-06 | 6 | **CI** (`.github/workflows/ci.yml`, push + PR, `ubuntu-latest`, `jetify-com/devbox-install-action` with cache): `env-doctor`, toolkit tests, `all-validate` on the censorship fixture, `make -C adapters lint`, `make -C adapters/opencode-v2 probe` (includes `check`), `devbox generate devcontainer --force`, then `git status --porcelain` must be empty (catches drift of the generated opencode config, the devcontainer and the lockfiles). Offline only: no provider key in CI; `probe-live` and `make -C adapters models` stay local. `work/` is not checked in CI: a project in progress is not expected to validate. |
| 2026-10-06 | 6 | **Pre-commit hook** (`.githooks/pre-commit`; the devbox init hook sets `core.hooksPath .githooks` if unset): runs only the checks the staged paths touch — `agents/`, `skills/`, `adapters/`, `justfile` → adapters lint + `check`; `toolkit/` → tests; `devbox.{json,lock}` → regenerates `.devcontainer/` and fails if it changed; `work/` → syntax lints of the staged artifacts (`spec-lint`, `spec-validate`, `synopsis-lint`, `map-lint`, `reconstruction-lint FILE...`; D13's LSP replacement). Not `annotation-lint`: it also checks that every corpus file has an annotation, which fails during any run in progress. Checks the working tree, not the index; re-executes itself under `devbox run` outside the devbox shell. Gates the principal's commits only — agents have no git. |
| 2026-10-06 | 6 | Init hook installs with `npm ci` (was `npm install`) as §4 specifies: lockfiles stay untouched, mismatches fail. Offline probe fix: a cold background service (fresh clone, CI) answers `agent.list` with `data: []` while it loads the location; `probe.ts` polls (≤ 60 s). Verified in a fresh clone without `.env` (macOS): every CI step green, working tree clean; hook blocks a broken reconstruction and a stale generated config, passes otherwise. |
| 2026-10-06 | 7 | **`AGENTS.md` is for the analysis agents** (principal decision): opencode v2 loads `AGENTS.md` from the project into the agents' context, and its config docs say the `instructions` key is accepted but not loaded, so it cannot be switched off. Content: only what no role prompt says — what the project is, shell = `just` recipes, "refused actions are expected", state lives in `work/`, one line for template maintainers → `docs/contributing.md`. No pointers to `invariants.md` (every prompt already binds to it) or `work/spec.md` (prompts and skills say when to read it; an upfront pointer would have every role read 228 lines it mostly does not need). |
| 2026-10-06 | 7 | **Docs** (principal decisions on audience and style: one reader per page, plain and short, no meta text): `README.md` rewritten (what you get, quickstart table Codespaces / devcontainer / devbox, agents table, spec tailoring, repo table; 93 → ~70 lines); new `docs/environment.md`, `docs/recipes.md`, `docs/adapters.md`, `docs/contributing.md` (maintainers: what to run after a change, hook, CI; added to the planned set), `toolkit/README.md`, `adapters/opencode-v2/README.md` (pointer); `method/index.md` trimmed (ownership details left to `invariants.md`; `justfile`/`toolkit` entries removed, agents cannot read them; adds `spec.cue`, `attributes.yaml`, `background/`); `.env.example`, CI and hook headers shortened to pointers. Guideline sweep: no stale paths, flags or recipe names. Unverified until Phase 8: the devcontainer and Codespaces quickstarts, and Shift+Tab (opencode v2's `agent.cycle` key) to reach the onboarding agent. |
| 2026-10-06 | 7 | **Recipe table generated**: `adapters/docs.ts` (`make -C adapters docs`) writes recipe, arguments, description (justfile doc comment) and the roles allowed to run it (manifest grants; `principal` = "you only") between markers in `docs/recipes.md`; `make -C adapters lint` runs `docs.ts --check`, so CI and the hook (which now also triggers on `docs/recipes.md`) catch drift. |
| 2026-10-06 | 7 | **Name: Argunauts** (principal decision): the project is named Argunauts; the name records the lineage (the CAA structure and verifiers come from the Argunauts post-training project). The README title is `# Argunauts: [YOUR_PROJECT_TITLE]`, which projects created from the template replace by hand; onboarding does not touch the README. Unchanged: `AGENTS.md` (the brand adds nothing for the agents), the `caa` CLI and `caa-toolkit` (named after the method), `.devcontainer/devcontainer.json` (generated by devbox; a hand-set name would fail the drift check). |
| 2026-10-06 | 8 | **Acceptance runs** in fresh clones of `v2`: censorship in the devcontainer, censorship natively (`devbox shell`), vaccines natively. Each run reached M6 in `work/plan.md`, with `all-validate` and `all-evaluate` green as reported by the agents. The template was fixed between runs (rows below). **Verified by the principal**: the §13 criteria on the final template (a clean run without intervention, `all-validate` green, `all-stats` comparable to the fixture, no refusals of legitimate actions, every step through `just`), the devcontainer, native and Codespaces quickstarts, and Shift+Tab to the onboarding agent (open since Phase 7). The runs' tooling feedback is harvested (row below). |
| 2026-10-06 | 8 | **Bare commands**: agents chained `cd … &&`, pipes and redirects, which v2 refuses (grants are exact `just <recipe> *` patterns), and then concluded the shell was unavailable. `AGENTS.md` now says to run a recipe as a bare command and, after a refusal, to retry in the bare form. Each generated role prompt ends with `## Your recipes`: one line per granted recipe with its arguments and description from the justfile doc comments (`recipeDocs()` in `adapters/manifest.ts`; `file-delete` names the role's write paths). |
| 2026-10-06 | 8 | **Formalization per file**: `formalization-lint` and `-validate` check each argument file on its own, so a symbol used in several files is declared in each, with the identical declaration line (`formalize-smtlib` step 3, `argdown-reconstruction.md`). A cross-file consistency check was considered and deferred; the related check of declared logical relations is drafted as RFC 0005. |
| 2026-10-06 | 8 | **Models**: context lengths as served by KIT (DeepSeek and GLM 512K, Mistral 256K; only in the model descriptions, `/api/v1/models` has no params). Temperature moves from the manifest's top level to each model and is emitted as that model's `body` in `opencode.jsonc`: DeepSeek 1.0, GLM 1.0 (their `generation_config` defaults), Mistral 0.7 (no served default). Live probes: GLM recognizes images, Mistral no longer does (open). |
| 2026-10-06 | 8 | **Environment**: `.env` is created before `devbox shell`, which loads it only at start ("Not authenticated" otherwise; README, `docs/environment.md`, checklists). The `bin/opencode` wrapper starts the TUI and `run` with `--standalone`, a private server that ends with them; the background service (`serve --service`) outlived the shell and kept the environment it was started with. `OPENCODE_SERVICE=1` or `--server` restores the service; `probe.ts` stops a service it started. The devbox init hook re-runs `npm ci` when a `package-lock.json` changed, so a pulled opencode bump (2.0.23 → 2.0.24) reaches existing checkouts. |
| 2026-10-06 | 8 | **Permissions**: `corpus/` added to `read` for mapper, reconstructor and review-lead (all roles now read it; the denied corpus read surfaced in a run). `experimental.subagent_depth: 2` in the generated config, since the manifest's `delegates_to` chains go two levels deep (project-manager → review-lead → reconstructor) and v2's default is 1 (checked live by the principal). The project-manager's definition of done asks for the specialist's own checks instead of `all-validate`, which specialists are not granted (vaccines feedback). |
| 2026-10-06 | 8 | **DCP** (`@tarquinen/opencode-dcp@3.2.0`, latest; §11 open item): its iteration and context-limit nudges are appended to the last message, the assistant's own text, and persist; DeepSeek read one as its own and lost track. Only the turn nudge's role is configurable (`nudgeForce`). Unchanged for now; options are manual mode, higher thresholds or `customPrompts` (upstream #608, #611). |
| 2026-10-06 | 8 | **Tooling feedback fixed, not filed** (principal decision; deviation from §13, which asks for boilerplate issues): feedback was fixed in the template as the runs raised it, so no issues are filed. Harvest of the runs' `work/LESSONS_LEARNED.md` (10 entries; censorship-container recorded none): Most were already fixed by the rows above (shell access, recipe arguments, `all-validate` for specialists) or specific to one run (a stale delegation premise). Fixed now: **unexpressed premises** are marked with `implicit_premises` in the argument's metadata block (`reconstruct-first-pcs` and related skills, `argdown-core.md`), as the framework of reference asks; **`map inspect`** rewritten (row below), so a reviewer without image input gets the structure the PNG shows; **`synopsis lint`** ignores a leading number in section headings. |
| 2026-10-06 | 8 | **`map inspect` prints valid Argdown** (principal decision, modelled on another project's outline): one block per argument or claim, `<Argument>: description` or `[Claim]: text` (Argdown brackets kept everywhere; an argument's gist is its description, not its last conclusion), then all its relations, outgoing (`+>` `->` `_>` `><`) before incoming (`<+` `<-` `<_` `><`). Considered and rejected: a nested Argdown tree, which repeats nodes with several targets and cannot close cycles. Blocks are grouped by connected component (`/* Component n */`, largest first; `/* Isolated */` last for arguments and top-level titled claims the map leaves out) and ranked breadth-first against the edges from the roots (incoming but no outgoing support/attack; `><` does not count), else from the node with most incoming edges; the rest along any edge. Edges come from Argdown's `build-map`, so relations derived from reconstructions are included. Depth is not printed. `Report` gains `text`, printed as is (`--json` carries the outline as that string). `map stats` adds `components` and `isolated`. |
| 2026-10-06 | 8 | **Versioning** (principal decision): Argunauts v2 (this RFC, branch `v2`) is released as **0.1.0**; the repository is private and in early development, so `0.y.z` with `0.y.0` for changes that break an existing project and `0.y.z` for the rest (`docs/contributing.md`). `VERSION` holds the version and `just env-doctor` prints it, since a project created from the template has no tags. Git tags `v<version>` on `main`, notes in GitHub Releases, no changelog file. The Phase 0 tag `v1-final` (never pushed) is renamed `dev0-final`, a name that cannot be read as a release. "opencode v2" and `adapters/opencode-v2` keep their names: they refer to opencode's version. |
| 2026-11-22 | — | **`approve_breaking_changes` defaults to `false`** (principal decision; amends D14): the shipped spec and `spec.cue` let breaking spec changes through, so a run needs no input after the start. The RFCs in `work/rfcs/` still record each change; onboarding asks, and the principal sets `true` to approve them. |
