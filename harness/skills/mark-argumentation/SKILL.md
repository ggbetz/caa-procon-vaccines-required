---
name: mark-argumentation
description: Mark arguments and claims in a sectioned annotation file (work/annotations/<doc>.yml) — add argument items for reasoning episodes and claim items for single propositional statements, each with a regex span at natural boundaries and an A- or C- ID with a content slug. Use after a text is partitioned into sections, to mark its argumentative units.
---

# Marking Arguments and Claims

You add the argumentative **units** as children of the section items in an
annotation file under `work/annotations/`: argument items for reasoning
episodes, claim items for single propositional statements. Each item locates
its span in the primary text by a `regex`; you never edit the primary text or
the rendering (`annotation.md §1`).

## What good looks like

- **Kind** follows the unit's role (`annotation.md §6.1`):
  - `argument` — a connected reasoning episode (reasons, objections, replies):
    a stretch of text that *argues*.
  - `claim` — a single propositional statement with an argumentative role (a
    premise, conclusion, objection-as-proposition).
  - A **bare verdict** (a rating without a reason: "This objection fails") is
    neither: leave it unmarked. A meta-level passage that gives reasons is
    marked as it stands (`annotation.md §6.1`).
- **Nesting** (`annotation.md §2.2`): arguments and claims sit in a section's
  `children`; a claim inside an argument's span goes in that argument's
  `children`; claims have no children. Siblings in text order, without overlap.
- **Spans sit at natural boundaries** — typically full sentences or clearly
  delimited clauses — and leave out unrelated material (headings, notes)
  (`annotation.md §6.2`).
- **IDs** name the content (see below).

## Spans

Rules in `annotation.md §3`. In short:

| Span | `regex` |
|---|---|
| Short phrase | the phrase, escaped: `'it is not the case that censorship is wrong in principle'` |
| Sentence or more | start and end joined by `.*?`: `'Censorship is wrong in principle\..*?a free and civilized society\.'` |
| Phrase that wraps a line | `\s+` between the words that may wrap: `'causes\s+harm to others'` |
| Phrase that occurs twice | context plus `(?<span>…)`: `'Therefore (?<span>it is not the case.*?in principle)'` |

Quote with single quotes; write `'` in the text as `''`; escape
metacharacters (`annotation.md §3`). The regex must match exactly once in the
whole primary text.

## IDs

Canonical: `method/schemas/annotation.cue`; rules: `annotation.md §4`.

- `A-` for arguments, `C-` for claims, then a slug of lowercase words joined by
  `-` that names the content: `A-racial-hatred`, `C-censorship`. At most 40
  characters.
- Unique within the file. Once cited (`supports`, `attacks`, `annotation_ids`),
  never renamed or reused for a different item.

## How to mark

1. **Work section by section.** Within each section, identify the reasoning
   episodes and the propositional statements.
2. **Add an item per unit**, in text order: `kind`, `id`, `regex`. Cut the span
   at a full sentence or clean clause; keep headings, editorial notes and
   layout residue (page numbers, running heads) outside
   (`annotation.md §6.2`).
3. **Differentiate by boundary.** To split one unit into two, or to mark a finer
   sub-claim, adjust the spans and add items. Where a distinction cannot be
   shown by spans alone, flag it for the map/synopsis rather than forcing it
   here.
4. **Annotate similar phenomena similarly** across the corpus — the same kind of
   passage gets the same item kind (`annotation.md §6.4`).
5. **Check after each section.** Run `just annotation-render` and fix every
   error, then `just annotation-validate`. Check the printed spans (first and
   last words, length) against the intended boundaries: an unescaped
   metacharacter or a too-greedy pattern can match at the wrong place. Load the
   `validate-annotations` skill for reading the report. At the end run
   `just annotation-lint`, `just annotation-render` and
   `just annotation-validate`.

## Notes and integration

- **Relations come next.** `supports`/`attacks` are the dialectical-structure
  pass — `wire-relations`. Since you choose the IDs, you may add an obvious
  relation while marking, but reasoning out the structure is its own
  operation.
- **Labels** (`labels`, linking an item to an Argdown node) are reconciled in
  `align-annotations`; keep any you add consistent with the synopsis
  vocabulary.

## Delegate when the method is in question

What counts as one argumentative unit, or claim-vs-argument for a borderline
passage, is exactly a `research-assistant` question (**method**: framework, annotation
literature). Consult before settling by intuition; flag the decision.

## Output

Edit the file under `work/annotations/`. Report back with: the units you marked,
any borderline kind or boundary decisions, and the verbatim output of
`just annotation-lint`, `just annotation-render` and `just annotation-validate`.
