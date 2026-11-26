---
name: encode-constraints
description: Add or adjust project-specific CUE constraints in work/constraints/argdown.specs.cue (checked by just map-validate against the merged Argdown model) or work/constraints/annotation.specs.cue (checked by just annotation-validate against the resolved annotation model) so they encode stable, machine-checkable requirements of work/spec.md. Use for any CUE constraint update.
---

# Encoding CUE Constraints

`work/constraints/argdown.specs.cue` tightens the generic schema
`method/schemas/argdown.cue` (same package `caa`) for this project.
`just map-validate` vets both against the JSON export of the merged model
(`main.argdown`).

Constraints on annotation files go in `work/constraints/annotation.specs.cue`
(optional). It tightens `method/schemas/annotation.cue`;
`just annotation-validate` vets both against the resolved model of each
annotation file. The procedure below applies, except:

- No JSON dump: take field paths (`items."<ID>".…`) from the header of
  `method/schemas/annotation.cue`.
- Run `just annotation-validate` in place of `just map-validate`.
- Step 5: make the constraint fail on an existing annotation file.

## Procedure

1. Read the spec sections to encode and the existing constraints
   (`work/constraints/*`, `method/schemas/argdown.cue` for `#PC`, `#Argument`,
   `#Statement`, `#Relation` and the derived counts).
2. Run `just map-validate`, then read `work/tmp/map.json`: the exact JSON that
   is vetted, rewritten on every run. Write constraints against the paths you
   see there, never against assumed paths.
3. Add or adjust constraints. Only tighten; never relax shipped checks. Cite the
   spec section each stable constraint implements.
4. `just spec-lint` (`just spec-fix` formats), then `just map-validate`; also
   `just spec-validate` if you changed `work/spec.md`. A failure on every node
   of a kind usually means a wrong constraint, not a wrong model: check the
   failing path against `work/tmp/map.json`.
5. Make each new constraint fail once on purpose: tighten it beyond the current
   model (e.g. `>=999`, or a value a known node violates) and run
   `just map-validate`. No error means the constraint checks nothing (a
   misspelled field or a pattern that matches no node passes silently). Then
   restore it.
6. If a constraint changes what earlier work must satisfy, ask the
   project-manager to add the follow-up tasks to `work/plan.md`.
7. CUE technicalities: ask the research-assistant (**tool syntax**) to look them up in
   `cue-lang-docs`, naming the construct (e.g. "comprehensions inside a
   struct", "pattern constraints"). The empirical check (steps 2, 5) decides.

## CUE patterns

| Intent | CUE |
|---|---|
| Minimum count | `reconstructionCount: >=3` |
| Every element of a list | `relations: [...{relationType: "support" \| "attack" \| "contradictory"}]` (no undercuts) |
| Conditional on a field | `arguments: [string]: { pcs: _, if len(pcs) > 0 { data: annotation_ids: _ } }` |
| Arguments selected by title | `arguments: [=~"^Argument from"]: pcs: [_, _, _, ...]` |

- A field used in a condition must be declared in the same struct (`pcs: _`);
  otherwise: `reference "pcs" not found`.
- Selecting by title relies on a naming convention; a renamed argument silently
  drops out of the check. Prefer constraints on all nodes of a kind.
- Never constrain list elements with a comprehension such as
  `for pc in pcs {pc: …}`: it adds a field named `pc` and fails on every
  argument.

## Do not encode

| Requirement | Already checked by |
|---|---|
| At least one argument; per reconstruction ≥ 1 premise, exactly one main conclusion | `method/schemas/argdown.cue` |
| Which arguments carry formulas (`formalize: selected \| all`) | the formalization checks |
| Validity, relevance, declared logical relations | the reconstruction and formalization checks |
| Grounding of map edges | the alignment check |
| Connected components, isolated nodes | map statistics (not in the JSON) |
