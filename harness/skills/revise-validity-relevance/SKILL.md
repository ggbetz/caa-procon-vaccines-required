---
name: revise-validity-relevance
description: Revise an argument reconstruction (work/reconstructions/arguments/) so it is deductively valid and every premise is relevant — add connecting premises to reach validity and lift them to general principles, then drop premises that merely restate the conclusion or do no work. Use once an argument's inference tree is in place but a sub-inference does not yet follow, or carries idle premises.
---

# Revising for Validity and Relevance

You revise an argument in `work/reconstructions/arguments/` toward the two
criteria of **reconstructive deductivism**: (i) the conclusion follows
*necessarily* from the premises (deductive validity), and (ii) each premise is
*necessary* to that justification (relevance). Try the deductive reconstruction
first; only if it plainly cannot be made to work — and you are unwilling to treat
the argument as fallacious — do you turn to non-deductive justification.

## What good looks like

- Each sub-inference is **deductively valid** — it instantiates a valid inference
  pattern, so it is impossible for its premises to be true and its conclusion
  false (Maxim 14).
- Every premise is **relevant** — remove it and the conclusion no longer follows.
  No premise merely restates the conclusion or sits idle (Maxim 26: no reasoning
  smuggled into premises).
- Added assumptions are **genuine linking premises**, ideally instances of a
  stated general principle — not ad-hoc necessary conditions.

## How to revise

1. **Sharpen so the form shows.** Reformulate premises and conclusion to make the
   logical form visible; adjust wordings to each other so the inference pattern
   is apparent (Maxim 16). Use only admissible substitutions (Maxim 20).

2. **Add connecting premises to reach validity.** Where the conclusion does not
   follow, identify the unspoken assumption and add it. Inserting an if-then
   (subjunction) connecting premise is a legitimate *first* step — it makes the
   inference trivially valid. List added premises the text doesn't state in
   `implicit_premises` (see `reconstruct-first-pcs`).

3. **Lift the subjunction to a general principle.** Do **not** stop at the
   trivial if-then. Ask whether the added subjunction is a special case of a
   general, plausible principle, and use that principle as the premise instead
   (Bowell/Kemp; Maxim 25 — reach for general principles as linking premises when
   no better option exists). This is what turns a rubber-stamp into a real,
   inspectable assumption.

4. **Avoid merely-necessary assumptions.** Do not add a premise just because it
   is necessary for the conclusion; that inflates the argument with conditions
   the arguer need not hold (Maxim 28). Add what does genuine inferential work.

5. **Cut the irrelevant.** Drop any premise that restates the conclusion or that
   the inference does not use. A superfluous premise or sub-inference is also a
   signal the argument is really two arguments — hand that to
   `split-merge-arguments`.

6. **Validate.** Load the `validate-inferences` skill and run `just reconstruction-validate ARG`
   and `just formalization-validate ARG` (validity and relevance checks). Both
   should pass; a relevance failure names the idle premise. The same run
   checks declared logical relations; fixes:

   | Result (`formalization.`) | Fix |
   |---|---|
   | `relation-fails`, "use `->`" | `><` holds only as contrary: change to `->` |
   | `relation-fails`, other | Correct a formula, or remove the relation if it does not hold |
   | `relation-unknown` | Simplify the formulas |
   | `relation-unchecked` (info) | None needed: a relation with an unformalized side is not checked |
   | `formula-clash` | One formula per title per file |

   Coherence results (`reconstruction.relations-inconsistent` and the like) come
   from `just reconstruction-validate` without ARG; see `validate-inferences`.

## The cloverleaf — this is one leaf

Validity does not stand alone. Making an inference valid can force a premise that
is **implausible** (`check-premise-plausibility`) or shift the **conclusion** off
its dialectical target (`check-dialectical-function`); fixing those can break
validity again. This is the hermeneutic cloverleaf (Maxim 23): re-enter these
operations in loops under the `revise` mode, and if a path dead-ends, backtrack —
to the inference tree, the split, even the thesis choice — rather than forcing a
bad fit.

## Delegate when the method is in question

Whether an inference is valid, or which general principle underwrites a linking
premise, is exactly what to check with `research-assistant` (**method**: framework,
informal-logic / argumentation-theory literature) before settling by intuition.

## Output

Edit the argument file under `work/reconstructions/arguments/`. Report back with:
the connecting premises you added and the general principle behind each, the
premises you cut as irrelevant, any new validity/plausibility/function tension
you opened, and the verbatim output of `just reconstruction-validate ARG` and
`just formalization-validate ARG`.
