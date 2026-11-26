---
name: align-map
description: Reconcile the argument map (work/reconstructions/map.argdown) with the annotations across the alignment seam — check shared labels and annotation_ids cross-links with validate-alignment, fix the map side, and route needed annotation-side edits to the project-manager. Use after mapping or annotating changes labels/spans, or when validate-alignment reports inconsistencies.
---

# Aligning the Map with the Annotations

You reconcile `work/reconstructions/map.argdown` with the annotations across
the **alignment seam**: the shared label vocabulary and the `annotation_ids`
cross-links that tie each map node to the annotation items it comes from
(`work/spec.md` → Alignment). The seam is bilateral, but you **own only the
map** (`invariants.md §1`). So this operation fixes the map side and *reports*
the annotation side — it never edits across the ownership boundary.

## The seam, concretely

- Each map claim/argument node attaches an `annotation_ids` block at its **first
  occurrence** (`[LINK-XML-AT-FIRST-OCCURRENCE]`), listing the annotation file(s)
  (`work/annotations/<doc>.yml`) and item IDs it derives from.
- A node's **label** must match the label the annotation carries for the same
  item (`labels` on argument and claim items), and the label *type* must agree
  (argument labels on argument items, claim labels on claim items).
- Load the `validate-alignment` skill to mechanically check both directions of
  this correspondence (existence, type discipline, symmetry).

## Procedure — detect, reconcile own, propose sibling, report residual

This is the standard `align-*` spine (`invariants.md §3`).

1. **Detect.** Load the `validate-alignment` skill and run `just alignment-validate`.
   Each `[alignment] …` line is one concrete inconsistency — a missing file, unknown
   item ID, unknown label, wrong label type, or an asymmetric link. Also diff by
   eye: does every map node that comes from an annotated span carry the right
   `annotation_ids`, and vice versa?
   `alignment.ungrounded` is an edge that is not grounded
   (`argdown-reconstruction.md [RECON-GROUNDING-RELATIONS]`): handle it with
   `reconcile-relations`.

2. **Reconcile your own side.** Edit **only** `map.argdown`:
   - add or correct `annotation_ids` at each node's first occurrence, using
     repo-relative paths and the exact item IDs (`[LINK-XML-AT-FIRST-OCCURRENCE]`);
   - align a node's **label** to the shared vocabulary where the map is what
     should change (e.g. the map drifted from the coined label);
   - fix label-*type* mismatches that originate on the map (an argument gist
     mislabelled as a claim, etc.).

3. **Propose the sibling edits.** Where the **annotation** side is what must
   change — an item mislabelled or unlabelled, a label the annotator should rename
   to match a deliberate map change, a missing `labels` attribute — do **not**
   edit the annotations. Emit a precise edit request (file, item ID, exact
   before→after) as ordinary worker feedback to the **project-manager**, who
   schedules it for the annotator (`invariants.md §3`).

4. **Report residual.** State what remains misaligned pending the annotator's
   action, so the caller knows the seam is not yet green and why.

## House integration

- **Labels are the currency.** Before renaming a label to fix alignment, check
  whether the map or the annotation holds the *intended* vocabulary (coined in
  the synopsis via `draft-synopsis`). Fix the drifted side; if that side is the
  annotation, it is a proposal (step 3), not an edit.
- **Read IDs, never derive them.** The `annotation_ids` are the annotator's IDs,
  owned and assigned on the annotation side. Read each one **verbatim** from the
  item's `id:` in `work/annotations/*.yml`; never mint or guess an ID. An ID you
  cannot find on an actual item is a residual to route to the annotator (step 3),
  not one to invent here.
- **First-occurrence discipline.** Never add or change `annotation_ids` on a
  later reference to a node — only at its first occurrence
  (`[LINK-XML-AT-FIRST-OCCURRENCE]`).
- **Re-validate.** After reconciling the map side, run `just alignment-validate`
  again and paste the output; residual `[alignment]` lines should correspond to
  the sibling edits you routed in step 3.

## Output

Edit `work/reconstructions/map.argdown` (map side only). Report back with: the
map-side fixes you made, the **precise annotation-side edit requests** for the
project-manager to route to the annotator, the residual misalignments and what
they wait on, and the verbatim `validate-alignment` output (before and after).
