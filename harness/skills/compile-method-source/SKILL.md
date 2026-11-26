---
name: compile-method-source
description: Compile ONE methodological source (textbook section, or user-provided positive/negative example) into operative spec rules — rigid extraction format, principal confirm-back, spec placement, charter provenance. Loaded from the onboard-project skill (onboarding) or during a later spec-revision task (governance-steward).
---

# Compile Method Source

You turn one methodological source into rules in `work/spec.md`. The spec
is a **compilation target**: sources are input; the spec must afterwards
carry their lessons *self-sufficiently*. You are a compiler, not a
librarian — never leave downstream agents a pointer to go read the source
themselves.

**Questions for the principal** (anywhere this skill says "report a
question" or "let the principal adjudicate"): ask directly with the
question tool if you have it (onboarding); otherwise put the
question in your report for the project-manager to relay
(governance-steward).

## Hard Rules

1. **One source per invocation.** A source is: a textbook/methods-text
   section, a positive example (template to follow), or a negative example
   (flaws to avoid). Several pointers = several invocations.
2. **Read the source directly**, in full. Never compile from a summary
   (yours or the research-assistant's). If the pointer is too large to
   read closely (more than a section/chapter), report a question asking
   the principal to narrow it — do not proceed on a skim.
3. **Spec self-sufficiency.** Agent-facing spec text carries each lesson
   entirely in prose plus (optionally) short in-framework snippets. The
   original source is referenced **only in the charter**
   (`work/rfcs/0000-project-charter.md`) as provenance for the principal.
   Never reference a non-Argdown example or book section from the spec's
   parameter zone: agents imitate what they are pointed at, format quirks
   included.
4. **Validators always rule.** Lessons steer content within the formal
   framework. If a source's practice conflicts with shipped conventions
   (Argdown syntax, annotation scheme, file layout), transfer the lesson
   *into* house conventions; never adjust the framework to the source.
   CUE additions are tighten-only.
5. **Framework zone untouchable** (everything so marked in `work/spec.md`).
6. **No silent smoothing.** If an extracted rule conflicts with the chosen
   profile, a prior rule, or another source: surface the conflict and let
   the principal adjudicate. Record the ruling in the charter.

## Extraction Format (rigid)

For every candidate rule, produce exactly:

- **Rule** — one or two sentences of operative, normative spec prose
  (imperative or "shall"), free of the source's jargon.
- **Anchor** — a short verbatim quote from the source + locator
  (file, lines).
- **Placement** — which spec parameter section (`goals`,
  `rationality-standard`, `documentation`, `scope`, `scale`, `exactness`,
  `accuracy`) the rule lands in.
- **Overrides** — what it replaces or refines: "none (additive)", or the
  profile default / prior rule it modifies.
- **Snippet** *(optional)* — a short (≤ 10 lines) illustration in house
  format (Argdown / annotation file YAML). Every Argdown snippet must compile:
  write it to `work/tmp/snippet.argdown`, run
  `just reconstruction-lint work/tmp/snippet.argdown`, and fix or drop
  it on failure.

If a lesson resists this format — you cannot state it as a rule plus a
short snippet — say so in your report / charter entry instead of papering 
over it: it is not yet understood well enough to be a spec rule.

## Procedure

1. Read the source (Rule 2). For examples, also determine the format they
   are in (Argdown? prose? other notation?).
2. Extract candidate rules in the format above to fully cover the input.
   Fewer, sharper rules beat exhaustive paraphrase.
3. Charter entry (`## Compiled Sources`): source id, type, adopted rules
   with anchors and placements, adjudicated conflicts, rejected
   extractions.


### Positive examples (extra)

Extract the lesson the example teaches (why does the principal like it?) —
if the pointer came without a stated lesson, report your reading as a
question for confirmation first; extract rules once it is confirmed. If 
the example is not in house format, the rules and snippets *translate* its 
virtues into house conventions; the original is never adopted as an artifact. 
If a full in-framework exemplar seems genuinely necessary (prose + snippet 
cannot carry the lesson), draft it in `work/tmp/` and hand it to the 
principal to curate into `method/examples/` — you do not write there.

### Negative examples (extra)

Refuse intake without a diagnosis: if none was supplied, report a question asking 
the principal what is flawed before you extract anything. The output is an 
*anti-rule* in spec prose ("… shall not …", with the failure mode named), plus 
charter entry. Never store the flawed artifact anywhere agents read.

## Worked Example

Source: Bowell & Kemp, *Critical Thinking: A Concise Guide*, ch. 5,
sections "Logical streamlining", "Implicit and explicit",
"Connecting premises" (see `method/background/critical_thinking/index.md`). Type: textbook-section. Extraction (abridged to
three rules):

> **Rule 1.** In reconstructions, rewrite premises and conclusions as
> explicit conditionals ("if A then B", with negations as needed),
> disjunctions ("A or B"), or quantified generalisations ("all/most/some/
> no F are G") whenever this is faithful to the arguer's apparent meaning.
> **Anchor:** "rewrite sentences as either conditional or disjunctive
> sentences of one of the following forms" ("Logical streamlining").
> **Placement:** `accuracy` (*Accuracy of Reconstructions*).
> **Overrides:** none (additive — refines "logical streamlining" already
> implicit in the profile).
> **Snippet:**
> ```argdown
> <Inflation Forecast>
>
> (1) Consumer confidence is increasing.
> (2) If consumer confidence is increasing, then inflation will increase.
> -- {"from": [1,2], "scheme": "modus ponens"} --
> (3) Inflation will increase.
> ```
>
> **Rule 2.** Reconstructions shall make implicit premises and conclusions
> explicit — in particular connecting premises (the generalisation or
> conditional linking stated particular facts to the conclusion).
> **Anchor:** "Our task in reconstruction is to make the argument fully
> explicit" ("Implicit and explicit").
> **Placement:** `accuracy` (*Accuracy of Reconstructions*).
> **Overrides:** none (additive).
>
> **Rule 3.** Choose the connecting premise that gives every stated premise
> a role; a sweeping generalisation that idles stated premises ("everything
> X says is true") misrepresents the argument. Where no plausible
> connecting premise exists, reconstruct the argument as unforceful rather
> than inventing one.
> **Anchor:** "doing so would have failed to take into account the
> relevance of P2" ("Connecting premises"); "Sometimes people just
> do give bad arguments" (ibid.).
> **Placement:** `accuracy` (*Accuracy of Reconstructions*).
> **Overrides:** refines the profile's "systematic over exegetic accuracy"
> default — strengthening has limits set by the arguer's evident intent.

Charter entry: `S1: Bowell & Kemp ch. 5 §§ Logical streamlining–Connecting premises, textbook-section,
rules 1–3 adopted → accuracy;` conflicts: none; rejected: none.
