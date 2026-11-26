---
name: refine-node-wording
description: Refine the wording of argument gists and node titles in an argument map (work/reconstructions/map.argdown) so premises and conclusions are transparent and dialectical relations are easy to trace — apply the "because" reformulation, use identical wording for identical meaning, and reword "undermine" edges toward plain attacks. Use when gists are vague, titles are bare tags, or a relation is hard to read off the wording.
---

# Refining Node Wording

You improve the **wording** of the `<Argument>` gists and node titles (and claim
sentences) in `work/reconstructions/map.argdown` so that the reasoning is
transparent and the dialectical relations can be traced directly from the text.
This operation changes wording only — not node boundaries
(`split-merge-argument-nodes`), grouping (`group-subdebates`), or which edges
exist (`reconcile-relations`).

## What good looks like

- Each gist makes its **premises and conclusion** visible — a reader can see
  what is being concluded and on what grounds.
- **Titles are content-bearing handles** — they name the argument's point, not a
  bare topic tag.
- **Identical meaning is written in identical words** across the map, so shared
  claims and the relations between nodes are visible at a glance.
- Where an edge is really an *undermining* relation, the wording is adjusted so
  the map can show a **plain attack**.

## Moves

1. **The "because" reformulation.** Reword a gist so the split between
   justification and conclusion is explicit — a "Because … therefore …" shape
   makes premises vs. conclusion transparent (`[MAP-ONE-ARGUMENT-PER-NODE]`).
   The reference gists follow this pattern: *"Because free speech sometimes
   causes serious harm to others, freedom of speech is not an absolute right."*

2. **Adequate formulation.** Choose the formulation — even if it departs from the
   text's exact words — that most adequately represents the reason. Make
   statements complete, truth-apt, and as precise and informative as possible
   (Maxim 1).

3. **Identical wording for identical meaning.** When two nodes assert the same
   thing (a claim reused as a premise elsewhere, a conclusion that is another
   node's premise), write it in the *same* words (Maxim 11). This is what lets a
   support/attack relation be read straight off the wording, and keeps the map
   aligned with the reconstructions.

4. **Reduce "undermine" toward attack (wording facet).** When A *undermines* B —
   casts doubt on B's inference rather than contradicting a stated premise —
   reword so the relation surfaces as a plain attack: make B's implicit
   assumption explicit in B's gist, and reword A so its conclusion targets that
   assumption. (Adding the implicit premise to the *reconstruction* is the
   reconstructor's job; here you make the map's gists carry the relation. The
   full edge correction is `reconcile-relations`.)

5. **Titles as handles.** Give each node a short title that names its content
   (`<Education more effective>`, not `<Con4b>`), so the map is readable and the
   title can serve as a stable reference.

## House integration

- **Neutral, non-evaluative** wording throughout — sharpen the claim, do not rate
  it.
- **Object level** (`[CORE-OBJECT-LEVEL]`, `argdown-core.md`): strip references
  to other nodes ("contrary to the X argument", "this objection") from gists and
  claims; say what is said about the issue, and let the relations show what
  attacks what.
- **Wording changes can ripple.** Rewriting a gist to match a sibling's wording
  keeps the map self-consistent; if it changes a **label** (not just gist text),
  that label is shared vocabulary — reconcile the map's cross-links with
  `align-map` and route any sibling-artifact edit through the project-manager
  (`invariants.md §3`).
- **Claim nodes stay single sentences** (`[CLAIM-SINGLE-SENTENCE]`); never move
  reasoning into a claim while "clarifying" it.
- **Validate** with `just map-lint` and `just map-validate`.

## Delegate when the method is in question

Whether a reformulation preserves the argument's meaning is a judgment call. When
unsure, consult `research-assistant` (**method**) before committing a rewrite that changes
what an argument says, and flag it in your report.

## Output

Edit `work/reconstructions/map.argdown`. Report back with: the gists/titles you
reworded, any "undermine"→attack reformulations, any label changes other roles
must mirror (for the project-manager to route), and the verbatim output of
`just map-lint` and `just map-validate`.
