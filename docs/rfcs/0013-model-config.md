---
title: "RFC 0013: Model configuration"
status: implemented
owner: principal (template maintainer)
---

# RFC 0013: Model Configuration

## Status

**Implemented (2026-11-17).** All of §7; checks of §10 pass except
`probe-live` (not run). Open question §9.3 remains. Amends RFC 0004
§10 (manifest schema) and RFC 0010 §5.1 (pi mapping).

**Amended (2026-11-24).** `models.local.yaml` (gitignored, same format)
replaces `models.yaml` when present, for the user's own providers (§4).
The generated opencode config is gitignored instead of checked in; the
launcher renders it before each session, and `make -C adapters/opencode-v2
check` is removed (§6.1, §6.2).

**Amended (2026-11-26).** Providers take `api: chat` (default) or
`api: systemone`; top-level `screening` names the decision model of the
screens (RFC 0012 §5.5). Generators skip `systemone` providers; lint
checks that `screening` points to one and that chat-only fields stay on
chat providers.

## Terms

| Term | Meaning |
|---|---|
| template-owned | Changed by template maintainers; the same in every project; replaced wholesale on a template upgrade |
| project-owned | Changed by the project; never overwritten by a template upgrade |
| model reference | `<provider>/<model>`, e.g. `ki-toolbox-scc/kit.deepseek-v4-flash` |

## 1. Problem

- `agents/manifest.yaml` mixes two kinds of content. Roles, permissions,
  recipes, skills, delegation and MCP servers define the method's division
  of labour. Providers, the default model and per-role models are
  deployment choices.
- Every project changes the deployment part: the shipped provider (KIT
  KI-Toolbox) is institutional. A project that edits providers edits the
  same file the maintainers evolve, so adopting a newer template version
  conflicts in `agents/manifest.yaml`.
- Per-role models sit inside the role definitions (`roles.<role>.model`),
  so choosing a model per role means editing a role.
- Switching provider takes four steps across two files: edit the manifest,
  edit `.env.example`, regenerate, probe ([docs/setup.md](../setup.md)
  step 3).

## 2. Aim

1. Providers and models live in one project-owned file; the manifest holds
   template-owned content only.
2. `.env` holds secrets only.
3. Changing the model config needs no manual regeneration.
4. Per-model settings stay typed and linted: `context`, `output`,
   `vision`, `temperature`.
5. Adapters stay framework-neutral: opencode and pi read the same sources.

Not in scope: providers that are not OpenAI-compatible; choosing models
from `.env` (§8).

## 3. Ownership

| Template-owned | Project-owned |
|---|---|
| `agents/`, `skills/`, `method/`, `toolkit/`, `adapters/`, `docs/`, `justfile`, `AGENTS.md` | `corpus/`, `work/`, `models.yaml`, `.env`, `.env.example`, `README.md` |

Generated files (`opencode.jsonc`, `.opencode/`) follow from both and are
regenerated, never merged.

`.env.example` is project-owned because it lists the key variables of the
project's providers (§5).

## 4. `models.yaml`

At the repository root, next to `.env`. The analysis agents never read it;
no role is granted it.

```yaml
# Providers and models (RFC 0013). Keys go in .env.
default: ki-toolbox-scc/kit.deepseek-v4-flash

roles: # optional; per role a model reference
  # mapper: ki-toolbox-scc/kit.glm-5.3-flash

providers:
  ki-toolbox-scc:
    name: KIT KI-Toolbox (SCC)
    base_url: https://ki-toolbox.scc.kit.edu/api/v1 # OpenAI-compatible
    api_key: ${KI_TOOLBOX_API_KEY}
    models:
      kit.deepseek-v4-flash: { context: 512000, temperature: 1.0 }
      kit.mistral-small-4-119b-a8b: { context: 256000, vision: true, temperature: 0.7 }
      kit.glm-5.3-flash: { context: 512000, output: 32768, vision: true, temperature: 1.0 }
```

| Field | Meaning |
|---|---|
| `default` | Model reference for every role without its own |
| `roles` | Role name → model reference |
| `providers` | As today in the manifest: `name`, `base_url`, `api_key`, `models` with `context`, `output`, `vision`, `temperature` |

`${VAR}` is allowed in `api_key` only and refers to `.env`.

### Lint (`make -C adapters lint`)

- schema of `models.yaml`;
- `default` and every `roles` value are declared under `providers`;
- every key of `roles` is a role in the manifest;
- every `${VAR}` is listed in `.env.example`.

## 5. Manifest and `.env`

- The manifest loses the top-level `model`, `providers` and the per-role
  `model`. Its header points to `models.yaml`.
- `.env` holds secrets only: provider keys (incl. the decision server's),
  `CONTEXT7_API_KEY`. Base URLs are plain values in `models.yaml`.
- `.env.example` lists the key of every provider in `models.yaml` and the
  optional keys. Adding a provider means adding its key there.

## 6. Generation

### 6.1 opencode

| Source | Output |
|---|---|
| `models.yaml` `providers` | `opencode.jsonc` `providers` (unchanged shape) |
| `models.yaml` `default` | `opencode.jsonc` `model` |
| `models.yaml` `roles`, else `default` | `model:` in each `.opencode/agents/<role>.md` (as today: every agent file names its model; no reliance on inheritance) |
| `agents/manifest.yaml` | everything else (unchanged) |

Generated files are gitignored (amended 2026-11-24; previously checked in
and guarded by `make -C adapters/opencode-v2 check`). The launcher renders
them before each session; `probe` renders them first.

### 6.2 Regeneration

- The launcher (`adapters/opencode-v2/bin/opencode`) runs `generate`
  before starting opencode. `generate` writes only files whose content
  changed and prints the changed paths.
- The pre-commit hook adds `^models\.yaml$` and `^\.env\.example$` to the
  paths that trigger `make -C adapters lint` and
  `make -C adapters/opencode-v2 check`.

### 6.3 pi (RFC 0010)

RFC 0010 §5.1 reads `providers` and models from `models.yaml` instead of
the manifest; the mapping itself is unchanged.

## 7. Changes

| File | Change |
|---|---|
| `models.yaml` | New; content of today's manifest `model` and `providers` |
| `agents/manifest.yaml` | Remove `model`, `providers`; header comment |
| `adapters/manifest.ts` | Schema and loader for `models.yaml`; manifest schema without models |
| `adapters/lint.ts` | Checks of §4 |
| `adapters/opencode-v2/generate.ts` | Read `models.yaml`; write only changed files |
| `adapters/opencode-v2/bin/opencode` | Run `generate` before starting |
| `adapters/models.ts`, `adapters/opencode-v2/probe.ts` | Read providers from `models.yaml` |
| `.githooks/pre-commit` | Trigger paths (§6.2) |
| `toolkit` (`env-doctor`) | Warn if the key of the default or a role's provider is empty |
| Docs | README step 1, `docs/environment.md`, `docs/adapters.md`, `docs/setup.md` step 3, RFC 0004 §10 note |

## 8. Alternatives

| Alternative | Rejected because |
|---|---|
| Keep providers in the manifest; base URL and model from `.env` (`LLM_MODEL`, `{env:…}`) | Two places to choose a model; `.env` can carry strings only, so numbers, `vision` and per-role models stay in the template-owned manifest |
| One generic provider defined entirely in `.env` | No `vision`, `temperature`, exact `context` or per-role models: `{env:…}` can only fill string positions in `opencode.jsonc` |
| `agents/models.yaml` | Looks like a template internal; users edit it, so it belongs at the root next to `.env` |
| `config.yaml` | Invites unrelated settings; project settings already live in `work/spec.md` |

## 9. Open questions

1. ~~Start-up cost of `generate` in the launcher.~~ Resolved: about 0.3 s;
   no stamp needed. The launcher reports regenerated files on stderr, so
   `opencode run --format json` output stays clean.
2. ~~Should `env-doctor` also run the models check?~~ Resolved: no.
   `env-doctor` stays offline (CI, no keys) and in the toolkit; it checks
   the keys locally. `make -C adapters models` runs in setup
   (`docs/setup.md` step 3) and in the prepare step of `e2e.sh`, before an
   hour of requests.
3. Template upgrades: a recipe or documented procedure that replaces the
   template-owned paths (§3) from a newer template version.

## 10. Checks

- `make -C adapters lint`, `make -C adapters/opencode-v2 check`,
  `make -C adapters/opencode-v2 probe`, toolkit tests: pass.
- Generated output identical to today's for the shipped `models.yaml`.
- Editing `default` in `models.yaml` and starting `opencode` changes the
  model in `opencode.jsonc` and every agent file without a manual step.
- `make -C adapters/opencode-v2 probe-live` passes.
