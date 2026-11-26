---
title: "RFC 0014: Run log"
status: implemented
owner: principal (template maintainer)
---

# RFC 0014: Run Log

## Status

**Implemented** (§8; checks §12 in `adapters/opencode-v2/tests/`).
Relation to RFC 0006, 0011 and 0015 in §7.

## Terms

| Term | Meaning |
|---|---|
| session | One agent conversation in the runtime (opencode: one `ses_…`); a delegation opens a child session |
| run | A root session (no parent) with all its descendant sessions |
| run log | One JSON file per run in `runs/` (§4) |
| event log | One JSONL file per run in `runs/`: model responses, tool calls, human turns, with times (§4.2) |
| run stats | `runs/stats.json`, totals over all run logs (§5) |
| exporter | Adapter code that reads the runtime's session store and writes run logs and run stats (§6) |
| human turn | A user message in a root session |

## 1. Problem

- Nothing records how a CAA was made or what it cost: models per role,
  dates, sessions, tokens, human turns.
- `models.yaml` shows the current models, not the ones that ran. It can
  change during a project.
- opencode keeps sessions in `.devbox/opencode-home/data/opencode/opencode.db`:
  local, git-ignored, in an internal schema. A fresh clone has no history.
- Only `adapters/opencode-v2/e2e.sh` exports sessions (full transcripts in
  `traces/`), and only for e2e runs.
- The gallery (RFC 0015), the dashboard (RFC 0006) and model comparisons
  need this data in a stable form.

## 2. Aim

1. Every run is recorded, interactive or unattended, with no manual
   step.
2. The record is small, adapter-neutral and committed with the project.
3. No agent role can read or write it.
4. It holds no message content, absolute paths or secrets.
5. Run stats show which models and roles ran, how many sessions, tokens
   and human turns, and over which dates.
6. Event logs hold what the dashboard's activity view needs
   (RFC 0006 §6.3): when each agent worked, tokens over time, tool calls
   and their outcome, human turns.

Not in scope: full transcripts (they stay in the runtime's store and in
e2e `traces/`), the dashboard, the gallery.

## 3. Location and access

| Path | Content | Ownership |
|---|---|---|
| `runs/<started>-<root-session-id>.json` | Run log, `<started>` as `YYYYMMDD-HHMM` (UTC) | project-owned, committed |
| `runs/<started>-<root-session-id>.events.jsonl` | Event log | project-owned, committed |
| `runs/stats.json` | Run stats | generated, git-ignored |

- No role may read or write `runs/`: it is outside `work/` and on no
  allow-list in `agents/manifest.yaml`. `make -C adapters lint` fails if
  a role grants it.
- A template upgrade never touches `runs/`.
- The exporter writes the files; the principal commits them.

## 4. Run log and event log

### 4.1 Run log

```json
{
  "schema": 1,
  "id": "ses_e0647b2f4ffeAPd4GhGVuzpWzs",
  "adapter": { "name": "opencode-v2", "runtime": "opencode 2.x.y" },
  "template": { "version": "0.2.0", "commit": "40893e9", "dirty": false },
  "client": "run",
  "label": "e2e",
  "started": "2026-11-20T17:09:27Z",
  "ended": "2026-11-20T19:22:20Z",
  "human_turns": 1,
  "sessions": [
    {
      "id": "ses_e0647b2f4ffeAPd4GhGVuzpWzs",
      "parent": null,
      "role": "project-manager",
      "title": "e2e 1",
      "outcome": "succeeded",
      "started": "2026-11-20T17:09:27Z",
      "ended": "2026-11-20T19:22:20Z",
      "models": {
        "ki-toolbox-scc/kit.glm-5.3-flash": {
          "messages": 114,
          "tokens": { "input": 1104006, "output": 58383, "reasoning": 16375, "cache_read": 6700803, "cache_write": 0 }
        }
      },
      "tool_calls": 140,
      "tool_failures": 2,
      "tool_refusals": 1
    }
  ]
}
```

| Field | Source / rule |
|---|---|
| `template.version` | `VERSION` |
| `template.commit`, `dirty` | `git rev-parse --short HEAD`; `dirty` = changes outside `work/` and `runs/` |
| `client` | `tui` or `run` (launcher argument) |
| `label` | `$CAA_RUN_LABEL`, else `null`; `e2e.sh` sets `e2e` |
| `human_turns` | `user` messages in the root session; the first is the prompt |
| `started`, `ended` | Root session created; latest update over the run's sessions. Per session: created, updated |
| `sessions[].models` | Grouped by model reference per assistant message; a session that switches models has several keys |
| `tool_refusals` | Tool calls the sandbox refused (opencode: error type `permission.rejected`) |
| `tool_failures` | Other tool errors (opencode: `tool.execution`) |

Left out: message text, tool inputs and outputs, `location.directory`,
`projectID`, cost. The runtime reports `0` both for free models and for
models without a price, so run logs record tokens only; the gallery and
the dashboard compute cost from their own price tables.

Continuing a session (`opencode --continue`) rewrites its run log and
event log.

### 4.2 Event log

One JSON object per line, in time order. The first line names the run.
Times are ISO 8601 UTC with milliseconds.

```jsonl
{"t":"log","schema":1,"run":"ses_e0647b2f4ffeAPd4GhGVuzpWzs"}
{"t":"human","session":"ses_e0647b2f4ffeAPd4GhGVuzpWzs","at":"2026-11-20T17:09:40.710Z"}
{"t":"step","session":"ses_e0647b2f4ffeAPd4GhGVuzpWzs","start":"2026-11-20T17:09:40.715Z","end":"2026-11-20T17:10:02.302Z","model":"ki-toolbox-scc/kit.glm-5.3-flash","tokens":{"input":324,"output":24,"reasoning":101,"cache_read":6257,"cache_write":0},"finish":"tool-calls"}
{"t":"tool","session":"ses_e0647b2f4ffeAPd4GhGVuzpWzs","start":"2026-11-20T17:10:02.156Z","end":"2026-11-20T17:10:02.276Z","tool":"shell","recipe":"map-validate","status":"ok"}
{"t":"tool","session":"ses_e0647b2f4ffeAPd4GhGVuzpWzs","start":"2026-11-20T17:10:05.001Z","end":"2026-11-20T17:24:11.840Z","tool":"subagent","role":"annotator","child":"ses_e0646b881ffee7C4sjzLKTZ9hB","status":"ok"}
```

| Type | Fields | Source (opencode) |
|---|---|---|
| `human` | `session`, `at` | User message |
| `step` | `session`, `start`, `end`, `model`, `tokens`, `finish`; `error` (type only) if the response failed | Assistant message: `time.created`, `time.completed`, `model`, `tokens` (`cache.read`/`cache.write` → `cache_read`/`cache_write`), `finish` (`stop`, `tool-calls`, `length`, `error`, …), `error.type`. A failed response (e.g. `provider.quota`) has no `tokens` |
| `tool` | `session`, `start`, `end`, `tool`, `status`; `recipe` for `just` calls; `role` and `child` (session ID) for delegations | Tool part: `name`, `time.created`, `time.completed`, `state.status`, `state.error.type`; for `subagent`: `input.agent`, `state.metadata.sessionID` |

| `status` | Rule |
|---|---|
| `ok` | Tool completed |
| `refused` | Refused by the sandbox (`permission.rejected`) |
| `failed` | Any other error |

- `tool` is the runtime's tool name (`read`, `edit`, `write`, `shell`,
  `skill`, `subagent`, MCP tool names). Adapters with other names map
  them to these.
- `recipe` is set for a bare `just <recipe> …` call (also when piped to
  `head`/`tail -n N`). No other tool input is recorded: no paths,
  arguments or queries.
- A delegation with `background: true` completes at once (opencode:
  `state.metadata.status` `running`); its `end` is the end of the child's
  work on it, from the child session.
- `human` events come from `user` messages of the root session only; other
  message types (`idle`, `synthetic`, `agent-switched`) give no events.

## 5. Run stats

The exporter writes run stats from all run logs on every export;
`showcase-export` (RFC 0015) computes them the same way. Keys are sorted,
so the same logs give the same file. Not committed (§11 Q2).

| Field | Meaning |
|---|---|
| `runs`, `sessions` | Counts |
| `first`, `last` | Earliest `started`, latest `ended` |
| `wall_minutes` | Sum over runs of `ended − started` |
| `tokens` | Totals |
| `by_model` | Sessions, messages, tokens per model reference |
| `by_role` | Sessions, tokens per role; models used per role |
| `human_turns` | Total over runs |
| `tool_calls`, `tool_failures`, `tool_refusals` | Totals |

## 6. Export

### 6.1 Launcher

For session commands (TUI, `opencode run`),
`adapters/opencode-v2/bin/opencode` starts opencode as a child process
instead of `exec`. When opencode exits, it runs the exporter and exits
with opencode's exit code. Other commands (`opencode api`, probes) still
use `exec`.

- The launcher ignores `SIGINT` while opencode runs, so Ctrl-C stops
  opencode but not the export.
- If the export fails, the launcher prints a warning; the exit code stays
  opencode's.

### 6.2 Exporter

- Lists root sessions and when each was last updated (opencode: one
  sqlite query on `session_v2`), and reads sessions through the runtime's
  public export (`opencode session export`).
- Writes a run log and an event log for each root session that has none,
  or that was updated after its run log's `ended`. A run missed after a
  crash or `kill` is thus written on the next export.
- Rewrites `runs/stats.json`.
- `just run-log` runs it by hand (a principal recipe in
  `agents/manifest.yaml`).

### 6.3 Code

| Part | File |
|---|---|
| Schema (zod), stats, file writing | `adapters/run-log.ts` |
| opencode mapping: session store → run log and event log | `adapters/opencode-v2/run-log.ts` |
| pi mapping (RFC 0010) | `adapters/pi/run-log.ts`, when pi lands |

## 7. Relation to RFC 0006, 0011 and 0015

| RFC | Relation |
|---|---|
| 0006 §4 B | Takes option B1 (read the runtime's session data), for a fixed set of fields in an adapter-neutral form |
| 0006 §4 D | Session IDs and event times will join process to state snapshots, once those exist (RFC 0006 §4 A) |
| 0006 §6.3 | The storyline chart reads event logs: lanes and delegations from sessions, activity bars from `step`, tool markers from `tool`, human interventions from `human` |
| 0006 §7 | Overview, cost per agent and task, and cross-run comparison read run logs and run stats |
| 0006 §4–§6.2 | Not covered: snapshots, state metrics over time |
| 0011 | Independent. `runs/` stays in the main repository when `work/` moves to `.work-git` |
| 0015 | The showcase bundle holds the run logs and run stats, not the event logs. The gallery computes cost from its `prices.yaml` and shows approvals from the bundle's `process/rfcs/` |

## 8. Changes

| File | Change |
|---|---|
| `adapters/run-log.ts` | New: run-log and event-log schemas, stats, writing (§6.3) |
| `adapters/opencode-v2/run-log.ts` | New: opencode mapping |
| `adapters/opencode-v2/bin/opencode` | Child process, export on exit (§6.1) |
| `adapters/opencode-v2/e2e.sh` | Sets `CAA_RUN_LABEL=e2e`; copies `runs/` to `$E2E_DIR`; `summary.txt` from `runs/stats.json`; keeps `traces/` |
| `adapters/lint.ts` | Fails if a role grants `runs/` |
| `.gitignore` | `runs/stats.json` |
| `agents/manifest.yaml` | `run-log` under `principal` |
| `justfile` | `run-log` recipe |
| `method/guidelines/invariants.md` | `runs/` off limits |
| `docs/recipes.md`, `docs/setup.md` | `run-log`, `runs/`, committing run logs |
| `adapters/opencode-v2/tests/` | Fixture export (trimmed), mapping and stats tests |

## 9. Alternatives

| Alternative | Why not |
|---|---|
| Read `opencode.db` whenever data is needed | Local and git-ignored, so lost on a clone or another machine; tied to opencode's schema |
| Git notes or trailers in the RFC 0011 work repository | Waits for RFC 0011; no remote; stats rebuilt from history |
| Live event log from an adapter plugin (RFC 0006 B3) | One plugin per adapter; duplicates the runtime's store. The schema allows a switch later |
| Run logs in `work/` | Roles could read and write them; mixes process with analysis state |
| One file per session | 30+ files per run; the gallery and dashboard show runs |
| Events inside the run log | The gallery would load all events to show totals |
| Totals only; dashboard reads `opencode.db` later | Detail of past runs is lost with the local store |
| Recipe only, no launcher hook | Easy to forget; interactive runs go unrecorded |

## 10. Risks

| Risk | Mitigation |
|---|---|
| opencode changes its export format | Mapping in one file; fixture tests; `adapter.runtime` in every log |
| Launcher killed before export | Next export catches up (§6.2); `just run-log` |
| Export slows every exit | Only new or updated root sessions are read |
| Event logs grow the repository | Times, counts and names only. The e2e runs of 2026-11-23 (4 runs, 71 sessions, 2,418 tool calls) gave 4,377 lines, 930 KB |
| Titles hold content the principal does not want public | The principal edits or drops run logs before committing |
| Runs on several machines | File names hold session IDs, so they do not collide |

## 11. Open questions

1. ~~**Listing sessions (opencode).**~~ Resolved: sqlite for the list,
   `opencode session export` for content (§6.2), as `e2e.sh` does now.
2. ~~**Commit `runs/stats.json`?**~~ Resolved: no. It is derived and
   would conflict between machines. The showcase bundle, a release asset
   that never changes, carries the totals (RFC 0015 §4.2).
3. ~~**Prices.**~~ Resolved: tokens only (§4.1).
4. ~~**Session titles.**~~ Resolved: all kept. Child titles are the
   project-manager's task descriptions and label the dashboard timeline.
5. ~~**Principal approvals.**~~ Resolved: not recorded here. They are
   analysis state (`work/rfcs/`, `approve_breaking_changes` in
   `work/spec.md`), and the showcase bundle carries them
   (RFC 0015 §4.2).

## 12. Checks

| Check | Pass |
|---|---|
| Mapping | Fixture export gives the expected run log and event log |
| Consistency | Per session, `step` tokens add up to the run log's tokens; `tool` counts by status equal `tool_calls`, `tool_failures`, `tool_refusals` |
| Refusals | `permission.rejected` gives `refused`; other errors give `failed` |
| Catch-up | A run with no log, or updated after its log, is written on the next export |
| Stats | Same logs give the same file; totals equal the sums over run logs |
| Launcher | Export runs after exit code 0 and non-zero; the exit code is passed through |
| `make -C adapters lint` | Fails when a role grants `runs/` |
| e2e | `runs/` has one log per root session; token totals equal the sum over `traces/` |
