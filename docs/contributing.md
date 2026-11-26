# Contributing

Work inside `devbox shell` ([environment.md](environment.md)). Design decisions are recorded in [docs/rfcs/](rfcs/); RFC 0004 describes the layout, RFC 0016 the `harness/` folder.

## What to run after a change

| You changed | Run |
|---|---|
| `harness/agents/`, `harness/skills/`, `models.yaml` | `make -C harness/adapters lint`, `make -C harness/adapters/opencode-v2 generate` |
| `justfile` | the same, plus `make -C harness/adapters docs` |
| `harness/toolkit/` | `npm run typecheck --prefix harness/toolkit`, `npm test --prefix harness/toolkit` |
| `devbox.json` | `devbox install`, `devbox generate devcontainer --force` |
| permissions or the opencode version | `make -C harness/adapters/opencode-v2 probe-live` |
| run logs (`harness/adapters/run-log.ts`, `harness/adapters/opencode-v2/run-log.ts`, `bin/opencode`) or the opencode version | `make -C harness/adapters/opencode-v2 test` |
| `method/examples/censorship/` | `just all-validate --root method/examples/censorship` |
| prompts, skills, recipes, before a release | [end-to-end run](#end-to-end-run) |

## Bumping opencode

Stable releases only (`npm view @opencode/cli dist-tags`, tag `latest`), one bump per commit. Run everything in `devbox shell` from the repository root.

1. Read the release notes since the pinned version: permissions, agent config, `service`, `run`, `--standalone`, `api agent.list`.
2. `npm install -D -E @opencode/cli@<version> --no-audit --no-fund --prefix harness/adapters/opencode-v2`. Only `harness/adapters/opencode-v2/package.json` and `package-lock.json` change; the lockfile keeps all platform packages.
3. `opencode service stop`
4. `make -C harness/adapters/opencode-v2 generate`.
5. `make -C harness/adapters/opencode-v2 probe-live` (offline only: `probe`).
6. By hand: `opencode` starts and ends its private server, `opencode run "hi"` from a script does not hang.

Other checkouts install the new version at their next `devbox shell`.

## End-to-end run

Runs the agents unattended on a fresh clone with a real model: the only test of prompts, skills, permissions and recipes together. Costs LLM requests; about an hour for `corpus/vaccines.md`.

```sh
make -C harness/adapters/opencode-v2 e2e
```

[`e2e.sh`](../harness/adapters/opencode-v2/e2e.sh) clones the template next to this checkout, copies `.env` and the git-ignored files in `method/background/` (local textbook copies), runs `env-doctor`, the models check (`make -C harness/adapters models`) and `corpus-fix`, sets `approve_breaking_changes: false` (and with `SCREENING=0` `screening: {enabled: false}`) in `work/spec.md`, runs `spec-validate`, then the project-manager in a loop of fresh runs until `all-validate` is green and every milestone in `work/plan.md` is ticked, then `all-validate` and `all-stats`, exports every session trace and stops the opencode service. Editing the script during a run does not affect the run.

| Variable | Effect |
|---|---|
| `SRC=local` | clone this checkout (committed state, plus the git-ignored files in `method/background/`) instead of GitHub |
| `E2E_DIR=<dir>` | output folder instead of `../e2e-<timestamp>` |
| `PREPARE=1` | stop before the run (no LLM requests) |
| `SCREENING=0` | set `screening: {enabled: false}` in `work/spec.md` (RFC 0012). Default: the screens run if the model config names a `screening` model and its server answers one request before the run; if it does not, they are turned off and `summary.txt` says why. A rejected key stops the run |
| `SCREENING=1` | as the default, but stop if the decision server does not answer |
| `CLEAN=1` | delete the clone at the end |
| `MAX_RUNS=<n>` | runs (default 3), each a fresh project-manager session with its subagents, all with the same prompt (the project-manager resumes from `work/plan.md`); after a provider quota error, the next starts once the quota resets (waits at most an hour); stops early if a run changes nothing in `work/` |
| `RESUME=<dir>` | absolute path of an earlier output folder: skip clone and prepare, run the loop in its `repo/` (`MAX_RUNS` counts the new runs; session titles continue the numbering), then the final steps; for a stopped run or after `PREPARE=1`. `SRC`, `E2E_DIR`, `SCREENING` are ignored |

- Stop a run: kill the `make … e2e` process and its children (Ctrl-C), check that no `opencode serve` is left. A stopped run's output stays in `run.segment`; `RESUME` appends it to `run.log`. Subagent jobs cut off midway may leave half-edited files in `work/`.
- Resume: `RESUME=$PWD/../e2e-<timestamp> MAX_RUNS=2 make -C harness/adapters/opencode-v2 e2e`.
- Custom corpus: on a branch `e2e/<name>` (never `main`), replace the files in `corpus/` (every `*.md` is analysed), commit, run with `SRC=local`; the clone checks out the current branch, `corpus-fix` normalizes it there.

| Output | Content |
|---|---|
| `summary.txt` | source commit (`resumed` if so); screening on or off; exit codes of the loop, `all-validate`, `all-stats`; duration and runs of the last loop, runs in all; open milestones; number of sessions (project-manager and subagents); silent stops (turns ending without a tool call or a report: dropped tool call, waiting note), with session IDs; run logs: runs, human turns, tool calls, tokens, and whether the token totals equal the sum over `traces/` |
| `run.log` | all runs (project-manager JSON events), in order |
| `validate.txt`, `stats.txt` | `all-validate`, `all-stats` |
| `runs/` | run logs and event logs (RFC 0014), `stats.json` |
| `traces/` | `sessions.tsv` (id, agent, title) and `<id>.json` per session |
| `work/` | copy of the clone's `work/` |
| `repo/` | the clone, incl. opencode's state in `.devbox/opencode-home/` |
| `e2e.log` | the script's own output |

- `opencode session list` shows no subagent sessions; the script reads them from opencode's database with `sqlite3`.
- Read `work/plan.md`, `work/LESSONS_LEARNED.md` and the traces for refused commands, skills not loaded and repeated failures; harvest `LESSONS_LEARNED.md` → "Tooling and method feedback".

## Pre-commit hook

`.githooks/pre-commit` runs the checks for the paths you staged:

| Staged | Check |
|---|---|
| `harness/agents/`, `harness/skills/`, `harness/adapters/`, `justfile`, `docs/recipes.md` | adapters lint (incl. recipe table), generated config current, run-log tests (`make -C harness/adapters/opencode-v2 test`) |
| `harness/toolkit/` | toolkit tests |
| `devbox.json`, `devbox.lock` | devcontainer current |
| `work/` | lint of the staged artifacts (spec, synopsis, map, reconstructions) |

Devbox enables it on the first `devbox shell` (`git config core.hooksPath .githooks`). It checks the working tree, not the staged version. Skip it once with `git commit --no-verify`.

## CI

`.github/workflows/ci.yml` runs on pushes to `main` and on pull requests, on Linux, without API keys: `env-doctor`, toolkit tests, `all-validate` on the example, adapters lint, `probe`, and finally a check that nothing generated changed. `work/` is not checked; a project in progress is not expected to pass.

## Releases

`VERSION` holds the template version (`just env-doctor` prints it), so a project created from the template knows its base. Versions follow semantic versioning; while it is `0.y.z`:

| Bump | When |
|---|---|
| `0.y.0` | An existing project breaks: a recipe renamed or removed, `work/` layout, schemas or spec front matter changed incompatibly, a new check that fails existing artifacts |
| `0.y.z` | Everything else: fixes, new recipes, skills or checks that only warn, prompt and docs changes, dependency bumps |

To release: bump `VERSION` on `main`, tag `v<version>` and create a GitHub Release with short notes.
