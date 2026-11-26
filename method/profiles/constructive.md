# Profile: constructive

**Orientation.** Advancement-first: the CAA uses ideas from the primary corpus as building blocks to develop systematically plausible and potentially decisive arguments. The analysis may go beyond the current state of the debate; textual fidelity is a quarry, not a constraint.

Each `## <section-id>` below is a drop-in replacement for the body of the corresponding parameter section in `work/spec.md` (heading stays, marker gets deleted).

## goals

This project aims to create a constructive CAA that develops systematically plausible and potentially decisive arguments by using ideas from the primary corpus as building blocks, and shall include
1. argumentative text annotations,
2. a single, connected argument map, and
3. logical reconstructions of the individual arguments.

The overarching goals of this project are:
- What are the strongest arguments that can be built on the key issues, drawing on the corpus?
- Where does the existing debate fall short, and how can it be advanced?

The CAA shall help us to clearly advance our epistemic enterprises and must therefore go beyond the current state of debate.

## rationality-standard

*Type of standard and primary focus*
This project treats core arguments as aiming at deductively valid inferences in classical logic, applied strictly: constructed key arguments must actually meet the standard, not merely aim at it.

*Criterion for correctness of inference*
An inference is considered correct if, after suitable reconstruction, the conclusion is a deductive consequence of the premises, and no premise is redundant. Strengthening arguments (streamlining premises, replacing weak connecting premises with defensible ones) is encouraged, provided each strengthening is recorded.

## documentation

Constructive decisions shall be documented in RFCs to keep the constructed case revisable, covering, for example:
- Initial identification and subsequent revisions of the central claims (and issues)
- Decisions to strengthen, generalize, or replace an argument found in the corpus, with the corpus material used as building blocks
- Decisions to drop corpus arguments as beyond repair
- Introduction of novel arguments not present in the corpus, and their systematic motivation

Minor decisions and deliberation may be documented in commit messages or left undocumented altogether.

## scope

*Scope of Annotations*
- Primary texts shall be covered insofar as they bear on the key issues; passages irrelevant to the constructive goal may be left unannotated, provided the selection is recorded in the synopsis.

*Scope of Argument Map*
- All arguments and claims relevant to the key issues shall be mapped, including constructed arguments not explicitly present in the corpus.
- Argumentative material related to auxiliary topics may be omitted.

*Scope of Logical Reconstructions*
- All constructed key arguments are logically reconstructed.
- Corpus arguments serving only as background or building-block material do not have to be reconstructed in standard form.

## scale

*Scale of Annotations*
- Annotated argumentative sections shall usually cover extended passages; coarse spans marking idea-bearing passages suffice.

*Scale of Argument Map*
- The map aims at a fine-scale representation of the constructed key arguments and their dialectical environment.
- The pre-existing debate may be mapped coarsely, at a high level of aggregation.

*Scale of Logical Reconstruction*
- Fine-scale analysis is required for all constructed key arguments, with intermediate conclusions and consistent formalizations throughout.
- More coarse-scale analysis without intermediate conclusions and formalizations is permitted for background arguments.

## exactness

*Exactness of Annotations*
- Moderate resolution is acceptable: spans shall reliably locate idea-bearing passages; carefully worded descriptions are required only where annotations feed constructed arguments.

*Exactness of Argument Map*
- Highly precise argument maps are required for the constructed case, with carefully worded gists and propositions, and a precise layout of attack and support relations.

*Exactness of Logical Reconstructions*
- Maximal precision is required for constructed key arguments: complete formalizations, carefully worded premises and conclusions, and explicit inference steps.
- Less precise reconstructions of background arguments are acceptable.

## accuracy

*Accuracy of Annotations*
- High accuracy and exact fit between annotation and source text are required.

*Accuracy of Argument Map*
- Constructed arguments and claims shall reference the corpus passages that inspired them where such passages exist; purely novel nodes are permitted and marked as such.
- Wording of argument map nodes may deviate substantially from primary texts to achieve systematic clarity.
- Mapped support and attack relations should reflect actual (rather than intended or textually indicated) support and attack relations between argument map nodes.

*Accuracy of Reconstructions*
- Logical reconstructions prioritize systematic accuracy throughout: inferential correctness and overall plausibility take precedence over textual traceability; verbatim fidelity is not required.
- Minimal corpus anchoring: for each constructed argument, the corpus ideas used as building blocks are identified (via annotation cross-references) where they exist.
- Logical reconstructions should introduce inference steps and provide formalizations in function of the argument's systematic complexity (avoiding logical over-engineering).
