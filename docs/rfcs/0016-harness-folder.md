---
title: "RFC 0016: harness/ folder"
status: implemented
owner: principal (template maintainer)
---

# RFC 0016: harness/ Folder

## Status

**Implemented (2026-11-23).** Amends RFC 0004 §3 (target layout).

## Terms

| Term | Meaning |
|---|---|
| template-owned | Changed by template maintainers; replaced wholesale on a template upgrade (RFC 0013) |
| project-owned | Changed by the project; never overwritten by a template upgrade (RFC 0013) |
| harness | The template-owned machinery that runs the agents: definitions, skills, checks, adapters |

## 1. Problem

- The root held nine folders. Four of them are machinery (`agents/`,
  `skills/`, `toolkit/`, `adapters/`), next to the analysis (`corpus/`,
  `method/`, `work/`, `runs/`) and the docs.
- From the root you cannot see which folders a template upgrade replaces
  and which belong to the project.

## 2. Decision

`agents/`, `skills/`, `toolkit/` and `adapters/` move into `harness/`.

```
AGENTS.md  README.md  LICENSE  VERSION  justfile  models.yaml
opencode.jsonc  .opencode/  .env.example  devbox.json  devbox.lock
corpus/  method/  work/  runs/  docs/
harness/
  agents/  skills/  toolkit/  adapters/
```

## 3. What stays at the root

| Path | Why |
|---|---|
| `models.yaml` | project-owned (RFC 0013) |
| `runs/` | project-owned run logs (RFC 0014) |
| `justfile` | agents run bare `just <recipe>` from the root |
| `AGENTS.md`, `opencode.jsonc`, `.opencode/` | opencode reads them from the root |
| `devbox.json`, `devbox.lock` | Devbox reads them from the root |

## 4. Changes

- Root detection one level deeper: `harness/adapters/manifest.ts`
  (`ROOT`), `harness/adapters/opencode-v2/run-log.ts`, `bin/opencode`,
  `harness/toolkit/src/env.ts` (`VERSION`, `models.yaml`),
  `harness/toolkit/tests/setup.ts`.
- Path prefixes in `justfile`, `devbox.json` (init hook, `PATH`),
  `.githooks/pre-commit`, CI, the adapters, the toolkit tests, docs.
- opencode loads skills from `harness/skills` (`opencode.jsonc`,
  generated).
- Template version 0.3.0: every path into the four folders changes.

## 5. Migrating a project

1. Pull the template changes. `git mv agents skills toolkit adapters harness/`
   if the merge did not move them.
2. Delete stale `node_modules/` left at the old paths, then `devbox shell`
   (the init hook installs at the new paths).
3. `just env-doctor`, `make -C harness/adapters/opencode-v2 check`.

RFCs 0001–0015 keep the old paths; they record their time.
