---
name: consolidate-artifacts
description: Consolidation pass over the artifacts you own (annotations, map or reconstructions) — merge near-duplicates, collapse splits that add nothing, delete redundant or isolated nodes no spec requirement needs, and strip outdated, superseded or history comments and header notes. Use when the plan schedules a consolidation pass, or a review lists simplifications, Accumulation, Near-duplicates or Comment bulk.
---

# Consolidation pass

A CAA grows by default. This pass makes your artifacts smaller at equal
coverage (`invariants.md` §5 [LEAN-SIZE], [LEAN-COMMENTS]). Work on your own
artifacts only:

| Role | Artifacts |
|---|---|
| annotator | `work/synopsis.md`, `work/annotations/` |
| mapper | `work/reconstructions/map.argdown` |
| reconstructor | `work/reconstructions/arguments/`, `work/reconstructions/main.argdown` |

## 1. Candidates

Start from the candidates in your task (critic phase *d. Simplify*, review
flaws). Add your own:

- isolated nodes and small components (`just map-stats`, `just map-inspect`;
  one candidate with its neighbours: `just map-inspect 'Title'`),
- near-duplicates: nodes, arguments or spans that differ in wording only,
- splits whose parts carry no distinct conclusion or no distinct edges,
- sub-inferences or premises no conclusion needs,
- comments and header notes that are outdated, superseded or history.

Run your stats recipe first and keep its output: `just annotation-stats`
(annotator), `just map-stats` (mapper, reconstructor).

## 2. Content

- **Merge** near-duplicates into one node or argument; re-point their edges.
  For argument nodes follow `split-merge-argument-nodes`, for reconstructions
  `split-merge-arguments`.
- **Collapse** a split whose parts add no distinct conclusion.
- **Delete** a node, edge, argument or span that no spec requirement, corpus
  passage or grounded edge needs.

## 3. Meta

- Delete comments and header notes that break [LEAN-COMMENTS]: "attempted and
  removed", "previously", session or review ids, old→new label lists, decisions
  long settled.
- Shorten what stays to the open question or the undecided reading.

## Limits

- Remove nothing a spec requirement, an alignment link or a grounded edge
  needs. When in doubt, keep it and list it in your report.
- A removal that changes a label or link other roles use is a change request
  to the project-manager (`invariants.md` §3); remove your side only when the
  other side can follow.
- No new content in this pass.

## 4. Validate

Load your validate skills and run your checks (`validate-argdown`,
`validate-annotations`, `validate-inferences`, `validate-alignment` as your
role uses them). The pass adds no new error. Run the stats recipe again.

## Output

Report back with:

- what you merged, collapsed and deleted, one line each with node or file,
- comment and note lines removed (count),
- stats before and after (verbatim),
- candidates you kept, and why,
- change requests for other roles' artifacts,
- verbatim check output,
- **Tooling feedback**: "none", or what fell short (invariants §3).
