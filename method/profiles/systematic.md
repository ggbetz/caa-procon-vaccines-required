# Profile: systematic

**Orientation.** Plausibility-first: the CAA serves rational belief formation and critical assessment. Reconstructions prioritize systematic strength (inferential correctness, plausibility) over textual fidelity. *This is the template default: the fresh `work/spec.md` already contains exactly these section bodies.*

Each `## <section-id>` below is a drop-in replacement for the body of the corresponding parameter section in `work/spec.md` (heading stays, marker gets deleted).

## goals

This project aims to create a systematically plausible and fruitful CAA of the primary corpus and shall include
1. argumentative text annotations,
2. a single, connected argument map, and
3. logical reconstructions of the individual arguments.

The overarching goals of this project are to understand:
- What are the most important key questions discussed in the primary corpus?
- What are the most plausible and interesting argumentative contributions to these issues?

The CAA shall be a suitable basis for further systematic investigations, facilitating
- rational belief formation, 
- critical assessment of widely held opinions, or 
- future deliberation.

## rationality-standard

*Type of standard and primary focus*
This project treats core arguments as aiming at deductively valid inferences in classical logic.

*Criterion for correctness of inference*
An inference is considered correct if, after suitable reconstruction, the conclusion is a deductive consequence of the premises, and no premise is redundant.

## documentation

Major, and only major, design decisions and refactoring steps shall be explicitly documented in RFCs to facilitate future revisions, covering, for example:
- Initial identification and subsequent revisions of what are the central claims (and issues)
- Choice of a specific interpretation of a central argument amongst plausible alternatives 
- Hermeneutic and reconstructive decisions that introduce path dependencies and affect subsequent argumentative analyses

Minor decisions and deliberation may be documented in commit messages or left undocumented altogether.

## scope

*Scope of Annotations*
- All primary texts shall be covered.

*Scope of Argument Map*
- All arguments and claims directly or indirectly related to key issues and topics shall be mapped.
- Argumentative material related to auxiliary topics may be omitted. 

*Scope of Logical Reconstructions*
- Main arguments in argument map are logically reconstructed.
- Auxiliary arguments in map that are judged to be of minor relevance do not have to be reconstructed in standard form.

## scale

*Scale of Annotations*
- Annotated argumentative sections shall usually cover extended passages (e.g. several paragraphs).
- Multi-sentence passages that develop a line of reasoning may be annotated as a single argument span, rather than being split into separate claims or subarguments.

*Scale of Argument Map*
- The map aims at a fine-scale representation of the key claims and central arguments.
- More coarse-scale mapping and higher level of aggregation is permitted for other arguments.

*Scale of Logical Reconstruction*
- Fine-scale analysis is required for select key arguments, with intermediate conclusions where appropriate, and consistent formalizations.
- More coarse-scale analysis without intermediate conclusions and formalizations is permitted for other reconstructed arguments.

## exactness

*Exactness of Annotations*
- High-resolution annotation with precise span delimitation and carefully worded descriptions are required.

*Exactness of Argument Map*
- Highly precise argument maps are required, with carefully worded gists and propositions, and a precise layout of attack and support relations.

*Exactness of Logical Reconstructions*
- High precision analyses for select key arguments are required, with careful formalizations and precisely worded gists, premises, and conclusions.
- Less precise reconstructions of other arguments are acceptable.

## accuracy

*Accuracy of Annotations*
- High accuracy and exact fit between annotation and source text are required.

*Accuracy of Argument Map*
- All arguments and claims in maps should be traceable to passages in primary texts.
- Wording of argument map nodes (propositions, gists) may deviate substantially from primary texts to achieve systematic clarity.
- Mapped support and attack relations may deviate from dialectic structure as indicated in text, and should reflect actual (rather than intended) support and attack relations between argument map nodes.

*Accuracy of Reconstructions*
- Minimal accuracy for each reconstructed argument: It is required that some premises or conclusions can be traced back to primary texts.
- Generally, logical reconstructions should prioritize systematic over exegetic accuracy: inferential correctness, overall plausibility, and attributability (coherence with text) of premises and conclusions is more important than textual traceability and verbatim fidelity.
- Logical reconstructions should introduce inference steps and provide formalizations in function of and as appropriate for the argument's systematic complexity and difficulty (avoiding logical over-engineering).
