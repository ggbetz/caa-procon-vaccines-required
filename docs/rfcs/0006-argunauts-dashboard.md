---
title: "RFC 0006: Argunauts dashboard"
status: draft
owner: principal (template maintainer)
---

# RFC 0006: Argunauts Dashboard

## Status

**Draft.** Options and open questions only; nothing implemented.

## 1. Problem

Principals own a project but cannot see it at the level they are responsible for.

| Today | Shows | Misses |
|---|---|---|
| Live opencode TUI | One session's stream of messages and tool calls | Aggregation, history once scrolled away, the state of the analysis |
| Reading `work/` (files, git diffs) | One artifact at a time | Metrics, targets, change over time, which agent caused what |

Without a dashboard, principals can neither oversee, audit nor steer a run;
problems (reconstruction debt, map–annotation drift, refusal loops) surface at
the end instead of while there is time to intervene.

## 2. Questions the dashboard answers

| Question | Section |
|---|---|
| Where does the analysis stand, as a whole and against the spec? | §6.1, §7 |
| How did it get there: growth, churn, rework, stalls? | §6.2 |
| Which agent activity produced which change, at what cost? | §6.3, §7 |
| What should I look at now? | §7 (overview, health) |

Readers: principals. Agents do not use the dashboard (but see §4 E).

## 3. Facts that constrain the design

| Fact | Consequence |
|---|---|
| `corpus/` is immutable; annotation files only point into it (RFC 0007) | Source lines are a stable axis over the whole run |
| Annotation IDs are stable content slugs (`C-diseases-gone`, RFC 0007 §6) | Spans can be matched across snapshots by ID |
| `supports`/`attacks` name IDs within one annotation file | Annotation relations never cross corpus files |
| Map nodes are identified by Argdown labels | A rename looks like delete + add |
| Each artifact has exactly one owning agent (`method/guidelines/invariants.md` §1) | An edit to a file attributes to one agent role |
| `caa <artifact> <function> --json` prints reports as JSON; `stats` exist for corpus, annotation, map, alignment, all | Most state metrics already exist as toolkit output |
| `caa map export` uses Argdown's `export-dot` step | A DOT rendering of the map is available |
| `work/spec.md` sets attribute targets; `method/attributes.yaml` maps attributes A–E to checks and stats | Metrics can be shown against targets |
| Machine checks (schema, CUE, Z3) are authoritative | Check outcomes are first-class data, not just logs |
| The PM delegates to sub-agents; each sub-agent call ends with a return to the PM | Natural time steps: end of a sub-agent call (fine), end of a PM turn (coarse) |

## 4. Data

Two streams: **state** (snapshots of `work/`) and **process** (agent activity).

### A. Capturing state

| Option | Trigger | Pros | Cons |
|---|---|---|---|
| A1 | Git commit of `work/` at the end of each sub-agent call (hook) | History, diffs and storage for free; time steps match agent calls | Needs a hook in the agent runtime; many commits |
| A2 | File watcher, debounced | No runtime hook | Snapshots unrelated to agent calls; noisy |
| A3 | Fixed wall-clock interval | Trivial | Misses or splits agent calls |
| A4 | Side effect of `just` recipes | No extra mechanism | Only captures states someone validated |

Recommendation: A1. PM-turn granularity is a subset of sub-agent snapshots
(tag or mark the commits).

### B. Capturing process

| Option | Source | Pros | Cons |
|---|---|---|---|
| B1 | opencode's own session data, parsed afterwards | Nothing to install | Format may change between opencode versions |
| B2 | OpenTelemetry traces to Phoenix (or similar) | Standard, rich, own UI | Extra service; second store to join |
| B3 | Own JSONL event log written by hooks | Exactly the fields needed | Duplicates what the runtime already records |

Recommendation: B1; revisit if the format proves unstable.

### C. When metrics are computed

| Option | Rule | Note |
|---|---|---|
| C1 | Eager: at snapshot time, stored with the snapshot | Slows the run; metrics frozen at the toolkit version of the time |
| C2 | Lazy: in dashboard data loaders, per snapshot | Always current toolkit; rebuild cost grows with history |
| C3 | Lazy with cache keyed by snapshot hash (+ toolkit version) | C2 without repeated work |

Recommendation: C3.

### D. Joining state and process

| Option | Join key |
|---|---|
| D1 | Session/call ID in the snapshot commit (trailer) |
| D2 | Timestamps only |

Recommendation: D1; D2 as fallback for old runs.

### E. Where metrics are defined

| Option | Place | Note |
|---|---|---|
| E1 | Dashboard data loaders | Fast to build; numbers only the dashboard knows |
| E2 | Toolkit (`caa … stats --json`), loaders only collect and aggregate | Same numbers for agents (PM can check targets) and principals; testable |

Recommendation: E2. New metrics go into `caa`; the dashboard adds only
time-series and diff computations.

## 5. Metrics

Per snapshot, per corpus file where meaningful:

| Group | Metrics |
|---|---|
| Coverage | `coverage` from `annotation stats`: share of non-whitespace characters inside argument/claim spans; sections cover all text by construction |
| Size | Spans, claims, arguments, relations; map nodes and links; reconstructions; propositions |
| Graph | Connected components, isolated nodes, roots, depth (max distance to a root), in/out degree; for the annotation graph and the map |
| Arguments | Premises per argument, inference steps per argument |
| Formalization | Formalized propositions (%), syntactically legal (%), logically valid (%) |
| Alignment | Consistent cross-references annotation ↔ map ↔ reconstructions; grounded map links (%) |
| Checks | Pass/fail per machine check; error and warning counts |
| Targets | Each metric with a spec target: actual vs. target |

Over time: deltas per step, churn (nodes/links/spans added + modified +
deleted), lifetimes.

## 6. Views

### 6.1 State (at a selected time)

**Sankey: text to logic.**

- Columns: source texts → annotated spans → map nodes → reconstructed arguments → propositions (→ formalized).
- Flows: cross-references between layers; band width = volume.
- Drop-off flows into "not yet" sinks: unannotated text, unused spans, unreconstructed nodes, unformalized propositions.
- Colour by source text.
- Open: units change per column (lines, spans, nodes, propositions), so widths are not conserved; relations are many-to-many (a span feeds several nodes, a proposition is shared), so totals double-count unless an allocation rule is fixed.

**Arc diagram: annotations only.**

- Baseline: the text of one corpus file, in source lines (or characters for true span widths).
- Sections: contiguous bands under the baseline.
- Spans: arguments and claims as segments, two tiers (claims may nest in arguments); gaps = unannotated text.
- Arcs: one per `supports`/`attacks` reference; support above, attack below (or colour); height grows with distance.
- Shows local vs. long-range reasoning, hub claims, isolated spans, cross-section relations.
- Hover: span text, ID, labels. Filter by relation and element type.
- Open: clutter on long texts → zoom or one section at a time.

**Node-link map.**

- Argdown's DOT export, rendered in the browser (Graphviz WASM).
- Keeps Argdown's styling (tag colours, groups as clusters).
- Open: status overlays (reconstructed, formalized, grounded) need DOT generated from the Argdown JSON rather than the stock export; click-through needs SVG elements mapped back to labels; layout is recomputed per snapshot, so nodes jump between time steps; large maps need filtering by component or depth.

### 6.2 Evolution (over time steps)

**Line plots** of the §5 metrics, with spec targets as reference bands and
milestones as vertical rules.

**Annotation heatmap.**

- y: the corpus, one unit per source line, files stacked with gaps (think of code mini-maps); stable because the corpus is immutable.
- x: time steps; each column is the whole corpus at one step.
- Cell colour, switchable:

  | Mode | Values |
  |---|---|
  | Edit | added, modified, deleted, unchanged |
  | Element | claim, argument, section only, unannotated |
  | Linked | span referenced by map/reconstructions or not |
  | Related | span has relations or is isolated |

- Overlay: section boundaries as horizontal strokes or boxes (re-sectioning visible).
- Shows the annotation front moving through the text, rework hotspots, stabilization, untouched text.
- Corpus filter (by file, section, never-touched lines)
- Open: several spans per line (dominant state, split cell horizontally, or characters); "modified" = boundary, relation, label or ID change; long corpora need vertical zoom or a section-level mode.

**Argument grid (Gantt).**

- y: one row per map node ever created (Argdown label), grouped by rank (distance to a root claim), ordered by initial rank, then creation time.
- x: time steps.
- Lifeline from creation to deletion; a circle at each step with a change.
- Colour: added, modified, deleted, unchanged. Marker: sketched, reconstructed, formalized. Size: link degree (or number of references).
- Shows top-down vs. bottom-up growth, churn and lifetimes, sketch → reconstruction → formalization lag, when the map settles.
- Open: renames break identity (detect by content similarity or reconstruction file); rank can change (fix row by initial rank, mark changes); several roots or none (min distance to any root, or group by component); what counts as "modified" (text, tags, links, reconstruction).

**Link heatmap.**

- y: one row per map link (source, target, support/attack), grouped by the target's distance to a root claim, then creation time.
- x: time steps.
- Cell colour: link present/added/deleted, or endpoint state (source/target added, modified, deleted, unchanged); a link breaks when either end changes.
- Markers: grounded/ungrounded (a reconstruction backs the link); aligned/misaligned (matching relation between the corresponding annotated spans).
- Shows reconstruction debt (links ungrounded for long), grounding lost after endpoint edits, map–annotation drift.
- Open: link identity inherits the rename problem; "grounded" and "aligned" should reuse existing checks (`alignment validate`, CUE, Z3) rather than new definitions; too many encodings at once → switchable layers.

The argument grid and link heatmap share the time axis; hovering a link
highlights its endpoints' rows.

### 6.3 Agent activity

**Storyline chart.**

- x: wall-clock time (shows real cost: long calls, idle gaps, retries).
- y: one lane per agent role (project-manager, annotator, mapper, reconstructor, governance-steward, review-lead, …).
- Activity bars while an agent runs; branching lines from the PM lane to a sub-agent lane on delegation and back on return (PM as trunk).
- Line thickness: tokens generated or file edits (switchable).
- Tool-call markers: shape = kind (`just` recipe, read, write, delegation); colour = success, failure, refused (refusals are expected under the sandbox and kept apart from failures).
- Sub-agent session titles annotate each span.
- Shows the delegation pattern, where time and tokens go, failure and refusal clusters, bottlenecks.
- Open: snapshot markers on this axis link it to §6.2 (which uses steps); parallel sub-agents need one lane per session, grouped by role; long runs need an overview strip with a brushed detail view; token counting (output only or with input) depends on the source (§4 B).

## 7. Cross-cutting features

| Feature | Content | Why |
|---|---|---|
| Overview page | KPI tiles, check status, current milestone, cost so far | "Is the project OK?" in five seconds |
| Targets | Actual vs. spec target per metric (§5), per attribute A–E | Turns description into judgement |
| Health | Pass/fail of every machine check, now and over time | The authoritative signals of the project |
| Time cursor | One snapshot selector for all views; brushing a range in one evolution view filters the others | State views at any time; views read as one dashboard |
| Zoom | x-axis / timespan | Focus on specific periods of activity |
| Drill-down | Click any mark → span text, Argdown source, reconstruction with formalization and validity, diff to the previous snapshot | Charts point to problems; content explains them |
| Project events | Plan tasks and milestones (`work/plan.md`), RFCs and spec changes (`work/rfcs/`, `work/spec.md`), lessons (`work/LESSONS_LEARNED.md`) as markers on every time axis | Explain the shape of the curves |
| Argument view | One argument: premise–conclusion structure, inference steps, formal validity, alignment | Arguments otherwise appear only as counts and rows |
| Cost | Tokens (or money) per agent, task, milestone | Where the budget goes |
| Snapshot diff | Compare any two time points | Beyond the edit encodings of §6.2 |

## 8. Framework

Proposal: [Observable Framework](https://observablehq.com/framework/).

| Fits because | |
|---|---|
| Static site | No server; host anywhere or run locally with `preview` |
| Data loaders in any language | Loaders call `caa … --json` and git directly (§4 E) |
| Built in | Observable Plot (line plots, heatmaps), D3 (arcs, storyline, `d3-sankey`), `dot` (Graphviz WASM), DuckDB (snapshot tables) |
| Markdown pages with reactive JS | Overview, narrative, inputs and charts on one page |

| Caveat | Consequence |
|---|---|
| Data is fixed at build time | During a run: `preview` re-runs loaders when inputs change, or periodic rebuilds; not a real-time monitor |
| Reactive state is per page | Time cursor and brushing within one page; across pages via URL parameters. Put the linked evolution views on one page |
| All data ships to the browser | Loaders pre-aggregate to compact tables (Parquet/JSON); no raw `work/` dumps per snapshot |
| Maintenance | Check how actively Observable maintains Framework before committing |

Alternatives, only if a caveat becomes decisive:

| Option | Strength | Weakness |
|---|---|---|
| Streamlit / Panel | Live, Python, server-backed | Weaker for custom D3 views |
| Evidence | SQL-first reports | Less flexible for bespoke views |

The custom views (arcs, Gantt grids, storyline) need hand-written D3 in any of
them.

## 9. Open questions

| # | Question |
|---|---|
| Q1 | Snapshot hook: which opencode mechanism ends a sub-agent call reliably, and can it commit without the agent's sandbox allowing git? |
| Q2 | Snapshot commits: on the working branch, a separate branch, or a separate ref namespace? |
| Q3 | Identity of map nodes across renames: heuristic, or a stable ID convention in Argdown? |
| Q4 | Sankey allocation rule for many-to-many relations (§6.1). |
| Q5 | Definitions of "modified" per artifact type (span, node, link). |
| Q6 | Where the dashboard lives: `dashboard/` in the template, a separate package, or both; a principal-only recipe (e.g. `just dashboard`) not granted to any agent. |
| Q7 | Cross-run comparison (several projects or runs side by side): in scope now, or later? |
| Q8 | Runs that predate snapshotting: reconstruct a coarse history from existing git commits, or ignore? |
