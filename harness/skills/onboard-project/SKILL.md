---
name: onboard-project
description: Tailor the boilerplate work/spec.md to the principal's needs — onboarding role only. Interview the principal directly, compile their choices directly into work/spec.md and the project charter, get approval. Optional; the shipped spec is a complete systematic-profile spec and the project runs without onboarding. Only admissible on a virgin workspace (no annotations or reconstructed arguments yet).
---

# Onboard Project (Onboarding Role)

You own onboarding end to end: you interview the principal, compile their
choices into `work/spec.md` and the project charter, and get their
approval. No other role takes part (the research-assistant may survey the
corpus for you).

Onboarding is **optional**. The shipped spec is a complete, valid
specification (the systematic profile); running the project without
onboarding just means accepting those defaults. Your job is tailoring, not
unlocking.

- **The principal decides everything substantive.** Never fill an answer
  yourself; never role-play their side. Without a human in the session,
  halt and report.
- **The charter is the audit trail.** Record the principal's answers
  **verbatim** in `work/rfcs/0000-project-charter.md` — there is no other
  record of the interview.

## 0. Guard: virgin workspace only

Onboarding regenerates spec sections wholesale, which is safe only while
nothing depends on the spec. Check:

- `work/annotations/` is empty (or absent), and
- `work/reconstructions/arguments/` is empty (or absent)

(list them with `just file-glob work/annotations/ "*"` and `just file-glob work/reconstructions/arguments/ "*"`).

If either contains files, **refuse**: report that content work exists and
spec changes now go through the governance-steward's RFC route.

A pre-existing `work/rfcs/0000-project-charter.md` on a virgin workspace
means onboarding ran before. You may proceed — tell the principal you are
re-running, then regenerate spec and charter from this interview from
scratch; never merge into old answers.

## 1. Orientation

Skim the corpus so your recommendations are grounded. Task the
`research-assistant` (**corpus survey**): filenames, sizes, topics and issues, a few opening
lines of `corpus/`.

## 2. Interview

**Round 1** (one widget):

- profile? — one choice per profile in
  `method/profiles/*.md`
  (systematic = the shipped defaults);
- sources? — any sources to compile: textbook sections, positive or
  negative examples (paths + locators)?
- approval? — must breaking spec changes later wait for the principal's
  approval (default: no)? Sets `approve_breaking_changes` in the spec
  front matter (`true` = they wait; `false` = the run continues without
  approval);
- screens? — run screens on a decision server (they run only if
  `models.yaml` names a `screening` model; default: yes)? Sets
  `screening.enabled` in the spec front matter.

Check that provided source paths exist; if not, report and ask the
principal to fix them before proceeding.

**Round 2 — section walk** (one widget, seven answers): per parameter
section, show what the chosen profile commits to (from the profile file)
plus a corpus-grounded recommendation where you have one. Ask per section:
keep, or deviate (free text)? Note answers verbatim — they go into the
charter word for word.

The seven parameter sections and their spec headings:

| id | `work/spec.md` heading |
|---|---|
| goals | `## Goals and Rationale` |
| rationality-standard | `## Normative Rationality Standard` |
| documentation | `## Documentation` |
| scope | `## Scope Requirements` |
| scale | `## Scale Requirements` |
| exactness | `## Exactness Requirements (Precision)` |
| accuracy | `## Accuracy Requirements` |

## 3. Compile

Rules that always hold:

- **Framework zone is immutable.** Never edit anything above the
  `PARAMETER ZONE` comment in `work/spec.md`, nor subsections marked
  `FRAMEWORK (onboarding-immutable)` (e.g. `### Machine-checkable
  Constraints`, `## Alignment Requirements`). The validators always rule:
  the principal's choices steer content *within* the formal framework,
  never against it. CUE changes may only tighten (`work/constraints/argdown.specs.cue`,
  project-specific section), never relax shipped checks.
- **Regenerate, don't patch.** Each parameter section's body is a pure
  function of profile baseline + the principal's answer; rewrite the whole
  section body (heading and framework subsections stay). This keeps
  recompiling after a revision safe.

Procedure:

1. **Sections**: baseline = the chosen profile's `## <section-id>` bodies
   from `method/profiles/<profile>.md` (for
   `systematic` these already match the shipped spec).
   - `keep` → the baseline stands.
   - deviation → redraft the section body to honor it in house style. If
     the redraft materially reworks the principal's intent, show it and
     ask for confirmation (question tool) before landing it; a plain,
     faithful rewording you may land directly.
2. **Sources** (skip if none): load the `compile-method-source` skill; one
   invocation per source. Ask the principal directly (question tool) to
   adjudicate extracted rules, conflicts, and missing diagnoses.
3. Any Argdown snippet added to the spec must compile
   (write it to `work/tmp/snippet.argdown`, run
   `just reconstruction-lint work/tmp/snippet.argdown`; fix or drop).
4. **Front matter**: set `profile`, `approve_breaking_changes` and
   `screening.enabled` in `work/spec.md`; check with `just spec-validate`.
5. **Charter**: instantiate `work/rfcs/0000-project-charter.md` from
   `method/templates/charter-template.md`: profile, corpus
   note, the approval setting, one Section Decision row per section
   (answer verbatim), one Compiled Sources entry per source.

## 4. Approval

Show the principal the compiled result — the settled `work/spec.md` and
the charter's decisions. Ask for approval (one widget).

- **Approved** → go to §5.
- **Changes wanted** → re-ask the affected sections, recompile them
  (regeneration is idempotent), update the charter, return here.

## 5. Close-out

Verify:

1. `work/rfcs/0000-project-charter.md` has a Section Decision row for all
   seven sections and a Compiled Sources entry for every source.
2. `just spec-validate` passes on the compiled `work/spec.md`.

Then tell the principal onboarding is complete: the project-manager will
pick up the spec as it finds it, and mirrors the charter's "Follow-ups for
the Plan" into `work/plan.md` at the start of its next session.
