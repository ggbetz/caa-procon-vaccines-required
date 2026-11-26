# Profile: exegetic

**Orientation.** Fidelity-first: the CAA serves the interpretation of the primary texts. Reconstructions trace the argumentation *as developed in the corpus*; charity is constrained by textual evidence, and interpretive decisions are documented more densely than in the systematic profile.

Each `## <section-id>` below is a drop-in replacement for the body of the corresponding parameter section in `work/spec.md` (heading stays, marker gets deleted).

## goals

This project aims to create an exegetically insightful and hermeneutically faithful CAA of the primary corpus and shall include
1. argumentative text annotations,
2. a single, connected argument map, and
3. logical reconstructions of the individual arguments.

The overarching goal of this project is to closely understand and carefully trace the argumentation as developed in the primary corpus:
- Which theses do the authors actually advance, and with which arguments?
- How do the texts' argumentative moves relate to and engage with each other?

The CAA shall be suited to serve as basis for
- further in-depth interpretation of key texts from the corpus,
- critical assessments of existing hermeneutic analyses, and
- informing future scholarly and exegetic work about the authors of key primary texts.

## rationality-standard

*Type of standard and primary focus*
This project treats core arguments as aiming at deductively valid inferences in classical logic, employed as an interpretive instrument: reconstruction makes the texts' inferential commitments explicit rather than repairing them.

*Criterion for correctness of inference*
An inference is considered correct if, after suitable reconstruction, the conclusion is a deductive consequence of the premises, and no premise is redundant. Among reconstructions meeting this criterion, prefer the one best supported by textual evidence; do not strengthen an argument beyond what the text can support, and flag textually salient gaps (missing or implausible connecting premises) rather than silently closing them.

## documentation

Interpretive decisions shall be documented in RFCs more densely than in a systematic project, since path dependencies here are hermeneutic, covering, for example:
- Initial identification and subsequent revisions of the central claims (and issues)
- Every choice among competing plausible readings of a central argument, with the textual evidence for each reading
- Attributions of implicit premises or conclusions to an author, with the passages that license the attribution
- Decisions to depart from an author's own wording or argumentative order

Minor decisions and deliberation may be documented in commit messages or left undocumented altogether.

## scope

*Scope of Annotations*
- All primary texts shall be covered.

*Scope of Argument Map*
- All arguments and claims advanced in the primary texts shall be mapped, including auxiliary material where it is textually prominent.
- Only argumentative material that is plainly incidental in the texts may be omitted.

*Scope of Logical Reconstructions*
- Arguments that are central in the texts (by the authors' own emphasis) are logically reconstructed.
- Peripheral arguments do not have to be reconstructed in standard form.

## scale

*Scale of Annotations*
- Annotations shall track the texts' own argumentative units: where a text distinguishes steps, the annotation distinguishes them; where a text develops one line of reasoning across a passage, a single span is used.

*Scale of Argument Map*
- The map aims at a fine-scale representation that mirrors the texts' argumentative structure, including textually prominent subarguments.
- Aggregation is permitted only where the texts themselves treat material summarily.

*Scale of Logical Reconstruction*
- Fine-scale analysis is required for textually central arguments, with intermediate conclusions where the texts indicate inferential steps, and formalizations where they disambiguate readings.
- More coarse-scale analysis is permitted for peripheral reconstructed arguments.

## exactness

*Exactness of Annotations*
- High-resolution annotation with precise span delimitation is required; descriptions shall stay close to the texts' own wording.

*Exactness of Argument Map*
- Highly precise argument maps are required; gists and propositions shall be worded so that the underlying passages remain recognizable.

*Exactness of Logical Reconstructions*
- High precision analyses for textually central arguments are required; premises and conclusions shall be worded as closely to the text as logical streamlining permits.
- Less precise reconstructions of peripheral arguments are acceptable.

## accuracy

*Accuracy of Annotations*
- High accuracy and exact fit between annotation and source text are required.

*Accuracy of Argument Map*
- All arguments and claims in maps must be traceable to specific passages in primary texts.
- Wording of argument map nodes shall stay close to the primary texts; deviations require an interpretive reason.
- Mapped support and attack relations shall reflect the dialectic structure as indicated in the texts; departures (where indicated relations are untenable) are flagged and documented.

*Accuracy of Reconstructions*
- Every premise and conclusion of a reconstructed argument is either traceable to primary texts or explicitly marked as an attributed implicit assumption, with the attribution justified.
- Logical reconstructions prioritize exegetic over systematic accuracy: textual traceability and faithful attribution take precedence over inferential repair; weaknesses of the textual argument are exhibited, not fixed.
- Arguments are formalized where formalization disambiguates between readings, not to strengthen them.
