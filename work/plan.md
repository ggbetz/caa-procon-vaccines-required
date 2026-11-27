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

- [x] **M0** Project initialized — corpus-lint green (0 errors); no project charter in work/rfcs/, shipped spec defaults in effect
- [x] **M1** Corpus surveyed, key issues identified (coarse synopsis in work/synopsis.md; survey in work/tmp/survey-vaccines.md)
- [x] **M2** First aligned slice (whole corpus: annotations + argument map) — annotation-lint, annotation-validate, map-lint, map-validate, alignment-validate all green (0 errors each); 14 arguments, 1 claim, 18 relations, 1 component
- [x] **M3** First end-to-end slice (4 reconstructions, grounded, no formalization) — M2 validators plus `just reconstruction-lint`, `just reconstruction-validate` green
- [x] **M4** Formalization of key arguments (4 flagships: Religious Freedom, Herd Immunity, Medical Consensus on Safety, No Trust in Regulators) — formalization-lint/validate green; Z3 inference checks pass
- [x] **M5** Baseline CAA coverage for entire corpus — `just all-validate` green (all 13 checks passed, 0 errors); 14/14 arguments reconstructed, all 18 map edges grounded
- [x] **M6** Consolidated CAA with baseline quality — `just all-validate` green; review-lead answered all 32 judgment questions of `just all-evaluate` with evidence at baseline quality; no Accumulation, Near-duplicates or Comment bulk flaw; 6 minor/medium issues, all documented
- [x] Open RFC documenting the framing decision (mandates vs. vaccination generally) and the coined central claim [Mandates Justified] — RFC 0001 accepted (work/rfcs/0001-framing-decision-mandate-thesis-coined-central-claim-and-side-assignment.md); spec-lint/validate green (agent: governance-steward; milestone: M7)
- [~] Verify CAA fully meets the RRS in work/spec.md; resolve any gaps (agent: review-lead; milestone: M7)
- [x] **M7** CAA fully meeting the RRS in spec.md — review-lead verified every RRS requirement (met; all-validate + all-evaluate green, 0 errors); `just all-screen` passed (0 errors, 20 advisory warnings: relation-suspect/edge-unclear flags on declared relations whose grounding is implicit — consistent with the documented bridging-premise design)

---

# Current Sprint

- [x] Run corpus normalization check (`just corpus-lint` green, 0 errors) (agent: project-manager; milestone: M0)
- [x] Survey primary corpus — report in work/tmp/survey-vaccines.md (agent: research-assistant; milestone: M1)
- [x] Draft coarse argumentative synopsis of whole corpus in work/synopsis.md — synopsis-lint green (agent: annotator; milestone: M1)
- [x] Choose first target slice: whole corpus (corpus/vaccines.md, 45 lines, 14 arguments) — small enough for a full first pass (agent: project-manager; milestone: M2)

# Next Up

- [x] Draft first-pass annotations for whole corpus in work/annotations/vaccines.yml — lint+validate green; 3 sections, 14 arguments, 14 claims, 19 relations (agent: annotator; milestone: M2)
- [x] Build initial argument map for the whole corpus in work/reconstructions/map.argdown — map-lint+map-validate green; 14 args, 1 claim, 19 relations, 1 component (agent: mapper; milestone: M2)
- [x] Align labels and references between annotations and map for the whole corpus — annotation-lint/validate, map-lint/validate, alignment-validate all green (agent: annotator then mapper; milestone: M2)
- [x] Select 1-3 flagship arguments from map; draft and ground their reconstructions in work/reconstructions/arguments/; no formalization yet — 4 files done (Religious Freedom, Herd Immunity, Medical Consensus on Safety, No Trust in Regulators), reconstruction-lint/validate green, alignment-validate green (agent: reconstructor; milestone: M3)
- [x] Refine validity/relevance of the 4 flagship reconstructions — inference trees decomposed, bridging premises surfaced, all checks green (agent: reconstructor; milestone: M3)
- [x] Reconstruct remaining 10 arguments in pairs, grounding their map edges — all 14 arguments now reconstructed; reconstruction-lint, reconstruction-validate, alignment-validate green (0 errors); all map edges grounded (agent: reconstructor; milestone: M3)
- Decision: <Natural Immunity> reconstructed on the effectiveness reading (evidence from CHOP/Mayo, pro-vaccine sources); the weaker unnaturalness reading kept as one flagged premise
- Decision: claim nodes coined in reconstruction files (e.g. [Vaccines Save Time and Money]) are not map claim nodes; C-span annotation_ids live in file header comments only (house style)
- Decision: 4 flagship reconstructions done (Religious Freedom, Herd Immunity, Medical Consensus on Safety, No Trust in Regulators) — reconstruction-lint/validate green
- Decision: remove the direct map edge <No Trust in Regulators> -> [Mandates Justified] (ungrounded; attack is indirect via undercutting <Medical Consensus on Safety>, matching annotation A-no-trust which attacks A-medical-consensus only)
- Decision: edge direction fixed to text — `<Medical Consensus on Safety>` attacks `<Serious Side Effects>` (consensus argument rebuts the side-effects claim; annotation grounding confirmed by annotator)
- Decision: drop the hypothesised `<No Trust in Regulators>` → `<Save Lives>` edge (no textual basis in annotations)
- Decision: `[Mandates Justified]` central claim has no corpus span (Background only describes mandates); noted in map header, annotation side cannot mirror it
- [x] Build initial argument map for slice in work/reconstructions/map.argdown, replacing the stub placeholder (agent: mapper; milestone: M2)

# Backlog

<!-- Longer-term ideas and milestone-related work -->

- [x] Align labels and references between annotations and map for first slice (agent: mapper; milestone: M2)
- [x] Draw only edges a reconstruction can back up: check the slice's edges into the central claims and revise the map where needed (`argdown-mapping.md [MAP-EDGES-GROUNDABLE]`) (agent: mapper; milestone: M3)
- [x] Select 1-3 flagship arguments from map; draft and ground their reconstructions in work/reconstructions/arguments/; no formalization yet (agent: reconstructor; milestone: M3)
- [x] Formalize key arguments per spec (formalize, scale and exactness requirements), incl. inline relation targets where useful (agent: reconstructor; milestone: M4)
- [x] Define next coverage targets beyond initial slice (agent: project-manager; milestone: M5)
- [x] Extend annotations to cover whole corpus at minimal required scope (agent: annotator; milestone: M5)
- [x] Consolidation pass before closing M5: critic phase d via review-lead, then `consolidate-artifacts` per role on its own artifacts; clean up plan and lessons (agent: annotator, mapper, reconstructor, project-manager; milestone: M5)
- [x] Refine CAA to be broadly consistent with work/spec.md (agent: reconstructor; milestone: M6)
- [x] Consolidation pass before closing M6, and again after each R-milestone closes (as for M5) (agent: annotator, mapper, reconstructor, project-manager; milestone: M6)
- [ ] Optional enhancements from M7 review (not required by spec): add claim nodes for the two competing positions (mapper); label the 14 corpus claim spans and cross-link them to reconstruction conclusions (annotator+mapper)

---

**Example of making tasks concrete**: 
- Generic: "Choose first target slice for detailed analysis"
- Concrete: "Choose ch. 2 §2.3–2.5 as first target slice and record in work/synopsis.md"
