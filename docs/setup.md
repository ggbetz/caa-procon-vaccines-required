# Setting up a project

Instructions for an AI coding agent that sets up a new argumentation analysis project from this template, from an empty folder to a running analysis. Work through the steps in order. Each step ends with a check; don't move on until it passes.

## Rules

- **Ask the user, don't guess**, for everything in step 0. They decide about the project. You set it up.
- **Never read, print or commit API keys.** The user writes them into `.env` themselves.
- **Run project commands through Devbox**, from the repository root: `devbox run -- <command>`, e.g. `devbox run -- just env-doctor`. `devbox shell` is interactive; leave it to the user.
- **Don't touch `harness/`, `method/` or the generated files** (`opencode.jsonc`, `.opencode/`). The project's own files are `corpus/`, `work/`, `models.yaml`, `.env`, `.env.example` and `README.md`.
- **`AGENTS.md` doesn't apply to you.** It holds the rules for the analysis agents that run inside opencode.

## 0. Ask the user

Ask everything in one message:

| Question | Default |
|---|---|
| Repository name and GitHub owner; private or public? | private, under the user's account |
| Where are the texts to analyse (files, URLs, folder)? | — |
| LLM provider and model; is the API key ready? | OpenRouter, `z-ai/glm-5.3-flash` |
| Kind of analysis: systematic (plausibility first), exegetic (fidelity to the text first), constructive (develops its own arguments from the texts), or tailored in an interview? | systematic |
| Approve breaking spec changes during the run, or let them through? | let them through |
| Is there a decision model for screens (`screening` in `models.yaml`)? | no |
| Start the analysis interactively in opencode or unattended? | interactive |

The profiles are described in `method/profiles/`. A corpus the size of `corpus/vaccines.md` (about 2,400 words) takes about an hour unattended.

## 1. Create the repository

The template is `debatelab/argunauts-starter`; `gh` must be logged in as the user.

```sh
gh repo create <owner>/<name> --template debatelab/argunauts-starter --private --clone
cd <name>
```

Use `--public` if the user chose a public repository. Without `gh`, clone the template, delete `.git` and run `git init`; then the project starts without the template's history.

**Check:** `git remote -v` shows the user's repository, not `debatelab/argunauts-starter`.

## 2. Install the environment

| Environment | Setup |
|---|---|
| Devbox (local) | Check with `devbox version`. If it's missing, the user installs it (<https://www.jetify.com/devbox>); the installer may ask for sudo |
| GitHub Codespaces, devcontainer | Devbox is preinstalled |

The first `devbox run` installs Nix, the tools and the npm dependencies, and takes a few minutes.

```sh
devbox run -- just env-doctor
```

If it reports `node_modules missing`: `devbox run -- just env-setup`, then `env-doctor` again. A warning that `.env` is missing is expected until step 3.

**Check:** `env-doctor` reports no errors except the missing `.env`.

## 3. Configure the provider

```sh
cp .env.example .env
```

### With OpenRouter (the default)

The user writes the key into `OPENROUTER_API_KEY` in `.env`. Nothing else to do.

### With another provider

Providers and models are in `models.yaml`. For a provider only this user should use, put the same steps in `models.local.yaml` (gitignored, replaces `models.yaml`; key only in `.env`, not `.env.example`). Only OpenAI-compatible APIs work (chat completions with tool calls, `GET /models`), e.g. OpenAI. The model needs tool calling and a long context; the shipped model has 1M tokens. `vision: true` is optional: it lets the agents view the map rendered by `just map-export`.

1. In `models.yaml`, replace the provider under `providers:` and set `default:` to `<provider-id>/<model-id>`:

   ```yaml
   default: openai/<model-id>

   providers:
     openai:
       name: OpenAI
       base_url: https://api.openai.com/v1
       api_key: ${OPENAI_API_KEY}
       models:
         <model-id>: { context: <tokens>, vision: <true|false> }
   ```

   Optional, a different model for one role: `roles: { mapper: openai/<other-model-id> }`, with that model declared under `models`.
2. In `.env.example`, replace `OPENROUTER_API_KEY=` with the new variable (`OPENAI_API_KEY=`); lint requires every `${VAR}` of `models.yaml` there. Do the same in `.env`; the user fills in the key.
3. Check:

   ```sh
   devbox run -- make -C harness/adapters lint
   devbox run -- make -C harness/adapters models
   ```

opencode regenerates its config (gitignored) from `models.yaml` at every start.

### Optional keys

| Variable | Effect |
|---|---|
| `CONTEXT7_API_KEY` | Documentation lookups for the research-assistant |
| Key of the `screening` provider | Screens on a decision server (RFC 0012, [environment.md](environment.md#decision-server)); without `screening`, `just all-screen` reports `screen.unavailable` and the run goes on |

`devbox run` reads `.env` at every start; an open `devbox shell` or opencode has to be restarted after changes.

**Check:** `devbox run -- just env-doctor` passes without `doctor.api-key` warnings. With another provider, `make -C harness/adapters models` lists every model as `served`.

## 4. Put in the corpus

1. Remove the sample text: `git rm corpus/vaccines.md`. Every `*.md` in `corpus/` is analysed.
2. Convert each source document to one Markdown file, `corpus/<slug>.md` (lowercase, hyphens):

   | Rule | |
   |---|---|
   | Wording | Exactly the source text: no summarizing, paraphrasing or correcting |
   | Paragraphs | One paragraph per line, blank line between paragraphs; join lines broken in the source and undo hyphenation at line ends |
   | Headings | Markdown headings (`#`, `##`) for the document's title and sections |
   | Remove | Page numbers, running heads and footers, navigation, ads, cookie banners |
   | Keep | Footnotes and references, as plain text at the end |

   Use whatever converter is available (`pandoc`, `pdftotext`, a web fetch) and compare the result with the source by sampling passages. For scanned PDFs without a text layer, ask the user for a text version.
3. Normalize, then inspect:

   ```sh
   devbox run -- just corpus-fix
   devbox run -- just corpus-stats
   devbox run -- just corpus-inspect
   ```

Annotations match text against the corpus. After this step the corpus doesn't change any more.

**Check:** `devbox run -- just corpus-lint` reports nothing; `corpus-stats` shows the expected files and word counts; `corpus-inspect` shows sensible headings.

## 5. Adjust the spec

`work/spec.md` ships as a complete, valid spec (systematic profile). Edit only its front matter:

| Field | Value |
|---|---|
| `subtitle` | `"Project: <project title>"` |
| `approve_breaking_changes` | `false` (shipped; no questions during the run; required for an unattended run) or `true` (the user approves breaking spec changes) |
| `screening` | `{enabled: false}` without a decision server, to keep the run quiet; otherwise leave as is |

Also, in `README.md`, replace `[YOUR_PROJECT_TITLE]` in the title, and `debatelab/argunauts-starter` in the badge links below it with `<owner>/<name>`.

For the exegetic or constructive profile, or other tailoring, the user runs the onboarding agent in step 7. It interviews them and writes the spec. Don't edit the spec body yourself.

**Check:** `devbox run -- just spec-validate` passes.

## 6. Commit

```sh
git add -A
git commit -m "Set up project: corpus, models, spec"
git push
```

The pre-commit hook checks the staged files. If it fails, fix the cause, don't skip the hook. Make sure `.env` is not staged (it's gitignored).

**Check:** `git status` is clean; `.env` is not in `git ls-files`.

## 7. Start the analysis

### Interactive

Hand over to the user with these steps:

1. `devbox shell`, then `opencode`.
2. Optional, for tailoring (step 5): switch to the onboarding agent with Shift+Tab and answer its questions; then switch back to the project-manager.
3. Tell the project-manager: *Run the comprehensive argumentation analysis of the corpus.*

### Unattended

Requires `approve_breaking_changes: false` (shipped) and no onboarding. Run the project-manager in fresh sessions, each with the same prompt, until the analysis is complete. It resumes from `work/plan.md`:

```sh
devbox run -- opencode run --agent project-manager --title "run 1" "Run the comprehensive argumentation analysis of the corpus without asking the user."
```

After each session:

| Condition | Next |
|---|---|
| `devbox run -- just all-validate` passes and `work/plan.md` has no open milestone (no line starting `- [ ] **M` or `- [~] **M`, same for `**R`) | Done |
| The session ended on a provider quota error | Wait until the quota resets, then continue |
| The session changed nothing in `work/` | Stop and report to the user |
| Otherwise | Next session with the same command (`--title "run 2"`, …) |

At the end, stop opencode's background service: `devbox run -- opencode service stop`.

### Run logs

When opencode exits (TUI or `opencode run`), it writes a run log for each new or updated session to `runs/` (RFC 0014): models, roles, sessions, tokens, tool calls and human turns, no message content. `devbox run -- just run-log` writes the ones missed after a crash. Commit `runs/*.json` and `runs/*.events.jsonl` with the project; session titles are kept, so check them first. `runs/stats.json` holds the totals and is not committed.

### Showcase

To publish the analysis in the gallery: fill in `showcase.yaml` (template in `method/templates/showcase.yaml`), commit, tag `showcase-<n>`, `devbox run -- just showcase-export`, then `gh release create showcase-<n> showcase.tar.gz` ([recipes.md](recipes.md#showcase-release)).

## 8. Report

Tell the user:

- where the repository is and what you configured (provider, model, profile, approval, screening);
- the corpus files with their word counts;
- how the run was started and, if unattended, its status: `devbox run -- just all-validate`, `devbox run -- just all-stats`, open milestones in `work/plan.md`;
- where the results are:

| Path | Contents |
|---|---|
| `work/plan.md` | The project-manager's plan and milestones |
| `work/annotations/` | Annotated texts |
| `work/reconstructions/main.argdown` | Entry point of the Argdown files (open in the Argdown editor) |
| `work/reconstructions/map.argdown` | Argument map |
| `work/reconstructions/arguments/` | Reconstructions and formalizations |
| `work/LESSONS_LEARNED.md` | Problems the agents ran into |
| `runs/` | Run logs: models, sessions, tokens; totals in `runs/stats.json` |
