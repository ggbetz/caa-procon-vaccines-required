# Environment

[Devbox](https://www.jetify.com/devbox) installs every tool from `devbox.json` (versions pinned in `devbox.lock`). The devcontainer and CI use the same file.

| Tool | Used for |
|---|---|
| Node.js 22 | toolkit, Argdown, opencode |
| just | recipes |
| cue | spec, map and annotation constraints |
| z3 | formalization, coherence and grounding checks |
| libxml2 (xmllint) | XSD check of annotation renderings (tests) |
| uv | runs ftfy for `corpus-fix` |
| git, make | hooks, adapter builds |

opencode v2 is pinned in `harness/adapters/opencode-v2/package.json`; qmd (keyword search for `search-*`) in `harness/toolkit/package.json`. The search index lives in `.cache/qmd/` (gitignored); each search refreshes it, `just search-index` rebuilds it.

## Setup

**Devbox.** Install Devbox, then in the repository:

```sh
devbox shell
```

The first start installs Nix and the tools and takes a few minutes. Each start installs the npm dependencies whenever a `package-lock.json` changed (e.g. after pulling an opencode bump), puts `opencode` and `caa` on the `PATH`, and enables the git hook. To run a single command without a shell: `devbox run -- just env-doctor`.

**Devcontainer or Codespaces.** Open the repository in the container, then run `devbox shell` in its terminal. `.devcontainer/` is generated from `devbox.json` (`devbox generate devcontainer`); don't edit it.

Check the setup:

```sh
just env-doctor
```

## API keys

Copy `.env.example` to `.env` and fill it in. `.env` is gitignored; Devbox loads it when the shell starts. It holds secrets only; providers and models are in `models.yaml` ([Models](#models)).

After changing `.env`, restart `devbox shell` and then opencode.

## Models

`models.yaml` sets the LLM providers and models (RFC 0013). opencode regenerates its config from it at every start; nothing else to run.

`models.local.yaml` (gitignored, same format) replaces `models.yaml` when it exists: your own providers, without changing the committed file. Its key variables need not be in `.env.example`.

| Field | Meaning |
|---|---|
| `default` | Model of every role without its own, as `<provider>/<model>` |
| `roles` | Optional: role → model, e.g. `review-lead: openrouter/glm-flash-medium` |
| `screening` | Optional: decision model of the screens, on an `api: systemone` provider ([Decision server](#decision-server)) |
| `providers` | Key: lowercase letters, digits, hyphens (no `/`). Per provider: `name`, `api` (`chat`, default, or `systemone`), `base_url`, `api_key` (`${VAR}` from `.env`; optional for `systemone`), optional `headers` (extra request headers, e.g. `X-HF-Bill-To: <org>` for Hugging Face), `models` |
| per model | `model_id` (ID sent to the provider; default: the key, so one model can be declared twice with different settings, e.g. a `reasoning_effort` for one role), `context`, `output` (tokens), `vision: true` (accepts images, for `just map-export`), `temperature`, `parallel_tool_calls`, `reasoning_effort` (`low`, `medium`, `high`) (default: the provider's) |

`chat` providers must be OpenAI-compatible (chat completions with tool calls, `GET /models`).

Another provider:

| File | Use when | Key variable in |
|---|---|---|
| `models.yaml` | The project uses the provider (committed) | `.env.example` and `.env` |
| `models.local.yaml` | Only you use it; copy `models.yaml` as a start | `.env` |

1. In that file, add the provider under `providers` and point `default` (or a role) to one of its models.
2. Add its key variable as in the table.
3. Check:

   ```sh
   make -C harness/adapters lint     # schema, references, key variable listed
   make -C harness/adapters models   # the provider serves every declared model
   just env-doctor           # the keys of the providers in use are set
   ```

## Decision server

Screens (RFC 0012, `just all-screen`) need a decision model: `screening` in the model config, on a provider with `api: systemone`. They are on in the shipped `work/spec.md` (`screening.enabled`); without `screening`, or with its key empty, `just all-screen` reports `screen.unavailable` and runs nothing. Agents never get `systemone` providers.

```yaml
screening: lmstudio/otel-decision

providers:
  lmstudio:
    name: LM Studio (local)
    api: systemone
    base_url: http://localhost:8000/v1
    concurrency: 4
    models:
      otel-decision: { model_id: otel-2.0-decision-26b-a4b, revision: Q4_K_M }
```

| Field | Value |
|---|---|
| `base_url` | Up to `/v1`; screens post to `<base_url>/systemone` |
| `api_key` | Optional; `${VAR}` from `.env`, sent as `Authorization: Bearer` |
| `concurrency` | Optional; requests in flight (default 8) |
| per model | `model_id`, `revision` (optional; part of the answer cache key) |

| Server | Model |
|---|---|
| vllm-sr | its decision model, e.g. `vllm-sr/d3-ultra-FP8` |
| vLLM (main/nightly, `--logprobs-mode raw_logprobs`) | a model with a systemone readout |
| llama.cpp `llama-server`, LM Studio | a `*_systemone` GGUF; LM Studio lists it as `type: decision` |

`make -C harness/adapters models` checks that the server lists the model (`data[].id` or `models[].name`).

## opencode

Start `opencode` in the repository root. It is a project-local copy: its config, sessions and cache live in `.devbox/opencode-home/`. An opencode installed elsewhere on your machine is not affected.

The launcher starts `opencode` and `opencode run` with a private server (`--standalone`) that ends with them. Other commands (`opencode api`, the probes) use opencode's background service, which keeps running until `opencode service stop`; it uses a port derived from the project path. `OPENCODE_SERVICE=1 opencode` attaches to the background service instead.

## Troubleshooting

| Symptom | Fix |
|---|---|
| Provider rejects requests after you changed `.env` | Restart `devbox shell`, then opencode |
| `env-doctor` warns `doctor.api-key` | Fill in the key in `.env`, restart `devbox shell` |
| opencode does not start after editing `models.yaml` | Fix what the launcher reports; `make -C harness/adapters lint` shows all problems |
| `env-doctor` reports `node_modules missing` | `just env-setup` |
| Warning that `.env` was not found | Create `.env`; the checks work without it, the agents don't |
| `search-*` returns stale or odd hits | `just search-index` |
| `opencode run` hangs when called from a script | Already handled by the launcher; if you pipe a prompt in on purpose, set `OPENCODE_RUN_STDIN=1` |
