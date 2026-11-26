---
title: "RFC 0009: Reflective review"
status: implemented
owner: principal (template maintainer)
---

# RFC 0009: Reflective Review

## Status

**Implemented (2026-11-13), minimal version.** All changes of §8 in place;
open question in §9, resolved questions in §10. Scope deliberately small (§3):
grow it only where an end-to-end run shows a gap. Related prior art: the
Elephant–Goldfish Model, EGM (github.com/google/elephant-goldfish-model),
fresh-context review of a context-heavy author's draft *(cf. EGM)*.

## Terms

| Term | Meaning |
|---|---|
| CAA | Comprehensive argumentation analysis: synopsis, annotations, map and reconstructions in `work/` |
| checks | `just all-validate`, `all-evaluate`, `all-stats` and the targeted `*-lint` / `*-validate` recipes |
| judgment questions | The questions `just all-evaluate` lists from `method/attributes.yaml` |
| reconstruction decision | A choice the CAA rests on: main thesis, partition, granularity, charity, what is left out |
| critic pass | One delegated, fresh-context reading of corpus and CAA (§5) |
| minor revision | A fix within the current reconstruction decisions |
| major revision | A change to a reconstruction decision |

## 1. Problem

Checks become the review. In the end-to-end run of 2026-11-13
(`corpus/vaccines.md`, `docs/contributing.md` → End-to-end run), every check
was green, the review-lead reported "no blocking issues" and M6/M7 were
ticked. A short reading found:

| Finding | Kind |
|---|---|
| 2 sections; "Debate" one section of 13.9k characters | Reconstruction decision (granularity) |
| 3 of 55 claims linked to annotations | Metric thin under green checks |
| The two central theses not marked contradictory | Main structure missed |
| Reconstructions mostly 3-line modus ponens with a bridging "if P then Q" premise | Ad hoc premises, shallow charity |
| The project-manager cites a refused check as green | Overclaiming |

The review-lead's role (`agents/roles/review-lead.md`) is check-driven:
validators first, qualitative review "optionally" delegated to the authors
of the artifacts, no report slot for semantic findings or for decisions.

Shipped since (commit 20cae91): `all-evaluate` reports its judgment
questions as open, and M6/M7 require the review-lead to answer each with
evidence. That makes the questions unavoidable; it does not make the answers
critical.

## 2. Aim

1. **Green is necessary, not sufficient.** The review starts where the checks
   end.
2. **One fresh-context critic pass** per review, delegated, so the review is
   not done by an author or by a reader anchored by the artifacts.
3. **A flaw checklist** of typical pathologies, checked every review.
4. **Findings trace to decisions.** The report names the reconstruction
   decisions the CAA rests on and separates minor from major revisions.
5. **Evidence for every finding**, so mandatory critique does not invite
   invented concerns.
6. **Generic:** nothing depends on the corpus, the spec profile or the state
   of `work/`.

## 3. Scope

| In | Deferred | Reason for deferring |
|---|---|---|
| Critic pass: independent expectation, then attack (§5) | Partial reproduction, simulated dialogue, naive reader | Expensive or speculative; no run showed the need |
| Flaw checklist (§6) | Reflection loop over several rounds | One pass first; add rounds if a second would have caught what the first missed |
| Decisions and root problems as report sections (§7) | Decision register as a separate procedure step | The report section carries the same content |
| Citing `method/` directly | Grounding via the research assistant for every finding (RFC 0008 *Method* requests) | The run showed no grounding problem |
| One skill for the critic pass | One skill and one rubric file per method | Agents demonstrably skip skills; fewer is more likely followed |
| Research assistant as critic (§8) | New reviewer role with separate read grants | Add only if anchoring shows up in a run |

The run used a fast, small model for every role, and agents skipped simpler
instructions (no skills loaded by annotator or review-lead). A long procedure
would likely be followed in form only.

## 4. Procedure

Mode `ci-snapshot` stays as it is. Mode `review`:

| Step | Who | Output |
|---|---|---|
| 1. Checks | review-lead | `just all-validate`, `all-evaluate`, `all-stats`; check summary |
| 2. Critic pass (§5) | research-assistant, delegated | Expected CAA; critique with evidence |
| 3. Judgment questions | review-lead | An answer per question with evidence (file, ID), using step 2 |
| 4. Flaw checklist (§6) | review-lead | One line per flaw: found (evidence) or not found (what was examined) |
| 5. Report (§7) | review-lead | Review report to the project-manager |

Step 2 runs before the review-lead reads the artifacts in depth, so the
critic's expectation and the lead's reading stay independent.

## 5. Critic pass

Delegated to the research-assistant with the skill `critique-caa`. A
delegated session starts with a fresh context.

| Phase | Reads | Output |
|---|---|---|
| a. Expectation | `work/spec.md`, `corpus/` (not `work/` otherwise) | Main issue, main theses, the arguments a full CAA must contain, a sensible partition |
| b. Comparison | `work/` | Where the CAA departs from the expectation: missed, merged, split, framed differently |
| c. Attack | `work/`, `corpus/` | As a hostile, competent reader: stretched interpretations, premises without textual basis, skew between sides |

Rules:

- Every point carries evidence: `corpus:line` against `work` file and ID.
- Points that do not hold on a second look are dropped, not softened.
- Phase a precedes b and c in the same session; the order is instruction,
  not a read grant (§10, question 1).

## 6. Flaw checklist

In `method/guidelines/review.md`; grows via governance.

| Flaw | Sign |
|---|---|
| Metric gaming | Checks green, content thin; artifacts shaped to counts or coverage |
| Omitted passages | Corpus passages with argumentative content and no span, node or argument |
| Coarse partition | Sections whose summary cannot name their content in one or two sentences (`annotation.md` §6.3) |
| Ad hoc premises | Premises that exist only to make an inference valid, without textual basis |
| Missing opposition | Theses or claims the text opposes, not related in the map |
| Accumulation | Arguments and claims added over sessions, none removed or merged |
| Near-duplicates | Arguments or theses that differ in wording only |
| Label drift | Labels and titles no longer match what the text says |
| Overclaiming | Plan or reports cite checks as green without their output |

## 7. Report

| Section | Content |
|---|---|
| Checks | Short summary; failing constraints with locations |
| Critic pass | Expected vs. actual CAA; critique points kept |
| Judgment questions | Answer per question, with evidence |
| Flaw checklist | Per flaw: found (evidence) or not found (what was examined) |
| Decisions | The reconstruction decisions the CAA rests on; per finding, the decision it traces to |
| Minor revisions | Target file · change · evidence · priority |
| Major revisions | Decision affected · what is wrong with it · alternative · what must be redone · priority |
| Tooling feedback | As today (`invariants.md` §3) |

Rules: every finding carries evidence; "no concerns" states what was
examined; a major revision is not withheld because it is costly.

Routing: the project-manager schedules minor revisions as tasks and decides
on major ones, re-planning when it accepts them (§10, question 2).

## 8. Changes

| Area | File | Change |
|---|---|---|
| Guideline | `method/guidelines/review.md` (new) | Critic pass (§5), flaw checklist (§6), report (§7) |
| Skill | `skills/critique-caa/SKILL.md` (new) | Phases a–c, evidence rule, output format |
| Role | `agents/roles/review-lead.md` | Principles: checks as precondition; review mode per §4; report per §7; drop "optionally call content agents in review mode" |
| Role | `agents/roles/research-assistant.md` | Critic pass as a request type; load `critique-caa` |
| Role | `agents/roles/project-manager.md` | Decides on major revisions; re-plans when it accepts one |
| Sandbox | `agents/manifest.yaml` | research-assistant: skill `critique-caa` (review-lead already delegates to it) |
| RFC 0008 | `docs/rfcs/0008-research-assistant.md` | Critic pass as a request type |
| Index | `method/index.md` | `review.md` |

## 9. Open questions

1. **Next growth.** Which deferred item (§3) comes first if the next run
   shows the critic pass is not enough?

## 10. Resolved questions

1. **Anchoring.** Resolved: no separate critic role; the research-assistant
   runs the critic pass and phase a relies on instruction alone.
2. **Major revisions.** Resolved: the project-manager decides on them and
   re-plans when it accepts one; the principal is not asked.
