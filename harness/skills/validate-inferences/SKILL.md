---
name: validate-inferences
description: Mechanically check formal inferences of reconstructed arguments for tree structure, SMT-LIB syntax, deductive validity and premise relevance. Use when working with formalized reconstructions or when asked to validate inference trees and redundancy.
license: AGPL-3.0
---

# Validate Formal Inferences

Mechanical checks on the inference structure and formalizations of
reconstructed arguments. Ownership and change routing:
`method/guidelines/invariants.md` §1, §3. Repairs: the skills
`refine-inference-tree`, `revise-validity-relevance`, `formalize-smtlib`.

## Recipes

Run in this order; later checks presuppose earlier ones.

1. `just reconstruction-validate [ARG]`: inference trees; without ARG also the global test.
2. `just formalization-lint [ARG]`: SMT-LIB syntax and declarations.
3. `just formalization-validate [ARG]`: validity, relevance, declared logical relations.

`ARG` (default: all arguments) is an argument title (`"Argument from X"`: only that argument) or a file name (`argument-from-x`, with or without `.argdown`: all arguments in that file); a title wins if both match. Errors fail a check. Exit code 0 = pass, 1 = check failed, 2 = usage or environment problem. `--json` gives a machine-readable report.

## What is checked

| Recipe | Checks |
|---|---|
| `reconstruction-validate` | Each inference tree: every inference has `from`, its indices are valid, distinct and earlier than the conclusion; every premise and intermediate conclusion is used |
| `reconstruction-validate` without ARG | Global test: all logical relations declared in all argument files and all inferences are jointly satisfiable, at title level (Z3; no formulas needed) |
| `formalization-lint` | Every statement of a formalized argument has a `formula`; SMT-LIB syntax; `declarations` well-formed, unique, with a gloss |
| `formalization-validate` | Each sub-inference deductively valid; no redundant premise (relevance); the declared logical relations `><`, `->`, `+>` (incl. `<-`, `<+`) between formalized statements in the same file hold (Z3) |

Not checked: relations with an unformalized side (counted as `relation-unchecked`). Which arguments must be formalized is set by `formalize: selected | all` in `work/spec.md`; unformalized arguments are skipped (info) or required accordingly.

## Results

| Result | Severity | Meaning | Fix |
|---|---|---|---|
| `tree` | error | `from` missing or invalid, an index duplicate, out of range or not earlier than the conclusion | Fix the `from` references (`refine-inference-tree`) |
| `tree` | warning | A premise or intermediate conclusion is used in no inference | Use it or drop it (`refine-inference-tree`) |
| `syntax` | error | A formula missing or not valid SMT-LIB; `declarations` malformed or duplicate | Fix the formula or its `declarations` (`formalize-smtlib`) |
| `formalization.gloss-missing` | warning | A declaration has no gloss | Say in words what the symbol stands for |
| `validity` | error | A sub-inference is not deductively valid, or no main conclusion | Add the missing premise or correct a formula (`revise-validity-relevance`) |
| `relevance` | error | A premise is redundant in a local or the global inference | Remove it or correct the inference (`revise-validity-relevance`) |
| `validity`, `relevance` | warning | Skipped: an earlier check failed for this argument | Fix the `tree` or `syntax` result first |
| `formalization.relation-fails`, message "use `->`" | error | `><` holds only as contrary | Change it to `->` |
| `formalization.relation-fails`, other | error | A declared logical relation does not hold | Correct a formula, or remove the relation if it does not hold |
| `formalization.relation-unknown` | warning | Z3 could not decide | Simplify the formulas (quantifiers, sorts) |
| `formalization.relation-unchecked` | info | A relation with an unformalized side | None; formalize the target only if you want it checked |
| `formalization.formula-clash` | error | Two formulas for one title in one file | Drop the inline formula or align it |
| `formalization.skipped` | info | Unformalized argument skipped (`formalize: selected`) | None |
| `reconstruction.relations-inconsistent` | error | Global test: a relation or inference in the listed core is wrong (often a `><` that should be `->`) | The owners of the files in the core correct it |
| `reconstruction.relations-unknown` | warning | Global test undecided | Simplify or report |
| `reconstruction.statement-forced` | warning | The core makes a statement logically true or false | Check whether it really is; if not, correct a relation in the core |
| `argdown.syntax` | error | The file does not parse | Fix at the line given |
| `argdown.metadata-mixed` | error | A metadata block opens one-line (`{key: …`) and continues on later lines; the parser silently drops its element | Close it on the same line, or put `{` alone at the line end and the keys below |

`reconstruction.relations-*` and `reconstruction.statement-forced` come only from `just reconstruction-validate` without ARG.
