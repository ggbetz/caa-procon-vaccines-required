---
name: align-annotations
description: Reconcile the annotation files (work/annotations/) with the argument map and reconstructions across the alignment seam — set each item's labels to the shared Argdown labels with correct type discipline, fix the annotation side, and route needed map/reconstruction edits to the project-manager. Use after annotating or after Argdown labels change, or when validate-alignment reports inconsistencies.
---

# Aligning the Annotations

You reconcile the annotations under `work/annotations/` with the two Argdown
artifacts they share vocabulary with — the map and the reconstructions — across
the **alignment seam**: the `labels` on each argument and claim item, which name
the Argdown node(s) that item corresponds to (`work/spec.md` → Alignment). You **own
only the annotations** (`invariants.md §1`); you fix your side and *report* the
Argdown side.

## The annotation side of the seam

- Each argument or claim item may carry `labels`: a list of Argdown labels
  (`labels: [No-Harm trumps Freedom-of-Speech]`) (`annotation.md §5.2`).
- **Type discipline:** labels on an argument item name Argdown **argument**
  nodes; labels on a claim item name Argdown **claim** nodes
  (`annotation.md §5.2`).
- **Identity means sameness:** two items carrying the *same* label assert they
  present one and the same argument/claim (`annotation.md §5.3`).
- Argdown nodes point back via `annotation_ids`, keyed by annotation file path
  (`work/annotations/<doc>.yml`) and listing item IDs.
- Load the `validate-alignment` skill to mechanically check both directions (label
  existence, type discipline, symmetry with the Argdown side's `annotation_ids`).

## Procedure — detect, reconcile own, propose sibling, report residual

The standard `align-*` spine (`invariants.md §3`), from the annotation side.

1. **Detect.** Load the `validate-alignment` skill and run `just alignment-validate`.
   Each `[alignment] …` line is one concrete inconsistency — unknown label, wrong
   label type, asymmetric link. Also check by eye: does each item that corresponds
   to an Argdown node carry the right `labels`, with the right type?

2. **Reconcile your own side.** Edit **only** files under `work/annotations/`: add
   or correct an item's `labels` to the shared vocabulary, fix a label-**type**
   mismatch (an argument label wrongly on a claim item, or vice versa), and make
   two items that present the same node carry the *same* label.

3. **Propose the sibling edits.** Where the fix belongs to the **map** or a
   **reconstruction** — a node to rename to match a deliberate annotation label,
   a missing `annotation_ids` entry on the Argdown side, a node that should exist
   — do **not** edit those files. Emit a precise edit request (file, node, exact
   before→after) to the **project-manager**, who routes it to the mapper or
   reconstructor (`invariants.md §3`).

4. **Report residual.** State what stays misaligned pending the mapper's or
   reconstructor's action.

## House integration

- **Labels are the currency, coined upstream.** The shared vocabulary originates
  in `work/synopsis.md` (`draft-synopsis`). Before renaming a label to fix
  alignment, check which side holds the *intended* label; fix the drifted side,
  and if that side is Argdown, it is a proposal (step 3), not an edit.
- **Re-validate.** Run `just annotation-render` and `just annotation-validate`
  after editing, then rerun `just alignment-validate`; residual
  `[alignment]` lines should map to the sibling edits you routed in step 3.
  Never rename an ID that `annotation_ids` cite.

## Output

Edit files under `work/annotations/` (annotation side only). Report back with: the
label fixes you made, the **precise map- and reconstruction-side edit requests**
for the project-manager to route, the residual misalignments and what they wait
on, and the verbatim `validate-alignment` output (before and after).
