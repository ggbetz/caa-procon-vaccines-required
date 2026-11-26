---
title: Dynamic Project Plan
owner: project-manager
---

# How To Use This Plan

This plan defines current and near-term work. It grows iteratively — start with a few tasks, add more as work unfolds.

**Status markers**: `[ ]` planned, `[~]` delegated / in progress, `[x]` completed

**Task format**: One task per line, short verb phrase. Optional tags in parentheses:
- `agent:` project-manager | research-assistant | annotator | mapper | reconstructor | governance-steward | review-lead
- `milestone:` M0–M7, R<n>

**As you work**: Mark progress, adapt dynamically, delete obsolete tasks (keep `[x]` tasks in place until their milestone is reached), reopen completed ones when later work warrants it, add new tasks or milestones, make generic tasks concrete with specific targets (file names, section IDs, page ranges).

# Current Project Phase

*Label:* nascent

*Legend:* nascent (initialization) → growing (building toward first viable prototype) → mature (iterating with fallback) → complete (stable)

# Project Milestones

Milestones count as reached only when the named validators are green (definition of done — attach validator output when marking complete).

**Adapting milestones.** Revise milestones freely — reword, split, merge, add, re-sequence, redefine what counts as reaching one. They're your tool for tracking progress toward the spec. Just two limits: never edit `work/spec.md` (if it needs to change, propose an RFC via the governance-steward — `invariants.md §4`); and keep milestones honest — reaching one must mean real progress on actual spec requirements, so that finishing them all means the spec is met. Milestones measure coverage, not freeze points: reaching M3 or M4 may reopen the synopsis, annotations or map, and such revision tasks belong in the plan like any other.

**Restructuring milestones.** An accepted major revision opens one: `R<n> <what changes>`, with the current `just all-stats` and the numbers you expect to drop. While it is open, validate checks may be red; lint stays green. It closes when `just all-validate` is green again and the review-lead confirms the finding is resolved; a consolidation pass follows.

- [ ] **M0** Project initialized (corpus normalization checked, working files in place) — `just corpus-lint` green; project charter `work/rfcs/0000-project-charter.md` consulted if present (its absence means the shipped spec defaults are in effect)
- [ ] **M1** Corpus surveyed, key issues identified (coarse synopsis)
- [ ] **M2** First aligned slice (annotations + argument map) — `just annotation-lint`, `just annotation-validate`, `just map-lint`, `just map-validate`, `just alignment-validate` green
- [ ] **M3** First end-to-end slice (1–3 reconstructions, grounded, no formalization) — M2 validators plus `just reconstruction-lint`, `just reconstruction-validate` green
- [ ] **M4** Formalization of key arguments (spec `formalize`, scale and exactness requirements) — `just formalization-lint`, `just formalization-validate` green
- [ ] **M5** Baseline CAA coverage for entire corpus — `just all-validate` green
- [ ] **M6** Consolidated CAA with baseline quality — `just all-validate` green; the review-lead's report answers every judgment question of `just all-evaluate` with evidence, at baseline quality (a passing `all-evaluate` covers the checks only); consolidation pass done, and the review finds no Accumulation, Near-duplicates or Comment bulk flaw
- [ ] **M7** CAA fully meeting the RRS in spec.md — as M6, against the full RRS

---

# Current Sprint

<!-- Active work: 2-4 tasks you're working on right now -->

- [ ] Run corpus normalization check (`just corpus-lint`, check only; if changes needed, stop and ask the principal to run `just corpus-fix`) (agent: project-manager; milestone: M0)
- [ ] Create working stub for work/synopsis.md (agent: annotator; milestone: M0)

# Next Up

<!-- Queued for near future: 5-10 tasks for the upcoming cycles -->

- [ ] Survey primary corpus and record main themes (agent: research-assistant; milestone: M1)
- [ ] Draft coarse argumentative synopsis of whole corpus in work/synopsis.md (agent: annotator; milestone: M1)
- [ ] Choose first target slice (chapter or section) for detailed analysis, record choice in this plan (agent: project-manager; milestone: M2)
- [ ] Draft first-pass annotations for target slice in work/annotations/ (agent: annotator; milestone: M2)
- [ ] Build initial argument map for slice in work/reconstructions/map.argdown, replacing the stub placeholder (agent: mapper; milestone: M2)

# Backlog

<!-- Longer-term ideas and milestone-related work -->

- [ ] Align labels and references between annotations and map for first slice (agent: mapper; milestone: M2)
- [ ] Draw only edges a reconstruction can back up: check the slice's edges into the central claims and revise the map where needed (`argdown-mapping.md [MAP-EDGES-GROUNDABLE]`) (agent: mapper; milestone: M3)
- [ ] Select 1-3 flagship arguments from map; draft and ground their reconstructions in work/reconstructions/arguments/; no formalization yet (agent: reconstructor; milestone: M3)
- [ ] Formalize key arguments per spec (formalize, scale and exactness requirements), incl. inline relation targets where useful (agent: reconstructor; milestone: M4)
- [ ] Define next coverage targets beyond initial slice (agent: project-manager; milestone: M5)
- [ ] Extend annotations to cover whole corpus at minimal required scope (agent: annotator; milestone: M5)
- [ ] Consolidation pass before closing M5: critic phase d via review-lead, then `consolidate-artifacts` per role on its own artifacts; clean up plan and lessons (agent: annotator, mapper, reconstructor, project-manager; milestone: M5)
- [ ] Refine CAA to be broadly consistent with work/spec.md (agent: reconstructor; milestone: M6)
- [ ] Consolidation pass before closing M6, and again after each R-milestone closes (as for M5) (agent: annotator, mapper, reconstructor, project-manager; milestone: M6)

---

**Example of making tasks concrete**: 
- Generic: "Choose first target slice for detailed analysis"
- Concrete: "Choose ch. 2 §2.3–2.5 as first target slice and record in work/synopsis.md"
