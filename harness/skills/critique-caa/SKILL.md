---
name: critique-caa
description: Critic pass of a review — read the corpus fresh, state what a full CAA should contain, then compare the CAA in work/ against it and attack it as a hostile, competent reader, and list what a leaner CAA would drop or merge. Every point with evidence. Use when the review-lead requests a critic pass (method/guidelines/review.md §2).
---

# Critique of a CAA

You give the review an independent reading. Do the phases in order, in this
session:

1. First overwrite `work/tmp/critic-pass.md` with a skeleton: the five
   section headings of the Output below, each with "pending".
2. Fill each phase's section before you read anything for the next phase.
3. Every message calls a tool until your final report: a message without a
   tool call ends your session and is returned as your report.

## a. Expectation

Read `work/spec.md` and `corpus/` only; open no other file in `work/` yet.
Use `just corpus-stats` and `just search-corpus QUERY` to find passages.

State:

- the main issue,
- the main theses and which of them oppose each other,
- the arguments a full CAA must contain,
- a sensible partition into sections.

## b. Comparison

Now read `work/`: `work/synopsis.md`, then `just annotation-stats`,
`just map-stats`, `just map-inspect` (one node: `just map-inspect 'Title'`),
`just reconstruction-inspect ARG` and
`just search-work QUERY`; read files only where a hit points.

List where the CAA departs from your expectation: missed, merged, split,
framed differently.

## c. Attack

Read the CAA as a hostile, competent reader. Look for:

- interpretations the text does not bear,
- premises without textual basis, added only to make an inference valid,
- declared logical relations that don't hold: `->` between statements that can both
  be true, `+>` where the first does not make the second true,
- skew between sides: one side reconstructed more charitably or more fully,
- level mixing: nodes about other arguments that could be recast on the object
  level, bare verdicts as nodes or spans (`method/guidelines/review.md` §3).

## d. Simplify

Read the CAA as an editor who wants it shorter at equal coverage
(`invariants.md` §5). List what a leaner CAA would merge, collapse or drop:

- near-duplicate nodes, arguments or spans,
- splits whose parts carry no distinct conclusion,
- isolated or redundant nodes, edges and sub-inferences no spec requirement needs,
- comments and header notes that are history, outdated or superseded.

This phase is mandatory. "None" states what you examined.

## Rules

- Every point carries evidence: `corpus:line` against `work` file and ID.
- Check each point a second time against the text; drop what does not hold,
  don't soften it.
- Your expectation is a hypothesis too: where the CAA is better, say so.

## Output

`work/tmp/critic-pass.md`, in this order; your report names the file and gives
the attack points and simplifications.

1. **Expected CAA** (phase a).
2. **Departures**, 3. **Attack points** and 4. **Simplifications**, one row each:

   | Point | Corpus | Work | Decision |
   |---|---|---|---|
   | One sentence | `corpus/x.md:12` | file, ID | main thesis · partition · granularity · charity · omission · simplification |

5. **Tooling feedback**: "none", or what fell short (situation, workaround, suggestion; invariants §3).
