---
name: wire-relations
description: Wire the dialectical structure of an annotation file (work/annotations/<doc>.yml) by adding supports/attacks ID lists among the marked arguments and claims — determine what each unit is a reason for or against, distinguishing direct from indirect objections, and build the reason hierarchy. Use after arguments and claims are marked, to record how they interact.
---

# Wiring Dialectical Relations

You record the **dialectical structure** of an annotation file under
`work/annotations/`: which marked units support or attack which, via the
`supports` and `attacks` fields. Marking (`mark-argumentation`) says *what the
units are*; this operation says *how they interact*. The fields sit on the
already-marked argument and claim items, but working out the structure is
a distinct reasoning pass.

## What good looks like

- `supports` / `attacks` are lists of IDs (`supports: [C-censorship]`), each
  naming an argument or claim **in the same annotation file**
  (`annotation.md §5.1`; checked by `annotation.cue`).
- They record **argumentative** support/attack only — not arbitrary association
  (`annotation.md §5.1`).
- The result is a **reason hierarchy**: direct reasons attach to the theses,
  higher-order reasons attach to the reasons they bear on — objections point at
  what they actually target.
- Comparable relations are wired **consistently** across the corpus
  (`annotation.md §6.4`).

## How to wire

Build the hierarchy by asking, of each unit, the questions that determine its
place:

1. **What exactly is it a reason *for* or *against*?** Point its `supports` /
   `attacks` at that specific target — a thesis-claim, or another argument/claim.
2. **Direct or indirect?** An objection often does *not* target the central
   thesis directly but a **premise or assumption of another argument**. Wire it to
   that argument, not the thesis (in ch.1, `<Con2>` attacks `<Pro2>` because it
   denies a connection `<Pro2>` relies on — so it attacks `<Pro2>`, and only
   indirectly the censorship-obligation thesis). Getting the *target* right is
   the substance of this operation.
3. **One reason or several?** If a unit bears on several targets in different
   ways, its relations should reflect that — and it may be a sign the span should
   be split (`mark-argumentation`).
4. **Any unspoken reason or thesis** the unit refers to? Note it for the
   synopsis/map; you can only wire to units that are items in the
   annotation file.

Sort and attach by the justificatory relations, allowing the structure to depart
from the text's linear order (Maxim 5). Distinguish first-order from higher-order
reasons by checking what each supports or attacks (Maxim 4).

## Scope and limits

- **Apparent relations, recorded — not yet grounded.** Here you record the
  intended/most-plausible support and attack relations. Whether an attack really
  holds against a reconstructed premise (undermine→attack, implicit premises) is
  settled later, on the map and in the reconstructions (`reconcile-relations`,
  `check-dialectical-function`). Wire the best current reading and flag the
  uncertain edges.
- **Validate.** Load the `validate-annotations` skill and run
  `just annotation-render`, then `just annotation-validate` — the schema checks
  that every `supports`/`attacks` ID names an argument or claim.

## House integration

- **Neutral and consistent** — the same kind of relation is wired the same way
  across the corpus (`annotation.md §6.4`).
- This is the annotation-level counterpart of the mapper's sketch/reconcile pass;
  the labels that let the two line up are reconciled in `align-annotations`.

## Delegate when the method is in question

Whether an objection targets a thesis or a premise, or is one relation or
several, is high-judgment — consult `research-assistant` (**method**: framework, argumentation
literature on dialectical structure) before settling, and flag the uncertain
edges in your report.

## Output

Edit the file under `work/annotations/`. Report back with: the relations you
wired, the direct-vs-indirect target decisions, the edges you are least sure of,
any unspoken reasons/theses to surface for the synopsis/map, and the verbatim
output of `just annotation-render` and `just annotation-validate`.
