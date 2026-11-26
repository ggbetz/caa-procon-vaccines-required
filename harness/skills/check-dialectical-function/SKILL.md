---
name: check-dialectical-function
description: Check that an argument reconstruction (work/reconstructions/arguments/) fulfils its intended dialectical function and revise if not — the conclusion must be identical to (or imply/contradict) the thesis or premise the argument targets; use the intermediate-conclusion fix and reduce "undermine" to attack. Use after making an argument valid, to check validity did not knock its conclusion off target.
---

# Checking Dialectical Function

You check whether a reconstruction in `work/reconstructions/arguments/` still does
its **dialectical job** — support or attack the thesis or premise it is meant to —
and revise if not. Securing validity often shifts a conclusion so it no longer
matches its target (in ch.1, the valid pro-argument's conclusion stops being
identical to `[Censorship obligation]`). This operation restores the function
without sacrificing validity.

Whether a conclusion really matches or contradicts its target is a reasoned
judgment. The relation that makes it explicit is declared in the argument file
(see below); `just formalization-validate` checks a declared logical relation
against the formulas, `just alignment-validate` checks that each map edge
follows from the declared logical relations.

## The function criteria

An argument fulfils its function only if its map edge is grounded
(`argdown-reconstruction.md [RECON-GROUNDING-RELATIONS]`):

- Against another argument, its conclusion **is identical to** or **entails**
  (`+>`) a premise of the target (support), or **contradicts** (`><`, exactly
  one true) or **is contrary to** (`->`, not both true) one (attack).
- Against a thesis, the thesis takes the place of the target's premise.
- Make the relation explicit: one statement (same title), or logical relations declared
  in the argument files; chains count. Never add a relation only to pass a
  check.

So check: does this argument's actual conclusion stand in the intended relation
to its actual target? Correct the reconstruction — and the map edges — in light
of the inferential structure (Maxim 10).

## Three repair moves

1. **The intermediate-conclusion fix.** When a now-valid argument concludes
   something that no longer equals its thesis, do not distort the premises or
   destabilise the thesis. Instead reinterpret the current conclusion as an
   **intermediate conclusion** and infer the real target from it via a small
   further step (e.g. modus ponens with an appropriate subjunction, or a
   predicate-logical step). Validity is preserved and the function is restored
   (ch.1 §1.4).

2. **Reduce "undermine" to attack.** When the argument casts doubt on a target's
   *inference* rather than a stated premise, make the target's **implicit
   premise** explicit (the effectiveness/optimality assumption, in ch.1) so the
   argument's conclusion contradicts that now-stated premise — turning an
   undermining relation into a plain attack. List it in the target's
   `implicit_premises`.

3. **Split at an intermediate conclusion.** When the contested statement is an
   intermediate conclusion of the target (or the relevant claim is an
   intermediate conclusion of the source), split that argument after it: the
   first part concludes it, the second takes it as a premise. Every inference is
   kept; the edge moves to the part that has the statement as premise
   (or conclusion), and the map gets `<First> +> <Second>`
   (`argdown-reconstruction.md [RECON-GROUNDING-RELATIONS]`).

## How to check and revise

1. **Identify the intended target** (from the map and the assignment) and the
   argument's **actual** conclusion.
2. **Test the relation** against the criteria above — identity/implication for
   support, contradiction for attack. Paraphrase both sides to see it clearly.
3. **Repair** with the intermediate-conclusion fix or the undermine→attack
   reduction as needed.
4. **Route the sibling edits.** The map's edges belong to the mapper, and
   making a target's implicit premise explicit changes *another* reconstruction
   you may not own. Reconcile your own file; route map-edge and other-argument
   changes through the project-manager (`invariants.md §3`). This is the
   reconstruction side of the mapper's `reconcile-relations`; keep them
   consistent.

   | Result | Fix |
   |---|---|
   | `ungrounded`, "it follows with …: declare it in the argument file of …" | Declare the named relations in that file, if they hold |
   | `ungrounded`, "split <X> after [I]" | Split the argument (move 3); route the new node and edges to the mapper |
   | `ungrounded`, "has no title" | Give the statement a title, then declare the logical relation |
   | `ungrounded`, no hint | Declare a logical relation that holds, or report to the project-manager for the mapper to revise the edge |
   | `grounding-skipped` | Fix the named relations first: they are inconsistent or force a statement |
5. **Validate** structure by loading the `validate-inferences` skill and running
   `just reconstruction-validate ARG` after edits; the *function* verdict itself
   is your reasoned argument.

## The cloverleaf — this is one leaf

Restoring function can change the conclusion, which can break **validity**
(`revise-validity-relevance`) or force a **less plausible** premise
(`check-premise-plausibility`). Traverse the loop (Maxim 23) under the `revise`
mode; if a target simply cannot be reached, backtrack — even to the thesis choice
(`differentiate-theses`, via the mapper).

## Output

Edit the argument file where you repaired function, and report: the intended
target, the relation before and after, the fix applied (intermediate conclusion /
undermine→attack), the map-edge and sibling-argument changes to route to their
owners, and the verbatim `just reconstruction-validate ARG` output.
