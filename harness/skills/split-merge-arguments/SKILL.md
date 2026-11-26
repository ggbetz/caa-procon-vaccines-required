---
name: split-merge-arguments
description: Split one argument reconstruction into two (or merge reconstructions) under work/reconstructions/arguments/ — when a superfluous sub-inference reveals that "one" argument is really two with the same conclusion, or when premises tailor into linked/parallel/serial arguments. Use when relevance checking exposes a redundant step, or the argument bundles independent justifications.
---

# Splitting and Merging Argument Reconstructions

You adjust how reasoning is **tailored into arguments** in
`work/reconstructions/arguments/`: splitting a reconstruction that is really two
arguments, or merging reconstructions that are one. This is the reconstruction
counterpart of the mapper's node split/merge — keep the two consistent.

## The tell: a superfluous sub-inference

The reliable signal is **relevance**. If, after securing validity, one
sub-inference or premise turns out to be superfluous — the conclusion follows
without it — you often do not have *one* argument with a redundant part, but
*two different arguments with the same conclusion* (in ch.1, the two
"ineffectiveness" arguments fall out of exactly this observation). Split them:
each argument gets its own numbered reconstruction, its own premises, and the
shared conclusion.

Conversely, **merge** reconstructions whose premises really work together toward
one conclusion and were split without need (Maxim 12 — group similar reasons into
one argument).

## Tailoring: linked / parallel / serial

How premises combine decides the count:

- *Linked* — premises work together in **one** argument (one reconstruction).
- *Parallel* — premises belong to **different** arguments for the same
  conclusion (several reconstructions).
- *Serial* — premises belong to different arguments in a **chain** (a supporting
  reconstruction feeds a premise of another).

Which structure underlies a passage can only be decided *from the reconstruction*
— and some passages are equally plausibly linked or parallel (ch.1's Strategy 2
vs. Strategy 3). Record the tailoring choice; it is interpretive, not forced.

## How to split / merge

1. **Confirm the tell** with `just formalization-validate ARG` (relevance check): the
   redundant premise/step it flags is the split candidate.
2. **Split** — create the second argument file (bare `<Label>`, its own numbered
   PCS), give each argument the premises it actually uses, and let both point at
   the shared conclusion/target. **Merge** — fold one file's premises into the
   other and delete the merged file (`just file-delete work/reconstructions/arguments/FILE`).
3. **Wire the includes.** A new file needs its `@include` line in `main.argdown`;
   a deleted file needs its line removed. `main.argdown` must reach every file
   (`invariants.md §2`); confirm with `just map-lint`.
4. **Propagate to the map.** A split/merge changes the map's node structure,
   which the mapper owns. Reconcile your side; route the map change (a node to
   add, split, or remove) to the mapper through the project-manager
   (`invariants.md §3`) — never edit `map.argdown`.
5. **Validate** with `just reconstruction-lint`, `just map-lint`, `just map-validate` and `just reconstruction-validate ARG` (see `validate-argdown`, `validate-inferences`).

## Delegate when the method is in question

Linked-vs-parallel tailoring is a known-hard, often underdetermined call. Consult
`research-assistant` (**method**: framework, argumentation-theory literature on argument
structure) before settling it, and flag the alternatives in your report.

## Output

Edit, create or delete files under `work/reconstructions/arguments/` and their
`@include` lines. Report back with: the split/merge you made and the tell that
prompted it, the tailoring choice (linked/parallel/serial), the map change to
route to the mapper, and the verbatim recipe output.
