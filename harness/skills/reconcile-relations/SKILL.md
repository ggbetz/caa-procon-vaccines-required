---
name: reconcile-relations
description: Correct the support/attack relations of an argument map (work/reconstructions/map.argdown) in light of the arguments' logical reconstructions — check each edge against the dialectical-relation definitions, reduce "undermine" edges to plain attacks, and route needed reconstruction-side changes to the project-manager. Use once arguments are reconstructed, before arguments are assigned for reconstruction (to check that edges can be grounded), or when an edge's valence/target looks wrong.
---

# Reconciling Relations with the Reconstructions

You correct the **support/attack edges** of `work/reconstructions/map.argdown` so
they match the actual inferential structure of the arguments once those are
reconstructed (Maxim 10). Early edges are hypothesised generously in the sketch;
this operation grounds or repairs them against the premise-conclusion structures
the reconstructor has produced. You **own the map edges**; the reconstructions
are read-only for you (owned by the reconstructor, `invariants.md §1`).

## When an edge is warranted

An edge is warranted only if it is grounded
(`argdown-reconstruction.md [RECON-GROUNDING-RELATIONS]`): the source argument's
conclusion entails (support) or is incompatible with (attack) a premise of the
target argument; a claim takes the place of the conclusion or the premise.
Paraphrase both statements to see identity, entailment or incompatibility
clearly.

## Before reconstruction

When no reconstructions exist yet, check that each edge can plausibly be
grounded by the arguments as carved, edges into the central claims first
(`argdown-mapping.md [MAP-EDGES-GROUNDABLE]`). Where a reason only counts
for or against its target, split the node (`split-merge-argument-nodes`),
reword it (`refine-node-wording`), or revise the edge. Report the edges you
judged plausible and the changes you made.

## Reduce "undermine" to attack

An argument often *undermines* another — casts doubt on whether its premises
justify its conclusion — rather than contradicting a stated premise. On a
finished map, **reduce undermining to a plain attack**: make explicit the
**implicit assumption** of the undermined argument that the attacker is really
directed against, so the attacker's conclusion contradicts that (now stated)
premise.

Adding that implicit premise is a change to the **reconstruction**, which you do
not own. On the map you set the edge to the intended attack and its correct
target; the premise-addition is a request you route to the reconstructor
(see Procedure step 4). This is the map side of the same reconciliation the
reconstructor performs from its side — keep the two consistent.

## Procedure — detect, reconcile own, propose sibling, report residual

The standard seam spine (`invariants.md §3`), here against the reconstructions.

1. **Detect.** For each map edge, read the reconstructions of the nodes it
   connects (`work/reconstructions/arguments/*`). Check the edge against the
   condition above: does the source's conclusion truly match or contradict the
   target's premise/thesis? Watch for the signals from earlier operations — many
   outgoing arrows, an "undermine" that was sketched as a bare attack.

2. **Reconcile your own side.** Edit **only** `map.argdown`: fix the **valence**
   (support vs. attack), **re-point** an edge to the premise/argument it actually
   bears on, **add or remove** an edge the reconstruction warrants or refutes, and
   set undermining relations to their reduced attack form.

3. **Check grounding.** Run `just alignment-validate`. `alignment.ungrounded`
   means the edge does not follow from the logical relations declared in the argument
   files. Never ask for a relation only to pass the check. Lean on
   `research-assistant` (**method**) and the source text for the hard calls.

4. **Propose the sibling edits.** Where grounding an edge requires a change to a
   **reconstruction** — most often making an implicit premise explicit so an
   undermine becomes an attack, or splitting an argument whose structure the map
   now needs — do **not** edit the reconstruction. Emit a precise change request
   (which argument, which premise to add/split, why) to the **project-manager**,
   who schedules it for the reconstructor (`invariants.md §3`).

   | Result | Fix |
   |---|---|
   | `ungrounded`, "it follows with …: declare it in the argument file of …" | Request the named relations in that file (reconstructor, via project-manager), if they hold |
   | `ungrounded`, "split <X> after [I]" | Request the split (reconstructor, via project-manager); then move the edge to the new part |
   | `ungrounded`, no hint | Revise the edge (you), or request a relation that holds (reconstructor, via project-manager) |
   | `grounding-skipped` | Report to the project-manager; the reconstructor fixes the named relations first |

5. **Report residual.** State which edges remain hypothesised pending a
   reconstruction change, and which you could ground from the current
   reconstructions.

## House integration

- **Run `just map-lint` and `just map-validate`** for syntax/CUE after editing
  edges, and `just alignment-validate` (it checks edge grounding).
- **Neutral** throughout; correcting an edge is not endorsing the argument.

## Delegate when the method is in question

Judging identity vs. contradiction between a conclusion and a premise, or how to
reduce a particular undermining relation, is exactly the kind of methodological
call to check with `research-assistant` (**method**: framework, argumentation-theory
literature) before settling by intuition. Flag such decisions and alternatives.

## Output

Edit `work/reconstructions/map.argdown` (edges only). Report back with: the edges
you corrected and the reconstruction-based reasoning for each, the "undermine"→
attack reductions, the **precise reconstruction-side change requests** for the
project-manager to route to the reconstructor, the residual hypothesised edges,
and the verbatim output of `just map-lint` and `just map-validate`.
