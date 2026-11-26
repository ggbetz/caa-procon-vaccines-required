---
title: Project Invariants
summary: "Single source of truth for cross-agent law: precedence, artifact ownership, structural and workflow invariants. Each line names the mechanism that enforces it."
---

# Project Invariants

This is the **single source of truth** for the rules that bind more than one
agent. No other document restates these rules; agent prompts and reference
guides *point here*. Each invariant names the mechanism that actually enforces
it, so you can tell law that a machine guarantees from law that rests on
convention:

- **sandbox** — the per-agent allowlists in `harness/agents/manifest.yaml`
  (deny-by-default read/write scopes; shell = allowed `just` recipes only;
  skills, delegation), rendered into framework config by an adapter.
- **CUE** — generic schemas in `method/schemas/`, project constraints in
  `work/constraints/`, one pair per vetted model: `argdown.cue` +
  `argdown.specs.cue` against the Argdown JSON export (`just map-validate`);
  `annotation.cue` + `annotation.specs.cue` against the resolved annotation
  model (`just annotation-validate`).
- **CLI** — the `just` recipes (`justfile`), thin wrappers around the toolkit
  CLI `caa` (`harness/toolkit/`; Argdown, Z3, xmllint, cue, ftfy).
- **schema** — the annotation CUE schema (`method/schemas/annotation.cue`,
  checked by `just annotation-validate`) and the XSD of the rendering
  (`method/schemas/annotation.xsd`).
- **convention** — interpretive rules no machine checks; agents apply judgment.

---

## 0. Precedence — *enforced by: convention*

When two sources appear to conflict, the later term wins:

> **reference docs  <  `work/spec.md`  <  machine checks**

- **Reference docs** (everything else in `method/guidelines/`) *explain and
  standardize*. A doc never overrides the spec or a machine check.
- **`work/spec.md`** decides project-specific questions and overrides the docs.
- **Machine checks** — the annotation **schema**, the Argdown **CLI**, the
  **CUE** constraints, and the permission **sandbox** — are authoritative and
  override prose. If prose and a green/red check disagree, the check is right.

This is the *only* precedence rule in the project. (It replaces the per-file
"Authority" preambles the guidelines used to carry.)

---

## 1. Artifact ownership — *enforced by: sandbox*

Exactly one agent may **write/edit** each artifact; every other agent is
read-only on it. This is enforced by the `write`/`edit` allowlists in each
agent definition — *not* by CUE. The drift-check for this table is: *does
exactly one agent's frontmatter grant write to the path?*

| Artifact | Owner |
|---|---|
| `work/plan.md`, `work/LESSONS_LEARNED.md` | project-manager |
| `work/spec.md`, `work/rfcs/*`, `work/constraints/*` | governance-steward |
| `work/synopsis.md`, `work/annotations/*`, `work/annotated/*` (via `just annotation-render`) | annotator |
| `work/reconstructions/map.argdown` | mapper |
| `work/reconstructions/main.argdown`, `work/reconstructions/arguments/*` | reconstructor |
| `work/tmp/*` | shared scratch (no single owner) |
| `method/*`, `corpus/*` | principal (human); incl. corpus normalization — no agent modifies them |
| `runs/*` (run logs, RFC 0014) | principal (human); written by the opencode launcher on exit — no agent reads or writes them |
| `showcase.yaml`, `showcase/`, `showcase.tar.gz` (RFC 0015) | principal (human); bundle written by `just showcase-export` — no agent reads or writes them |

Owning a path includes deleting files below it: delete one file per call with
`just file-delete PATH` (e.g. `just file-delete work/reconstructions/arguments/old.argdown`);
the recipe is granted exactly for the owner's paths.

**Documented exception.** Before content work begins, the **onboarding** agent
(only then) writes `work/spec.md` and `work/rfcs/0000-project-charter.md`. Once
content exists, spec/RFC ownership is the governance-steward's alone. An absent
charter means the shipped defaults are in effect.

---

## 2. Argdown structure — *enforced by: CLI + CUE (+ sandbox for ownership)*

- **One owner per Argdown file.** (Ownership per §1; enforced by *sandbox*.)
- **`main.argdown` includes every Argdown file.** It is the single compilation
  entrypoint; its body is `@include(…)` lines only (first `map.argdown`, then
  one line per `arguments/*.argdown`). The reconstructor appends an include line
  whenever it creates an argument file. *Enforced by: CLI* — the merged
  entrypoint must compile (`just map-validate`)
  and every argument file must be reachable through it
  (`just map-lint`).
- **Each file compiles standalone and merged.** *Enforced by: CLI.*
- **Reconstructed arguments are structurally sound** — an argument with a
  premise-conclusion structure has ≥1 premise and exactly one main conclusion;
  the CAA has ≥1 argument node. *Enforced by: CUE* (`method/schemas/argdown.cue`).

The house conventions that *shape* this structure (file skeleton, separators,
metadata blocks) are documentation, not law: see `argdown-core.md`.

---

## 3. Cross-artifact change routing — *enforced by: sandbox + convention*

Ownership (§1) is enforced by the sandbox, so **no agent can edit another
agent's artifact.** Any change an agent needs in an artifact it does not own
is therefore a *request*, never a direct edit, and **every cross-artifact
change request routes through the project-manager**, who absorbs it into the
plan as a follow-up task for the owning agent. An agent revises only what it
owns and reports needed sibling edits as ordinary feedback. *Enforced by:
sandbox* (the edit boundary) *+ convention* (the routing).

Revision is the normal flow, not an exception: insight from any stage may
require changing an earlier artifact. Report such needs; never preserve an
earlier decision merely because later work depends on it. Red checks while a
revision is under way mark work still to do, not a wrong revision.

Two instances of this one rule:

- **Review findings.** The review-lead writes nothing — it is strictly
  read-only on every artifact (*enforced by: sandbox*, empty `write`/`edit`
  allowlists) — so its findings are pure change requests: they become
  follow-up tasks the project-manager schedules and routes to the owning
  agent. *Enforced by: convention.*
- **Alignment reconciliation.** When a producer reconciles the alignment
  seam (annotations ↔ map ↔ reconstructions: shared labels + `annotation_ids`)
  and finds a needed edit on a sibling artifact, it fixes only its own side
  and reports the sibling edit to the project-manager; it never edits across
  the ownership boundary. *Enforced by: convention.*
- **Tooling and method feedback.** When an agent's tools fall short — a needed
  action is denied, a recipe is missing or its output does not help, a skill's
  procedure does not fit the case, a guideline is ambiguous — it says so under
  **Tooling feedback** in its report (situation, workaround, suggestion), and
  the project-manager records it in the *Tooling and method feedback* section
  of `work/LESSONS_LEARNED.md`. Changes to this project's spec or constraints
  are not tooling feedback; they go to the governance-steward. *Enforced by:
  convention.*

---

## 4. Spec changes: clarifying vs. breaking — *enforced by: convention*

Every change to `work/spec.md` is one of two kinds. The distinction governs who
must approve it, so both the governance-steward (who makes the change) and the
project-manager (who schedules it) rely on it.

- **Clarifying (non-breaking).** Sharpen ambiguous wording, add examples, make
  implicit assumptions explicit — **without** changing project goals, success
  criteria, attribute targets (scope/scale/exactness/accuracy/alignment), or the
  rationality standard. The governance-steward may do this directly.
- **Breaking / goal-shifting.** Alters goals or success criteria, substantially
  changes attribute targets, modifies the rationality standard, or would
  invalidate earlier work if applied retroactively. Requires an RFC in
  `work/rfcs/*`. If the spec's front matter sets `approve_breaking_changes:
  true`, **explicit principal approval** is needed before the spec is
  updated; with `false` (the default), the governance-steward records the
  RFC as accepted and the run continues. Only the principal sets this field
  (onboarding or by hand).

Onboarding decisions are revised through the ordinary RFC (breaking) route, not
by re-running onboarding.

Cite the spec by section heading (`spec.md`, *Connectivity of Argument Map*),
never by line number: a spec change shifts the lines, and line citations in
artifacts go stale.

---

## 5. Lean artifacts — *enforced by: convention*

A CAA grows by default; these rules make it shrink where it can. They bind
every role for the artifacts it owns.

- **[LEAN-SIZE]** For equal coverage and spec compliance, fewer nodes, edges
  and words are better. An addition serves a spec requirement or a corpus
  passage. Consolidation passes (skill `consolidate-artifacts`, critic phase
  *d. Simplify*) merge, collapse and delete what does not.
- **[LEAN-COMMENTS]** Comments and header notes describe the current state
  only: an open ambiguity, or a reading the text leaves undecided. They
  contain no history: no "attempted and removed", "previously", session ids,
  review ids or old→new label lists. A decision that must stay traceable goes
  to the plan as one line, or to an RFC; git keeps the history. Remove a note
  once it is outdated or superseded.
