---
name: check-premise-plausibility
description: Assess the plausibility of an argument reconstruction's premises (work/reconstructions/arguments/) and revise to make the argument as strong and plausible as possible — judge each premise exegetically (fit with the source text) and systematically (fit with the knowledge base), applying the principle of charity. Judgment-only, no machine validator. Use after an argument is valid, to check it is not valid at the cost of a false premise.
---

# Checking Premise Plausibility

You assess whether the premises of a reconstruction in
`work/reconstructions/arguments/` are **plausible**, and revise so the argument is
as strong and plausible as it can be. Deductive validity guarantees only that
*if* the premises hold the conclusion follows — an argument can be impeccably
valid and rest on an obviously false premise (as ch.1's over-general "bundle of
measures" principle shows). This operation catches that.

**There is no machine validator here.** No script checks whether a premise is
*true*. This is the "convention" enforcement category (`invariants.md §0`): you
must produce a **reasoned assessment**, grounded in the source text and the
knowledge base, not a green check.

## The two plausibility standards

Judge each premise on both, per the project's goal (`work/spec.md`):

- **Exegetical** — does the premise *fit the source text* and its context? For an
  exegetical analysis, an implicit premise's plausibility is measured mainly by
  its fit and relative consistency with what the text says.
- **Systematic** — does the premise fit the *knowledge base* / the scientific
  state of knowledge / a defensible belief system? For a systematic analysis,
  this can be decisive.

Distinguish, throughout, the three properties of an argument (Maxim 8): status of
the **premises** (this operation), status of the **conclusion**, and the
premise–conclusion **relation** (that is validity/relevance, a different
operation).

## How to check and revise

1. **Take each premise in turn**, especially the connecting premises and general
   principles added for validity — those are where implausibility hides.
2. **Assess it** exegetically and systematically. Where a premise is doubtful,
   ask whether a *qualified* version (add a condition, weaken an over-general
   principle) is both more plausible and still does the inferential work — ch.1
   repairs the bundle principle by adding compatibility conditions.
3. **Apply the principle of charity** (Maxim 22): within the existing scope of
   interpretation, reconstruct the argument as the *strongest and most plausible*
   one the text will bear. Charity guards against weaknesses that solely come
   from your interpretation rather than from the text.
4. **Consult the source and the knowledge base.** For exegetical fit, re-read the
   passage; for systematic fit, delegate to `research-assistant` (**background**) to check the
   knowledge base / literature. Ground the judgment; do not assert it.
5. **Record the assessment.** State, per doubtful premise, the standard applied,
   the verdict, and the revision — this reasoned report *is* the deliverable.

## The cloverleaf — this is one leaf

Making a premise more plausible often **breaks validity** (the ch.1 bundle case:
adding conditions to the principle loses the entailment, forcing new premises).
Then re-enter `revise-validity-relevance`, which may shift the conclusion and so
disturb `check-dialectical-function`. Traverse the loop (Maxim 23) under the
`revise` mode; backtrack to an earlier operation if a path dead-ends.

## Validation

Load the validate-argdown and validate-inferences skills and run `just reconstruction-lint`
and `just reconstruction-validate ARG` after any structural edit to confirm you did
not break syntax or a previously-passing inference — but remember **neither validates
plausibility**. The plausibility verdict is yours to argue.

## Output

Edit the argument file where you revised premises, and report: per doubtful
premise, the exegetical/systematic verdict and its grounds, the revisions made,
any validity/function tension you opened, and the verbatim output of whatever
mechanical checks you did run.
