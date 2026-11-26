---
name: validate-argdown
description: Validate Argdown maps and reconstructions for syntax, include completeness, and the structural constraints map-validate checks (what they require, what an error means). Use when working with .argdown files or when asked to check maps or reconstructions against project constraints.
license: AGPL-3.0
---

# Validate Argdown Maps and Reconstructions

Checks `.argdown` files for syntax, includes, and CUE constraints that encode a
subset of the structural requirements of `work/spec.md`. Ownership and change
routing: `method/guidelines/invariants.md` §1, §3.

## Recipes

1. `just map-lint`: Argdown syntax of `main.argdown` and `map.argdown`, and the include graph.
2. `just map-validate`: CUE constraints on the merged model. Run it after `map-lint` passes.
3. Reconstructor and review-lead: the recipe reconstruction-lint `[FILE...]`, for the Argdown syntax of the argument files under `work/reconstructions/arguments/`, or of the given files (e.g. a snippet in `work/tmp/`).

Errors fail a check. Exit code 0 = pass, 1 = check failed, 2 = usage or environment problem. `--json` gives a machine-readable report.

## What is checked

| Item | Requirement |
|---|---|
| Includes | Every `.argdown` file under `work/reconstructions/` is reachable from `main.argdown` via `@include` (a never-included file is invisible to the CUE check); no `@include` target is missing |
| Model | At least one argument node |
| Argument with premises and conclusion | At least one premise, exactly one main conclusion |
| Argument without them (a gist on the map) | Nothing beyond a title |
| `annotation_ids`, `formula`, `declarations`, `implicit_premises` | Optional; checked for shape when present. `implicit_premises` lists premise numbers only |
| Relations | `support`, `attack`, `entails`, `contrary`, `contradictory`, `undercut` |
| Project tightenings | `work/constraints/argdown.specs.cue` |

Not checked here: whether nodes link to the annotations (a node without `annotation_ids` passes, e.g. a central thesis the text never states) and whether edges are grounded; both are `validate-alignment`. Inference trees and formalizations: `validate-inferences`.

## Results

| Result | Severity | Meaning | Fix |
|---|---|---|---|
| `argdown.syntax` | error | The file does not parse | Fix at the line given, before any other check |
| `argdown.metadata-mixed` | error | A metadata block opens one-line (`{key: …`) and continues on later lines; the parser silently drops its element | Close it on the same line, or put `{` alone at the line end and the keys below |
| `includes.orphan` | error | An argument file is not reachable from `main.argdown` | Add its `@include` to `main.argdown` (reconstructor) |
| `includes.dangling` | error | An `@include` names a missing file | Remove the line or restore the file (reconstructor) |
| `includes.entrypoint` | error | `main.argdown` is missing | Restore it (reconstructor) |
| `cue` | error | A constraint above is violated; the message names it and the node | Revise the map or the reconstruction. If the constraint itself looks wrong, don't work around it: ask the governance-steward via the project-manager |
| `map.title-collision` | warning | An argument and a claim share a title (valid Argdown, but labels and edges cannot tell them apart; `argdown-core.md`) | Rename one of the two (its owner), before annotation spans are labelled with it |
| `map.json-written` | info | The vetted model was written to `work/tmp/map.json` | None; inspect it when writing CUE constraints |
