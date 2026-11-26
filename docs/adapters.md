# Agents and adapters

Agents and skills are defined independently of the agent framework. An adapter generates the framework's config from them. There is one adapter, for opencode v2.

| Source | Contents |
|---|---|
| `harness/agents/manifest.yaml` | MCP servers, principal steps, and per role: files, recipes, skills, delegation |
| `models.yaml` | Providers, models, default model, models per role (project-owned; [environment.md](environment.md#models)); `models.local.yaml` replaces it if present |
| `harness/agents/roles/<role>.md` | Role prompt |
| `harness/skills/<skill>/SKILL.md` | Skills ([Agent Skills](https://agentskills.io) format) |

Generated, gitignored, never edited by hand: `opencode.jsonc`, `.opencode/agents/*.md`, `.opencode/dcp.jsonc`. The opencode launcher regenerates whatever changed before each session.

After changing a source:

```sh
make -C harness/adapters lint                    # check the sources
make -C harness/adapters/opencode-v2 generate    # regenerate the config
make -C harness/adapters/opencode-v2 probe       # check the permissions opencode resolves
```

| Command | Does |
|---|---|
| `make -C harness/adapters lint` | Checks the manifest and `models.yaml` (and `models.local.yaml`) schemas and references, skill front matter, that every `just` command in a prompt or skill is granted to that role, that every recipe is granted to someone, and that `docs/recipes.md` is current |
| `make -C harness/adapters docs` | Regenerates the recipe table in `docs/recipes.md` |
| `make -C harness/adapters models` | Compares the model IDs in the model config in use with each provider's list (needs `.env`) |
| `make -C harness/adapters/opencode-v2 probe` | Regenerates the config, then compares, per role, the expected effect of ~280 actions (file access, recipes, shell attacks, skills, delegation) with the rules opencode resolves |
| `make -C harness/adapters/opencode-v2 probe-live` | Also runs short live sessions: shell, delete, images, MCP, context pruning (needs `.env`; costs a few requests) |
| `make -C harness/adapters/opencode-v2 e2e` | Runs the agents unattended in a fresh clone and collects results and traces (needs `.env`; about an hour of requests); see [contributing.md](contributing.md#end-to-end-run) |

## Manifest

Top level: `principal` (recipes only you run), `mcp`. `${VAR}` refers to a variable in `.env`; lint requires it in `.env.example`. Models are not part of the manifest: they are in `models.yaml` (RFC 0013).

Per role:

| Field | Meaning |
|---|---|
| `description`, `mode` | `mode` is `primary` (you talk to it) or `subagent` |
| `read`, `write` | Paths; a trailing `/` means the whole tree. `write` includes creating and deleting |
| `recipes` | Recipe names; `*` matches any characters (`annotation-*`) |
| `skills`, `delegates_to`, `mcp` | Names of skills, roles, MCP servers |
| `web`, `question`, `todo` | Web access, asking you questions, a todo list |

## Permissions in opencode v2

Each generated agent file has a list of rules `{action, resource, effect}`. The last matching rule wins; the list starts with "deny everything", then allows what the manifest grants.

- **Shell**: one allow rule per granted recipe, `just <recipe> *`. opencode matches the raw command text and does not undo quoting, so exceptions inside an allowed pattern can be evaded (`--f''ix` does not match `*--fix*`). Allow rules fail closed instead: `just spec-l''int` matches nothing. That is why grants are per recipe name, never per flag, and repairs are separate `*-fix` recipes. Deny rules for `;`, `>`, `$(` and the like add depth. opencode checks each command of a chain (`&&`, `;`) or pipeline (`|`) on its own: one of granted commands runs, one with any other command is refused. There is no deny rule for `|`, so a quoted `|` in an argument (a regex) works. Roles with recipes may end a pipeline with `head` or `tail` (`-n` and a count up to two characters, no file argument).
- **Deleting**: opencode's edit tools cannot delete files, so roles with `write` get `just file-delete <path>`, limited to their write paths.
- **Searching**: opencode's glob and grep match the search pattern, not a path, so they cannot be scoped; no role has them. Every role gets `just file-grep PATH PATTERN` and `just file-glob PATH PATTERN` instead, limited to its read paths (`just file-grep work/*`). PATH comes first, and the toolkit refuses `..`, hidden segments and symlinks, so the prefix covers exactly that tree. `read` is scoped.
- **Context pruning**: the plugin's `compress` tool is allowed for primary roles only.
- Patterns must not contain `\`; opencode reads it as `/`.

`AGENTS.md` in the repository root is loaded by opencode into every agent's context. Keep it short.

## A new adapter

Add `harness/adapters/<framework>/` with a Makefile providing `generate` and `check`, read the sources with `harness/adapters/manifest.ts`, and translate the manifest's permissions as strictly as the framework allows. Add its `check` to `.github/workflows/ci.yml` and `.githooks/pre-commit`.
