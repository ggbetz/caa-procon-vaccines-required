---
name: split-merge-argument-nodes
description: Split, merge, and differentiate the argument nodes of an argument map (work/reconstructions/map.argdown) so each node stands for exactly one argument — split a node that conflates several arguments, merge near-duplicate reasons, and tailor how premises are grouped (linked / parallel / serial). Use when a node has many outgoing arrows, bundles two justifications, or duplicates another.
---

# Splitting and Merging Argument Nodes

You adjust the **granularity** of the `<Argument>` nodes in
`work/reconstructions/map.argdown` so that each node stands for **exactly one
argument** (`[MAP-ONE-ARGUMENT-PER-NODE]`, Maxim 13.1). This operation *splits*
nodes that secretly hold several arguments, *merges* reasons that are really one
argument, and *tailors* how premises group into arguments.

It is about node boundaries, not wording (`refine-node-wording`), edge
correctness (`reconcile-relations`), or the theses (`differentiate-theses`).

## What good looks like

- Every argument node is **one** argument — one gist with one conclusion.
- Similar reasons that make the *same* point are **merged** into a single node
  (Maxim 12), not scattered as near-duplicates.
- A node that was doing the work of several arguments is **split**, with each
  resulting node carrying its own distinct conclusion and edges.
- The **tailoring** (which premises belong to one argument vs. different
  arguments) is a deliberate, recorded choice.

## Signals and moves

**Split a node when:**

- It has **many outgoing arrows.** One argument supports at most one claim
  (Maxim 13.3); many outgoing support/attack arrows usually mean the node stands
  for several distinct arguments that should be separated and drawn individually
  (Maxim 13.4).
- Its gist **bundles two independent justifications** — e.g. it justifies a
  measure by *two* separate goals, each of which independently supports the
  conclusion. Split into one argument per justification (in ch.1's censorship
  example, one "protection against exploitation" argument and one "protection
  against sordid attitudes" argument).
- Different objections turn out to target **different parts** of it — a reliable
  sign the "one" argument is really two.

**Merge nodes when:**

- Several reasons say the **same thing** or support the same conclusion by the
  same route. Group similar reasons and represent them as a single argument
  (Maxim 12).

**Tailor the argumentation.** How premises combine determines node count:

- *Linked* — premises work **together** in one argument (one node).
- *Parallel* — premises are premises of **different** arguments for the same
  conclusion (several sibling nodes).
- *Serial* — premises belong to different arguments in a **chain** of support
  (a nested chain of nodes).

Choosing linked vs. parallel vs. serial *is* the split/merge decision. On the
map you act on the **signals** above; the fine tailoring is confirmed when the
arguments are reconstructed, so a split you make here may be revisited from the
reconstruction side (`reconcile-relations`, and the reconstructor's own
split/merge). Keep the map and reconstructions consistent.

## Procedure

1. **Scan for signals** — nodes with many outgoing arrows, gists containing
   "and"/two goals, near-duplicate reasons.
2. **Split or merge**, giving each resulting node a distinct conclusion. Re-point
   the affected edges to the correct node.
3. **Preserve labels where you can.** A split coins new labels; record the old→new
   relation in a comment. Because labels are alignment currency, treat any label
   change other roles must mirror as a change request routed through the
   project-manager (`invariants.md §3`); reconcile the map's own cross-links with
   `align-map`.
4. **Keep nesting shallow** and grouped by valence (`[MAP-SHALLOW-NESTING]`,
   `[MAP-GROUP-BY-VALENCE]`).
5. **Validate** with `just map-lint` and `just map-validate`.

## Delegate when the method is in question

Whether a node is really one argument or two is high-judgment. When
underdetermined, consult `research-assistant` (**method**: framework, argumentation-theory
literature on linked/parallel/serial structure) before settling it, and flag the
decision and its alternatives in your report.

## Output

Edit `work/reconstructions/map.argdown`. Report back with: the splits/merges you
made and why, the tailoring choice (linked/parallel/serial) where it was
load-bearing, any label changes other roles must mirror (for the
project-manager to route), and the verbatim output of `just map-lint` and
`just map-validate`.
