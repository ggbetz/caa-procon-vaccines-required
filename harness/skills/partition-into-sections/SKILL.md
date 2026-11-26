---
name: partition-into-sections
description: Create an annotation file (work/annotations/<doc>.yml) for a primary text and partition the text into section items, each with a start regex, an S- ID, a unique title and a summary; sections cover the whole document without gaps. Use to start annotating a primary text, before marking arguments and claims.
---

# Partitioning a Text into Sections

You create the annotation file `work/annotations/<doc>.yml` for the primary
text `corpus/<doc>.md` and lay down its **sections**. Marking arguments and
claims (`mark-argumentation`) and wiring relations (`wire-relations`) come
after, as children of these sections.

You never edit the primary text or the rendering `work/annotated/<doc>.xml`;
you write structure only (`annotation.md §1`).

## What good looks like

- Front matter `source: corpus/<doc>.md`, then a list of section items
  (`annotation.md §2`).
- Each section has `kind: section`, an `S-` ID with a content slug
  (`annotation.md §4`), a `regex` that marks its start, a **unique, non-empty
  `title`** and a non-empty `summary`.
- Sections **partition the document**: each starts at a line start and ends
  where the next section at the same or a higher level starts. The first
  section starts at the first non-whitespace line (`annotation.md §3`).
- Layout as in `method/examples/censorship/annotations/censorship.yml`.

## How to partition

1. **Create the file.** Write `work/annotations/<doc>.yml` with the front
   matter. One annotation file per primary text, same base name and
   subdirectory.
2. **Draw section boundaries.** Segment the text into coherent argumentative
   stretches (a group of arguments, a pro/con block). Headings and source notes
   stay *inside* a section, unmarked; the first section starts at the top of
   the text. If a section's summary cannot name its argumentative content in
   one or two sentences, split it into child sections (`children`) along the
   text's own units, e.g. a pro/con list → one child section per position
   (`annotation.md §6.3`).
3. **Write the start regex.** Anchor at the line start with `^` and quote the
   first words of the section: `regex: '^## Con'`. Escape metacharacters, use
   single quotes (`annotation.md §3`). The regex must match exactly once in the
   whole text; add words until it does.
4. **Author ID, title and summary.** `S-` plus a slug naming the content. A
   short `title` that acts as a handle (unique within the file) and a
   one-or-two-sentence `summary` of the argumentative content
   (`annotation.md §6.1, §6.3`).
5. **Stay neutral.** Titles and summaries describe the argumentative moves;
   they do **not** rate or criticise the arguments (`annotation.md §6.4`).
6. **Validate.** Run `just annotation-lint` and `just annotation-render`; fix
   every error (see `validate-annotations`). Then `just annotation-validate`;
   check the printed section spans (first and last words) against the
   intended boundaries.

## House integration

- **Reuse the synopsis vocabulary.** Where a section corresponds to a debate
  part already named in `work/synopsis.md` (`draft-synopsis`), reuse that label
  as the section `title` — labels are the alignment currency coined in the
  synopsis (`invariants.md §1`; reconcile cross-component labels later with
  `align-annotations`).
- **Cover the whole corpus** (scope requirement; `work/spec.md` → scope).

## Delegate when the method is in question

What counts as one section, or how to treat borderline non-argumentative
material, is a judgment call — consult `research-assistant` (**method**: framework, relevant
literature) rather than guessing, and flag it in your report.

## Output

Write the file under `work/annotations/`. Report back with: the section
partition you laid down, any passage whose sectioning was unclear, and the
verbatim output of `just annotation-render` and `just annotation-validate`.
