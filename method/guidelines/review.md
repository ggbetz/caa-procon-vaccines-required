---
title: Guidelines for Reviews
summary: "Review of a CAA: procedure, critic pass, flaw checklist, report (project agnostic)."
---

# 1. Procedure

Green checks are necessary, not sufficient: the review starts where they end.

| Step | Who | Output |
|---|---|---|
| 1. Checks | review-lead | `just all-validate`, `just all-evaluate`, `just all-stats`, `just all-screen`; check summary with screen counts (screened, flagged, skipped) |
| 2. Critic pass (§2) | research-assistant, delegated in the foreground | Expected CAA; critique with evidence |
| 3. Judgment questions | review-lead | An answer per question `just all-evaluate` lists, with evidence (file, ID), using step 2; screen results are evidence, the answer is the review-lead's |
| 4. Flaw checklist (§3) | review-lead | One line per flaw: found (evidence) or not found (what was examined) |
| 5. Report (§4) | review-lead | Review report to the project-manager |

Step 2 runs before the review-lead reads the artifacts in depth, so the
critic's expectation and the lead's reading stay independent. Screen
results are read after the critic pass is written.

Screens (skill `read-screens`) run only if the spec enables
`screening`. A flag (`suspect`, `unclear`) can be wrong: it is a reason
to read the item and becomes a finding only when the reading confirms it.
Every flag is read.

# 2. Critic pass

A fresh-context reading of corpus and CAA by the research-assistant with the
skill `critique-caa`:

| Phase | Output |
|---|---|
| a. Expectation, from `work/spec.md` and `corpus/` only | Main issue, main theses, the arguments a full CAA must contain, a sensible partition |
| b. Comparison with `work/` | Where the CAA departs from the expectation: missed, merged, split, framed differently |
| c. Attack | Stretched interpretations, premises without textual basis, skew between sides |
| d. Simplify | What a leaner CAA at equal coverage would merge, collapse or drop, incl. outdated notes (`invariants.md` §5) |

Every point carries evidence (`corpus:line` against `work` file and ID).

# 3. Flaw checklist

| Flaw | Sign |
|---|---|
| Metric gaming | Checks green, content thin; artifacts shaped to counts or coverage |
| Omitted passages | Corpus passages with argumentative content and no span, node or argument |
| Coarse partition | Sections whose summary cannot name their content in one or two sentences (`annotation.md` §6.3) |
| Ad hoc premises | Premises that exist only to make an inference valid, without textual basis |
| Relations by fiat | Declared `->` between statements that can both be true, or `+>` where the first does not make the second true (`argdown-reconstruction.md` [RECON-GROUNDING-RELATIONS]); screen `relation` |
| Formalization departs from statement | A formula with its declarations says something other than its statement; screen `formalization` |
| Missing opposition | Theses or claims the text opposes, not related in the map |
| Accumulation | Arguments and claims added over sessions, none removed or merged |
| Near-duplicates | Arguments or theses that differ in wording only |
| Level mixing | Nodes that refer to other arguments or statements and could be recast on the object level; verdict hubs; bare verdicts marked or mapped as arguments or claims (`argdown-core.md` [CORE-OBJECT-LEVEL], [CORE-NO-BARE-VERDICTS]; `annotation.md` §6.1) |
| Comment bulk | Comments and header notes with history, or outdated and superseded notes (`invariants.md` [LEAN-COMMENTS]) |
| Stale plan | Outdated or superseded tasks, notes and lessons in `work/plan.md`, `work/LESSONS_LEARNED.md` |
| Label drift | Labels and titles no longer match what the text says |
| Overclaiming | Plan or reports cite checks as green without their output |

# 4. Report

| Section | Content |
|---|---|
| Checks | Short summary; failing constraints with locations |
| Critic pass | Expected vs. actual CAA; critique points kept |
| Judgment questions | Answer per question, with evidence |
| Flaw checklist | Per flaw: found (evidence) or not found (what was examined) |
| Screen verdicts | Every flag with a one-line verdict, kept or dismissed; kept findings cite the screen result and the corpus line |
| Decisions | The reconstruction decisions the CAA rests on (main thesis, partition, granularity, charity, what is left out); per finding, the decision it traces to |
| Minor revisions | Fixes within the current decisions: target file · change · evidence · priority |
| Simplifications | Merges, collapses and deletions from critic phase d and the flaws Accumulation, Near-duplicates, Comment bulk: target file · change · evidence |
| Major revisions | Changes to a decision: decision affected · what is wrong with it · alternative · what must be redone · priority |
| Rejected major revisions | Per major revision the project-manager rejected: confirmed or upheld · evidence |
| Tooling feedback | `invariants.md` §3 |

- Every finding carries evidence.
- "No concerns" states what was examined.
- A major revision is not withheld, or rejected, because it is costly, turns checks red or lowers stats.
- Every decision is in scope. An RFC records a decision; it does not resolve a finding, and neither it nor a review request exempts the decision from review. A finding stays open until the artifact is changed.

Routing: the project-manager schedules minor revisions and simplifications as tasks and decides
on major ones, re-planning when it accepts one.
