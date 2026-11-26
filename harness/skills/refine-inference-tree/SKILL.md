---
name: refine-inference-tree
description: Dissect an argument reconstruction (work/reconstructions/arguments/) into interlocking sub-inferences with intermediate conclusions — break a multi-step argument into the smallest inferential steps, so every intermediate conclusion feeds a later step and every justificatory relation is its own sub-inference. Use when a reconstruction compresses several inferential steps into one, or hides reasoning inside a premise.
---

# Refining the Inference Tree

You dissect an argument in `work/reconstructions/arguments/` into **interlocking
sub-inferences**: the smallest inferential steps possible, linked by intermediate
conclusions (Maxim 17). This exposes the argument's real structure and is what
lets the validity, relevance, and formalization operations work on one clean step
at a time.

## What good looks like

Two criteria govern a well-formed inference tree:

1. **Every intermediate conclusion is used later.** Each intermediate conclusion
   inferred in a sub-argument figures as a premise in a *later* sub-inference
   (Maxim 19). An intermediate conclusion that nothing downstream uses is a sign
   the step is misplaced or superfluous.
2. **Every justificatory relation is its own sub-inference.** A relevant
   inferential move is reconstructed as an explicit sub-inference — *not*
   articulated inside a premise or a conclusion. If a single premise silently
   carries a "because", that reasoning belongs in its own step.

## How to refine

1. **Find the compressed steps.** Read the reconstruction back-to-front. Where a
   single inference jumps across what are really two or more moves — or where a
   premise contains a "because"/"since" that does justificatory work — mark it
   for dissection. (In ch.1's `<Censorship ineffective>`, "censorship won't
   influence consumption, *because* it can be circumvented" is a two-step line
   that becomes two sub-inferences.)

2. **Insert intermediate conclusions.** Break each compressed move into the
   smallest steps, introducing an intermediate conclusion for each, so the chain
   reads as a sequence of simple inferences (Maxim 17). Prefer inference rules
   that are as simple and familiar as possible (Maxim 29).

3. **Check the interlock.** Confirm each intermediate conclusion is consumed by a
   later `-- {"from": […]} --` step (Maxim 19), and that no relevant relation is
   left buried inside a statement. Keep the `from` lists accurate — they *are*
   the tree — and, after renumbering, the `implicit_premises` list too.

4. **Preserve dialectical function.** Inserting intermediate conclusions is also
   how you keep a valid reconstruction pointed at the right target: a step can be
   split so the final conclusion still matches the thesis or premise the argument
   must reach (developed in `check-dialectical-function`).

5. **Validate.** Run `just reconstruction-validate ARG` (see `validate-inferences`), which validates the tree structure. Fix a broken
   tree (dangling intermediate conclusion, unused step) before moving on.

## Notes

- This operation changes **structure**, not (yet) validity or premise content —
  a dissected step may still be invalid; that is `revise-validity-relevance`.
- Discovering that a sub-inference is **superfluous** often means the "one"
  argument is really two — hand that to `split-merge-arguments`.

## Delegate when the method is in question

How finely to dissect, or whether a move is one step or two, is a judgment call.
Consult `research-assistant` (**method**) when unsure, and flag the decision in your report.

## Output

Edit the argument file under `work/reconstructions/arguments/`. Report back with:
the sub-inferences you introduced, any superfluous step you found (for
`split-merge-arguments`), and the verbatim `just reconstruction-validate` output.
