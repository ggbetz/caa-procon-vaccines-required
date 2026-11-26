---
name: align-reconstruction
description: Reconcile the logical reconstructions (work/reconstructions/arguments/) with the map and the annotations across the alignment seam — keep labels consistent with the map, attach annotation_ids at first occurrence for claim nodes coined in a reconstruction, ground map edges in the argument files, and route needed map/annotation edits to the project-manager. Use after reconstruction changes labels, introduces new claim nodes or changes premises and conclusions, or when the alignment validation reports inconsistencies or ungrounded edges.
---

# Aligning the Reconstructions

You reconcile `work/reconstructions/arguments/` (and the `@include` lines of
`main.argdown`) with the two artifacts they share vocabulary with — the map and
the annotations — across the **alignment seam** (`work/spec.md` → Alignment):
- shared labels;
- `annotation_ids` cross-links;
- grounding: every map edge follows from the logical relations declared in the
  argument files.

You **own only the reconstruction files** (`invariants.md §1`); you must never
edit `map.argdown` or the annotations. So this operation fixes your side and
*reports* the rest.

## What the reconstructor touches on the seam

- **Label consistency.** A premise or conclusion that reuses a claim node must
  use the map's **exact** label; a reconstruction must not silently rename or
  restate a shared claim (`[CLAIM-SINGLE-SENTENCE]`; `[LINK-XML-AT-FIRST-OCCURRENCE]`
  — reconstructors *must not break* existing cross-links).
- **New claim nodes.** A reconstruction can *coin* a new claim node (e.g. an
  intermediate conclusion promoted to a `[Label]`). If it corresponds to an
  annotated span and first occurs here, attach its `annotation_ids` block at that
  first occurrence (`[LINK-XML-AT-FIRST-OCCURRENCE]`). A newly coined claim that
  belongs on the map is a map change you route, not one you make.
- **Grounding.** An edge `<A> +> <B>` or `<A> -> <B>` is grounded when A's final
  conclusion entails (`+>`) or excludes (`->`) a premise of B, by the same
  statement or by declared logical relations, alone or chained
  (`argdown-reconstruction.md [RECON-GROUNDING-RELATIONS]`). In your files you
  can: make A's final conclusion a premise of B, under the same title; declare a
  logical relation that holds; give a statement the edge relates a title; split
  an argument at an intermediate conclusion. Moving the edge to a split part, or
  revising it, is a map change you route.

## Procedure — detect, reconcile own, propose sibling, report residual

The standard `align-*` spine (`invariants.md §3`), mirroring `align-map` from the
reconstruction side.

1. **Detect.** Run `just alignment-validate` (load the `validate-alignment` skill for
   how to read it). Each error is one concrete
   inconsistency: unknown item ID, unknown label, wrong label type, asymmetric
   link, ungrounded edge. Also check by eye: do your reconstructions reuse map
   labels exactly, and do any claim nodes you coined carry correct
   `annotation_ids`?

2. **Reconcile your own side.** Edit **only** files under
   `work/reconstructions/arguments/`: align a premise/conclusion label to the
   map's exact label, add or correct `annotation_ids` at the first occurrence of a
   claim node you coined (repo-relative paths, exact item IDs), fix a
   label-*type* mismatch that originates in your file. Ground edges by the hint
   of each `alignment.ungrounded`:

   | Hint | You do |
   |---|---|
   | "it follows with …: declare it in the argument file of …" | Declare the named relations in that file, if they hold for the statements as worded |
   | "split <X> after [I]" | Split X at [I]; route the edge change to the split part (step 3) |
   | "has no title … give it one" | Give the statement a title, then declare a logical relation that holds |
   | none | Declare a relation that holds, or reword A's final conclusion or B's premise so that one holds; otherwise route an edge revision (step 3) |
   | `alignment.grounding-skipped` | Fix the named relations first: they are inconsistent or force a statement true or false |

   Never declare a logical relation only to pass the check
   (`argdown-reconstruction.md [RECON-GROUNDING-RELATIONS]`, **Declare**).

3. **Propose the sibling edits.** Where the fix belongs to the **map** (a claim
   node to add/rename, a gist to change) or the **annotations** (an item to label,
   a `labels` value to correct, an edge to move to a split part or to revise),
   do **not** edit them. Emit a precise edit request (file, node/item, exact
   before→after) to the **project-manager**, who routes it to the mapper or
   annotator (`invariants.md §3`).

4. **Report residual.** State what stays misaligned pending the mapper's or
   annotator's action.

## House integration

- **First-occurrence discipline.** Attach/adjust `annotation_ids` only at a
  node's first occurrence, never on a later reference
  (`[LINK-XML-AT-FIRST-OCCURRENCE]`).
- **Includes.** If reconciliation added or removed an argument file, fix its
  `@include` line in `main.argdown` and confirm with `just map-lint`.
- **Re-validate.** Rerun `just alignment-validate` after reconciling; residual
  errors should map to the sibling edits you routed in step 3.

## Output

Edit files under `work/reconstructions/arguments/` (and `@include` lines). Report
back with: the reconstruction-side fixes you made, the **precise map- and
annotation-side edit requests** for the project-manager to route, the residual
misalignments and what they wait on, and the verbatim `just alignment-validate` output
(before and after).
