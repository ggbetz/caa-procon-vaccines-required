---
title: "RFC 0003: Production skills — task-level skill decomposition for the producing agents"
status: implemented (all producer skills drafted and wired; optional follow-ups remain)
owner: principal (template maintainer)
---

# RFC 0003: Production Skills

## Status

**Implemented.** This document captures the design conversation that
decided *how* to decompose the producing agents' work into skills, and
records its realisation. The `invariants.md §3`
generalisation has landed, and **all three producers are drafted and wired**:

- **mapper** — seven skills (`differentiate-theses`, `sketch-argument-map`,
  `split-merge-argument-nodes`, `group-subdebates`, `refine-node-wording`,
  `align-map`, `reconcile-relations`);
- **reconstructor** — eight skills (`reconstruct-first-pcs`,
  `refine-inference-tree`, `revise-validity-relevance`, `split-merge-arguments`,
  `formalize-smtlib`, `check-premise-plausibility`, `check-dialectical-function`,
  `align-reconstruction`). Include-wiring is folded into `reconstruct-first-pcs`
  and `split-merge-arguments`; the hermeneutic cloverleaf stays a `revise` mode
  (noted inside the three criterion skills), not a separate skill (per P6);
- **annotator** — four skills (`partition-into-sections`, `mark-argumentation`,
  `wire-relations`, `align-annotations`), plus the existing `draft-synopsis`.
  Wiring `align-annotations` required a **sandbox expansion**: the annotator now
  has `validate-alignment` (skill + script) and `npx @argdown/cli` in its bash
  allowlist, matching the other two producers, and is added to
  `validate-alignment`'s audience.

The `align-*` seam trio is complete (`align-map`, `align-reconstruction`,
`align-annotations`), and the **agent-def migration has landed**: each producer
def now carries a `## Your Operations` index pointing at its skills, the
duplicated method paragraphs and validator-restatements are gone, and identity
+ ownership + sandbox remain. The §3 rename ("cross-artifact change routing")
is reflected across all agent defs. **RFC 0003 is fully realised**; what remains
is optional (live-testing, a `compile-method-source` pass to bring ch.1 into the
repo, the deferred infrastructure skills).

## Motivation

The template currently splits instruction across four homes:

| Home | Mechanism | Nature |
|---|---|---|
| Agent def (`.opencode/agents/*.md`) | always-on system prompt + `permission:` sandbox | role, ownership, identity |
| `resources/guidelines/invariants.md` | browsed, cited everywhere | cross-agent **law** |
| Guidelines (`annotation.md`, `argdown-*.md`, `framework_of_reference/`, `rulebook.md`) | in read-scope, **skimmed** | **reference** / domain knowledge |
| Skills (`.opencode/skills/*`) | **loaded on demand**, "never read", gated by the `skill:` allowlist | **procedure** / workflow |

Reading and validating are already skills (`read-*`, `validate-*`), and a
few production tasks are too (`draft-synopsis`, `onboard-project`,
`compile-method-source`). But the **core production tasks — annotate, map,
reconstruct — live only as reference docs the agent is told to "follow."**
That is the gap this RFC closes: give the *procedure* of producing each
artifact the same on-demand, skill-shaped treatment that reading and
validating already have.

The mechanism difference is load-bearing. A guideline is *browsed* — the
agent pulls it into scope and extracts what's relevant at an unpredictable
moment. A skill is *invoked* — pulled in on demand, imperative, run
start-to-finish. Making something a skill removes it from the browse
surface and puts it behind an explicit call.

## Decomposition principles

These are the rules that govern which chunks of instruction become skills,
how finely, and where the boundaries fall.

### P1 — Skill vs. guideline: procedure vs. reference

A guideline (e.g. `annotation.md`) is a **style guide** — descriptive
constraints and judgment the agent internalises across many different
concrete tasks. A skill is an **ordered procedure**. You cannot fully
compile a style guide into a procedure without either (a) bloating the
skill until it *is* the guideline again, just imperative and
un-skimmable, or (b) dropping the judgment-laden reference the procedure
assumes. The relationship is **layered, not either/or**: a skill is a thin
workflow spine that *cites* the guideline at each judgment point and cites
`invariants.md` for law. Skillify the *how*; keep guidelines for the
*what-counts-as-good*.

### P2 — Decompose by editing operation, not by pipeline phase

The right axis for the producing agents is the **distinct editing
operations** the agent repeatedly applies to an evolving artifact — *not*
"phase 1 then phase 2." A real task is often *purely* one operation
("differentiate the central thesis", "regroup into subdebates") without
touching the rest. Independent invocability + own procedure + reuse across
sessions is exactly what justifies a skill. (An earlier "one produce skill
per agent, split coarse/fine" framing was wrong: on the phase axis the
operations collapse; on the operation axis they don't.)

### P3 — The split test

Two named operations deserve **separate** skills only if they differ on at
least one of:

- **procedure** — a genuinely different ordered sequence of steps;
- **reference** — they cite different guideline sections / maxims;
- **artifact or validator** — different files touched, or different checks
  gate them.

Name operations freely; **split only on the test.** The list of nameable
activities is always longer than the list that passes.

### P4 — Two justifications for a skill

A skill earns its place by **on-demand loading** (context you don't always
want resident) *or* **reuse** (shared across agents). If a chunk would be
invoked at the start of *every* task of a *single* agent with no reuse, it
is that agent's system prompt in a trench coat — keep it in the agent def.
(The project-manager's session loop is the canonical example: single-agent,
every session → stays in the agent def, becomes no skill.)

### P5 — Cite canonical sources, never restate

Multiplying skills must not re-introduce the drift the doc/prompt/law
refactor eliminated. A skill *cites* the XSD, `invariants.md`, or a
guideline at decision points; it never *restates* a rule that lives
canonically elsewhere. This is the same one-source discipline, extended
with "procedure → skill".

### P6 — Operations vs. cross-cutting modes

Some work is not an operation but a **stance over the operations**:
*revise* (re-enter operations under a reconcile constraint, triggered by
downstream feedback) and *review* (assess without editing). These are
**modes**, not skills — they map onto the existing `mode: create|review`
input flag, not onto new `SKILL.md` files.

## The alignment seam

Cross-component alignment (annotations ↔ map ↔ reconstructions: shared
labels + `annotation_ids`, gated by `validate-alignment`) is a **bilateral
seam** touched by three producers. Ownership (`invariants.md §1`) means an
agent physically cannot edit another's artifact.

**Decision (option b): a per-agent `align-*` skill for each producer.** Each
one:

1. **detects** — diffs its own labels/refs against the sibling artifact
   (and runs `validate-alignment`);
2. **reconciles its own side** — edits only the artifact it owns;
3. **proposes the sibling edits** — emits precise edit suggestions to the
   project-manager as ordinary worker feedback;
4. **reports residual** — what stays misaligned pending the owner's action.

The routing in step 3 is **not** restated in each skill — it is law, and
each `align-*` skill cites it. The three skills differ only in owned
artifact + which refs + which siblings.

**Required change:** generalise `invariants.md §3` from "the review-lead's
findings route via the project-manager" to the general principle **"no
agent edits another's artifact; every cross-artifact change request routes
through the project-manager."** The review-lead becomes one instance.

**No new PM machinery.** Absorbing worker feedback into the plan (new tasks
for the owning agents) is the project-manager's standing job — its existing
feedback → plan loop routes alignment suggestions with no bespoke step.

## Per-agent operation catalogs

### Annotator — locked (operation-axis pass complete)

Owns `work/synopsis.md`, `work/annotations/*`. Unlike the mapper/reconstructor
(grounded in ch.1), **no external domain source exists for the annotation
layer**; this pass is grounded in `annotation.md`, the scheme XSD, and the
reference example (`resources/examples/censorship/annotations/`).

The decisive domain fact is that **the annotation artifact is verbatim** —
stripping the XML must restore the primary text exactly (§3.1). The annotator
*adds tags*; it never rewrites text. This collapses the two operations that
are heavyweight on the free-form Argdown artifacts:

- The mapper's biggest operation — **differentiate theses** (rewrite wording +
  *stipulate* a central thesis) — has **no annotation counterpart**.
  "Differentiating a unit" here is only choosing a finer span boundary, i.e.
  re-marking. It folds into *Mark argumentation*; it is not a skill.
- **Refine wording** is likewise near-empty: only a section's `title`/`summary`
  (never the marked text) is editable prose, so wording refinement is a thin
  facet of *Partition*, not a skill.

Vetted operations:

| # | Operation | Cites | Gated by | Verdict |
|---|---|---|---|---|
| 1 | **Draft synopsis** — orient / coarse structure | framework defs; spec Alignment | — (prose) | **exists** → `draft-synopsis` |
| 2 | **Partition into sections** — paste verbatim skeleton, lay non-overlapping `xa:section` covering the whole text, author `title` + `summary` | §2.1, §3.1–3.3, §5.2 | `validate-annotations` (partition, fidelity) | new skill |
| 3 | **Mark argumentation** — `xa:argument` / `xa:claim` spans at natural boundaries; assign `A###x` / `C###x` IDs + `sourceLine` | §2.2–2.4, §3.4, §4.1, §5.1 | `validate-annotations` (schema, ID format, sourceLine) | new skill |
| 4 | **Wire dialectical relations** — `supports` / `attacks` IDREFS among the marked units | §4.2, §5.3 | `validate-annotations` (IDREF resolution) | new skill *(borderline)* |
| — | **Align** labels ↔ Argdown | §4.3, §5.3; spec Alignment | `validate-alignment` | `align-annotations` |
| — | **Revise / Review** | — | — | **modes** |

**Borderline — #4 vs #3.** Relations are *attributes on the units*, added on
the same element as the span (in the reference example, `attacks`/`supports`
sit on each `xa:argument`), so #4 is physically part of the same edit as #3 —
an argument for one skill. It passes the split test only on **procedure +
reference** (span-boundary drawing vs. dialectical-structure reasoning; §3.4
vs §4.2), not on validator. **Recommendation: keep separate** — "rethink the
support/attack structure" is independently invocable and is the natural
*revise* target — but this is the one merge drafting may collapse (the
annotator's analogue of the mapper's open granularity question).

**Dropped by the split test:** *differentiate units* (folds into #3),
*refine titles & summaries* (folds into #2) — both for the verbatim reason
above.

Net annotator: **2–3 new produce skills** (Partition, Mark, [Wire relations])
+ `draft-synopsis` (exists) + `align-annotations`.

### Mapper — locked (~7 operations + align + revise)

Owns `work/reconstructions/map.argdown`. Decomposition axis: editing
operations. Confirmed against the domain source (see Material).

| # | Operation | Target | Cites | Gated by |
|---|---|---|---|---|
| 1 | **Sketch** — quick generous pass covering all lines/objections | new graph | rulebook M5, M6; `[MAP-ARROW]`/`[VALENCE]` | validate-argdown (syntax) |
| 2 | **Split / merge / differentiate** nodes, chains, flows | `<Argument>` nodes | M12, M13.3–4; `[MAP-ONE-ARGUMENT-PER-NODE]` | validate-argdown |
| 3 | **Group** into subsections / subdebates | headings | `[MAP-GROUPS-SUBDEBATES]` | validate-argdown |
| 4 | **Differentiate theses / central claims** *(super important)* | `[Claim]` nodes | M3; `[CLAIM-SINGLE-SENTENCE]`; ch.1 §1.1 | validate-argdown |
| 5 | **Refine wording** of titles & gists for traceability | labels + gists | M1, M11; `[MAP-ONE-ARGUMENT-PER-NODE]`; ch.1 §1.2–1.3 | validate-argdown |
| 6 | **Align** map ↔ annotations (`annotation_ids`, shared labels) | `annotation_ids` metadata | `[LINK-XML-AT-FIRST-OCCURRENCE]`; spec Alignment | `validate-alignment` → `align-map` |
| 7 | **Reconcile relations to reconstructions** — correct support/attack in light of inferential structure | edges | M10; ch.1 §1.3 | judgment (tooling planned, `rfcs/0001`) |

Procedure highlights the domain source adds (not previously in the repo):

- **#4** — derive candidate theses from the reasons (with provenance);
  positivize (drop "It is not the case that…"); differentiate by
  *ambiguity* (distinctness test: a measure falls under one reading but not
  another) and by *strength/modality*; map the inferential relations *among*
  the theses; then **stipulate** a central thesis as a revisable
  interpretative hypothesis.
- **#5** — the **"because" reformulation** (reword a gist so premises vs
  conclusion show); **reduce "A undermines B" to a plain attack** by making
  B's implicit premise explicit and rewording A to target it; titles as
  content-bearing handles.

Cross-cutting: **revise** re-enters these under a reconcile constraint
(label-stability, since labels are the alignment currency).

### Reconstructor — locked (7 operations + align + cloverleaf revise)

Owns `work/reconstructions/arguments/*`, `main.argdown` (include lines
only). Grounded in ch.1 §1.4.

| # | Operation | Cites | Gated by |
|---|---|---|---|
| 1 | **First PCS** — recognise the argument scheme; "because"-split; reconstruct from the conclusion backward | M7, M27; `[RECON-NUMBERED-PREMISES]` | validate-argdown + CUE |
| 2 | **Refine inference tree** — dissect into interlocking sub-inferences; every intermediate conclusion feeds a later one; every justificatory relation is its own sub-inference; insert intermediate conclusions to preserve dialectical function | M17, M19; ch.1 §1.4 | validate-inferences (`inference_tree`) |
| 3 | **Revise for validity & relevance** — add connecting premises to reach validity, then lift the subjunction to a general principle; drop premises that restate the conclusion or idle | M16, M20, M25, M28; reconstructive deductivism; Bowell/Kemp | validate-inferences (`deductive_validity`, `deductive_relevance`) |
| 4 | **Split / merge arguments** — a superfluous sub-inference reveals "one" argument is really two; argument *tailoring* (linked / parallel / serial) | M12; ch.1 Strategy 2-vs-3 | validate-inferences (relevance) |
| 5 | **Formalize (SMT-LIB)** — logico-semantic form (placeholders → declarations → formula); align wording so the pattern shows; quantifier-scope repairs | M14, M20, M21, M30, M31; `[FORMAL-METADATA-PER-SENTENCE]` | validate-inferences (`formalizations_syntax` + Z3) |
| 6 | **Check premise plausibility & revise** — **exegetical** (fit with source text) vs **systematic** (fit with knowledge base); reconstruct as strong/plausible as possible | M8, M22 (charity); ch.1 §1.4 (l.1347) | **judgment only — no validator** |
| 7 | **Check dialectical function & revise** — conclusion must be identical to / imply (or contradict) the thesis or premise it targets; reduce "undermine" to attack; intermediate-conclusion fix preserves function | dialectical-relation defs (ch.1 §1.3); M10 | **judgment only** (tooling planned, `rfcs/0001`) |

Folded in, **not** a standalone skill: **include-wiring** (append/remove an
`@include` line in `main.argdown` when creating/deleting an argument file;
`invariants.md §2`, gated by `validate-includes`) — a one-line step inside
operation #1.

### Support / orchestration agents — verdicts

| Agent | Skill verdict | Rationale |
|---|---|---|
| **research-assistant** | no produce-skills | a **leaf service**: the produce-skills delegate method/knowledge lookups to it; it produces reports, not artifacts |
| **project-manager** | no new skills | its session loop is always-on + single-agent → agent def (P4) |
| **governance-steward** | `author-cue-constraint` *(candidate, on-demand)*; keeps `compile-method-source` (shared w/ onboarding) | CUE authoring is chunky and not every-session; spec/RFC procedures stay in the agent def |
| **review-lead** | `run-ci` / `ci-snapshot` *(candidate, shared w/ PM)* | sequences the validator battery + summarises; deep review is delegation |
| **onboarding** | unchanged — the exemplar | already fully skill-driven (`onboard-project` → `compile-method-source`), the hierarchical model everything else follows |

## Cross-cutting findings

1. **The hermeneutic cloverleaf.** Reconstructor operations 3 (validity),
   6 (plausibility), 7 (dialectical function) are the chapter's three
   detailed-analysis criteria, and traversing them *loops*: fix plausibility
   → lose validity → change conclusion → break function → … "Revise" is not
   a vague mode — it is this loop, with backtracking to earlier operations
   (even to thesis choice). Candidate: a thin orchestrator over 3/6/7.

2. **Validator coverage is deliberately uneven.** Ops 1–5 are machine-gated
   (validate-argdown / validate-inferences / Z3). Ops **6 and 7 have no
   validator** — no script checks whether a premise is *true* or an edge
   *grounded* (op 7's tooling is the planned `rfcs/0001` work). Those two
   skills cannot "show a green check"; they must lean on the
   research-assistant + the source text and produce a *reasoned* report.
   This is the "convention" enforcement category of `invariants.md §0` made
   concrete.

3. **Seams are the same reconciliation from two artifacts.** Reconstructor
   #4 ↔ mapper #2 (split/merge); reconstructor #7 ↔ mapper #7 (Maxim 10).
   §1.4 shows the discovery ("this is really two arguments"; "this edge is
   really *undermine*") often originates on the reconstruction side and must
   propagate to the map. Handled by the per-agent `align-*` skills.

4. **The synopsis is upstream of the whole alignment graph.** The shared
   label vocabulary the three `align-*` skills reconcile against is *coined*
   in `draft-synopsis`. Coin it deliberately.

5. **The chapter is the canonical whole-pipeline method.** Its "Main steps"
   callout (theses → reason hierarchy → argument map with PCS → detailed
   analysis) pins where each agent sits and is itself prime
   `compile-method-source` material for a future spec revision — a separate
   thread.

## Net skill inventory

- **Producers (seam) — drafted:** annotator 3 produce + 1 align (4); mapper
  6 produce + 1 align (7); reconstructor 7 produce + 1 align (8). Total **19**
  producer skills. Drafting kept the annotator's `mark-argumentation` and
  `wire-relations` **separate** (the borderline resolved toward two skills,
  grounded in the §1.2 direct-vs-indirect-objection reasoning).
- **Infrastructure (candidates, independent of the seam work):**
  `author-cue-constraint`, shared `run-ci`.
- **Unchanged / exemplars:** `draft-synopsis`, `onboard-project`,
  `compile-method-source`, all `validate-*`, all `read-*`.
- **No new skills:** project-manager, research-assistant.
- **Migration:** standing up the producer skills pulls the *procedural*
  lines out of those agent defs (the "imitate the example / flag conflicts",
  "run the validator before returning", "delegate method Qs to
  research-assistant" bits) into the skills; identity, ownership, and
  sandbox stay in the agent def.

## Material

Procedural source for the mapper (#4, #5) and the reconstructor (all
operations): **G. Betz, *Analyzing Arguments: A Practical Introduction*,
Chapter 1** — external file
`~/Documents/Philosophie/vortraege_paper/2017/Argumentationsbuch/Uebersetzung/kapitel01_en.md`.
Not in the repo. Sections used: §1.1 (find/specify/differentiate theses),
§1.2 (reason hierarchy), §1.3 (premise/conclusion, argument map), §1.4
(logical detail reconstruction, deductive validity, principle of charity,
hermeneutic cloverleaf).

Repo references: `resources/guidelines/{annotation,argdown-core,
argdown-mapping,argdown-reconstruction,rulebook,invariants}.md`;
`resources/schemes/annotation_scheme.xsd`; `.opencode/skills/*`.

## Open decisions / next steps

1. ~~**Annotator operation-axis pass.**~~ **Done** — catalog vetted against
   `annotation.md` + XSD + reference example; the verbatim constraint drops
   *differentiate units* and *refine titles/summaries*. One borderline left:
   whether *Wire dialectical relations* (#4) merges into *Mark* (#3).
2. ~~**Granularity confirmations at drafting.**~~ **Settled:** the mapper's
   seven operations stand as seven skills; the annotator's #3/#4 kept separate
   (`mark-argumentation` vs `wire-relations`).
3. ~~**Infrastructure skills.**~~ **Out of scope** this round
   (`author-cue-constraint`, `run-ci` deferred to a follow-up).
4. ~~**`invariants.md §3` generalisation.**~~ **Landed** (commit precedes the
   `align-*` skills, which cite it).
5. ~~**Draft `SKILL.md` files.**~~ **Done for all three producers** (19 skills,
   thin spines citing guidelines + invariants per P1/P5).
6. ~~**Agent-def migration.**~~ **Done** — each producer def has a
   `## Your Operations` index; duplicated method/validator lines removed;
   identity, ownership, sandbox retained (P4).
7. **Optional follow-ups** (not blocking): live-test the skills against the
   censorship reference example; the deferred infrastructure skills
   (`author-cue-constraint`, `run-ci`).
   - ~~A citable method guideline distilling ch.1 §1.1–1.4 (finding #5).~~
     **Declined** — the method stays embedded in the producer skills (the
     accepted P5 exception: the skills embed the one thing with no in-repo
     source to cite). Not to be revisited.
