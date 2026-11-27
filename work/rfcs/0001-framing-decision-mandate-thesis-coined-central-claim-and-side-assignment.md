---
title: "RFC 0001: Framing decision: mandate thesis, coined central claim, and side assignment"
status: accepted
owner: governance-steward
---

# Context

The corpus (corpus/vaccines.md) is a ProCon.org-style debate excerpt whose
driving question is "Should vaccines be required for children?" (synopsis
[Vaccine Mandates]). The M6 baseline review (review-lead) flagged one medium
issue: the framing of the whole analysis is a major interpretive decision that
is currently recorded only in work/plan.md decision lines and the map header
comment (work/reconstructions/map.argdown:1–31), while spec §Documentation
(work/spec.md:129–136) requires major design decisions — in particular
"initial identification of what are the central claims (and issues)" and
"hermeneutic and reconstructive decisions that introduce path dependencies" —
to be documented in RFCs. Three interlocking choices are affected:

1. **Thesis framing**: the debate is treated as about *requiring* vaccination
   (mandates), although most pro arguments in the corpus argue for vaccination
   broadly. The central claim [Mandates Justified] is therefore coined, not
   corpus-verbatim: it has no corpus span (Background only describes mandates;
   plan.md decision line, map header).
2. **Side assignment**: the excerpt omits the original Pro/Con labels
   (corpus/vaccines.md:44); the Pro/anti assignment of the 14 arguments is
   inferred from content and the Background's summary statements (:7–8)
   (synopsis "Open interpretive questions").
3. **Bridging premises**: because pro arguments support vaccination broadly,
   their support of the mandate thesis rests on implicit bridging premises,
   flagged in reconstructions (e.g. herd-immunity.argdown premises (5), (6),
   (9); medical-consensus-safety.argdown premise (5)) and in map gists.

# Proposal

Record the framing decision as accepted (clarifying, not breaking:
`method/guidelines/invariants.md` §4 — it fixes the interpretation of the
central issue without changing goals, targets, or the rationality standard of
the spec). Concretely:

- **Central thesis**: [Mandates Justified] ("Vaccines should be required for
  children, in particular for entry into public school") is the coined,
  truth-apt verdict claim the map converges on; the synopsis's [Vaccine
  Mandates] is the question, [Pro Required]/[Anti Required] the positions —
  neither is truth-apt, so they are not map claim nodes.
- **Side assignment**: pro/anti assignment is inferred from argument content
  and the Background summaries (:7–8), since the excerpt omits the labels
  (:44); the assignment is treated as firm in substance.
- **Bridging policy**: where a corpus argument supports vaccination broadly,
  the reconstruction adds explicit, flagged implicit bridging premises that
  connect it to the mandate thesis (spec Accuracy of Reconstructions:
  systematic over exegetic accuracy, implicit premises marked as such).

# Method basis

- **Follows** `method/guidelines/argdown-core.md:302`: a main thesis that is
  itself a verdict is permitted as an exceptional meta node ("a verdict the
  CAA cannot do without, such as a main thesis that is itself a verdict") —
  the closest guidance for coining a truth-apt thesis claim when the corpus
  question is not truth-apt; no explicit rule prescribes reframing "Should X?"
  as a declarative claim. `method/examples/censorship/README.md:26`: the
  central thesis is synopsis-owned and coinable.
- **Follows** `method/guidelines/argdown-mapping.md:198–208`: a reason that
  only counts for a broader thesis is connected to the narrow thesis T by an
  added connecting premise (or a bridge argument); "Never strengthen a reason
  beyond the text so that it entails T" — the flagged bridging-premise policy.
- **Follows** `method/guidelines/framework_of_reference/Section-IV_D_ACCURACY.md:68,77`:
  unexpressed premises must be marked as such and be reasonably attributable
  to the author in light of the corpus; never silently add powerful bridging
  assumptions.
- **Silent**: research-assistant asked "is there guidance on attributing Pro/Con
  side assignment when the excerpt omits the original labels?"; no guidance
  found (annotation.md:31,84 presuppose the labels exist). The inference from
  content is therefore a project-level decision recorded here.

# Implications

- **work/spec.md**: no change required (§Documentation already mandates RFC
  documentation of such decisions; this RFC fulfils it). No CUE constraint
  changes — the decision is not machine-checkable.
- **work/plan.md**: the open task "Open RFC documenting the framing decision"
  (M7) can be marked complete; no other artifact changes.
- **work/reconstructions/map.argdown**: header note already records the
  framing choice and the coined central claim; no edit needed. Any future
  revision of the framing should update this RFC rather than the header alone.
- **work/reconstructions/arguments/*.argdown**: bridging premises remain
  flagged implicit premises; reconstructions need no change.
- **work/synopsis.md**: the "Open interpretive questions" entries on side
  assignment, scope of the question, and [Herd Immunity] as a mandate argument
  are now resolved by this RFC (annotator may move them from open questions to
  the decision record; that edit belongs to the annotator).
- **Path dependency**: all downstream alignment checks (map edges into
  [Mandates Justified], gists, reconstruction conclusions) inherit this
  framing; a reversal would be a breaking change requiring a new RFC.

# Decision

**Accepted** (status: accepted). The spec front matter sets
`approve_breaking_changes: false`, and this change is clarifying rather than
breaking (`method/guidelines/invariants.md` §4): it documents the framing of
the central claim without altering goals, targets, or the rationality
standard, so no principal approval is required. Consequences as listed under
Implications; the project-manager should mark the corresponding plan task
complete and let the annotator move the resolved synopsis open questions into
the decision record.
