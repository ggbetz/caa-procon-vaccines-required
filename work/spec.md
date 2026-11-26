---
title: Reconstruction Requirements Specification (RRS)
subtitle: "Project: <PROJECT_TITLE>"
owner: governance-steward
profile: systematic
formalize: selected  # selected | all — see "Normative Rationality Standard"
approve_breaking_changes: false  # true: breaking changes wait for principal approval (set by the principal only)
screening: {enabled: true}  # screens run in review via just all-screen (RFC 0012)
---

<!--
This boilerplate is a complete, valid specification (the "systematic"
profile) — the project runs with it as shipped. To tailor it, run the
optional onboarding agent before content work starts: it interviews the
principal (onboard-project skill) and compiles their choices into this
file and the project charter (work/rfcs/0000-project-charter.md; absent
charter = shipped defaults in effect). Once content work exists, spec
changes go through the governance-steward's RFC route instead.
-->

<!-- FRAMEWORK ZONE (onboarding-immutable): from here to the PROJECT
SPECIFICATION heading, this file defines the formal framework — artifact
kinds, file layout, validator wiring. Onboarding and spec revisions must not
weaken it; the validators always rule. -->

# DEFINITIONS


## Resources

*Primary Documents*
- Argumentative texts to be analysed
- Stored in `corpus`

*Background Documents*
- Context for primary documents
- Textbooks on argument analysis 
- Technical documentation
- Stored in `method/background`


## Artifacts

*Annotation Documents*
- Free-form argumentative synopsis of primary texts 
  - File path: `work/synopsis.md`
- Annotation files
  - Mirror the *primary document* files 1:1, with identical base filenames. 
  - Mark sections, arguments and claims of *primary documents* as spans to explicate argumentative structure of texts
  - File paths: `work/annotations/**/*.yml`; renderings (generated): `work/annotated/**/*.xml`
  - Scheme and ID convention: `method/schemas/annotation.cue` (style guide: `method/guidelines/annotation.md`)
  - Reference example: `method/examples/censorship/annotations/`

*Argdown Documents*
- Contain *informal argument maps* and *formal logical reconstructions*
- Follow Argdown syntax rules and conventions
- Single central entrypoint (frontmatter and `@include` lines only; maintained by reconstructor)
  - File path: `work/reconstructions/main.argdown`
- Argument map (claims, argument gists, dialectical structure; owned by mapper)
  - File path: `work/reconstructions/map.argdown`
- Logical reconstructions (owned by reconstructor; default organization: one file per reconstructed argument, see `[FILE-SKELETON]` in `method/guidelines/argdown-core.md` for alternatives)
  - File paths: `work/reconstructions/arguments/*.argdown`
- Reference example: `method/examples/censorship/reconstructions/`

*Informal Argument Map (Argdown Snippet)*
- Part of an *Argdown document*
- Defines claims (`[label]: proposition`) and arguments (`<label>: gist`)
- Describes support (`<+`) and attack (`<-`) relations between claims and arguments
- Represented as nested list in plain text 

*Formal Logical Argument Reconstruction (Argdown Snippet)*
- Part of an *Argdown document*
- Presents the internal inferential structure of an argument in standard form
- Identifies an argument's conclusion, premises, and intermediate conclusions
- Details how the conclusion is inferred from the premises
- May provide logical formalizations

*Comprehensive Argumentative Analysis*
- Collection of *Annotation* and *Argdown* documents
- Contains annotations, argument maps, and logical reconstructions mutually referencing each other
- Represents the state of analysis of the primary corpus

*RFCs*
- Used to plan, discuss, review, refine and document major interpretative decisions or revisions of existing analyses 
- Stored at `work/rfcs`

## Attributes

See [Framework of Reference](method/guidelines/framework_of_reference/)


<!-- PARAMETER ZONE: the sections below hold this project's methodological
choices — the shipped systematic-profile defaults, unless tailored by the
onboarding agent or revised via RFC. Subsections explicitly marked as
framework remain onboarding-immutable. -->

# PROJECT SPECIFICATION


## Goals and Rationale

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


## Normative Rationality Standard

*Type of standard and primary focus*
This project treats core arguments as aiming at deductively valid inferences in classical logic.

*Criterion for correctness of inference*
An inference is considered correct if, after suitable reconstruction, the conclusion is a deductive consequence of the premises, and no premise is redundant.

*Formalization coverage* (front matter `formalize`, typed in `method/schemas/spec.cue`)
`selected`: which arguments are formalized follows the scale and exactness requirements below; formalization checks apply to every argument that carries formulas and skip the others. (`all` would require every reconstructed argument to be fully formalized.)


## Documentation

Major, and only major, design decisions and refactoring steps shall be explicitly documented in RFCs to facilitate future revisions, covering, for example:
- Initial identification and subsequent revisions of what are the central claims (and issues)
- Choice of a specific interpretation of a central argument amongst plausible alternatives 
- Hermeneutic and reconstructive decisions that introduce path dependencies and affect subsequent argumentative analyses

Minor decisions and deliberation may be documented in commit messages or left undocumented altogether.


### Machine-checkable Constraints

<!-- FRAMEWORK (onboarding-immutable): validator wiring. Onboarding may add
project-specific CUE constraints (tighten-only), never relax shipped checks. -->

Some structural and alignment requirements from this RRS are (partly)
expressed as CUE constraints: `method/schemas/argdown.cue` + `work/constraints/argdown.specs.cue` (`just map-validate`) and `method/schemas/annotation.cue` + `work/constraints/annotation.specs.cue` (`just annotation-validate`). The project files also
serve as a place for temporary, project- or sprint-specific checks that
are useful to enforce automatically. When stable requirements change
and are amenable to automatic checking, contributors are encouraged to
update them accordingly.


## Scope Requirements

*Scope of Annotations*
- All primary texts shall be covered.

*Scope of Argument Map*
- All arguments and claims directly or indirectly related to key issues and topics shall be mapped.
- Argumentative material related to auxiliary topics may be omitted. 

*Scope of Logical Reconstructions*
- Main arguments in argument map are logically reconstructed.
- Auxiliary arguments in map that are judged to be of minor relevance do not have to be reconstructed in standard form.


## Scale Requirements

*Scale of Annotations*
- Annotated argumentative sections shall usually cover extended passages (e.g. several paragraphs).
- Multi-sentence passages that develop a line of reasoning may be annotated as a single argument span, rather than being split into separate claims or subarguments.

*Scale of Argument Map*
- The map aims at a fine-scale representation of the key claims and central arguments.
- More coarse-scale mapping and higher level of aggregation is permitted for other arguments.

*Scale of Logical Reconstruction*
- Fine-scale analysis is required for select key arguments, with intermediate conclusions where appropriate, and consistent formalizations.
- More coarse-scale analysis without intermediate conclusions and formalizations is permitted for other reconstructed arguments.


## Exactness Requirements (Precision)

*Exactness of Annotations*
- High-resolution annotation with precise span delimitation and carefully worded descriptions are required.

*Exactness of Argument Map*
- Highly precise argument maps are required, with carefully worded gists and propositions, and a precise layout of attack and support relations.

*Exactness of Logical Reconstructions*
- High precision analyses for select key arguments are required, with careful formalizations and precisely worded gists, premises, and conclusions.
- Less precise reconstructions of other arguments are acceptable.


## Accuracy Requirements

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


## Alignment Requirements

<!-- FRAMEWORK (onboarding-immutable): alignment discipline is part of the
formal framework and is mechanically checked; onboarding does not touch it. -->

Annotations, argument maps, and logical reconstructions shall be tightly aligned so that discrepancies can be used to cross-check and improve the analysis:
- Unique labels for claims and arguments consistently shall be used throughout CAA components.
- Explicit cross-references between CAA components are required at first occurrence, per `[LINK-XML-AT-FIRST-OCCURRENCE]` in `method/guidelines/argdown-core.md`: Argdown nodes carry `annotation_ids`, annotation spans carry matching `labels`, symmetrically.
- Argument gists in maps shall fit the corresponding reconstruction’s premise–conclusion structure.
- Support and attack relations in maps shall mirror annotated argumentative cross-span links.
- Support and attack relations in maps need to be grounded in the relations declared in the argument files, reflecting how conclusions and premises are logically related.

Mechanical checks (all run by `just all-validate`): cross-linking and label consistency are checked by
`just alignment-validate`; annotation-text fit by
`just annotation-validate`; structural constraints on
Argdown exports by `method/schemas/argdown.cue` + `work/constraints/argdown.specs.cue` (`just map-validate`) and on annotation files by `method/schemas/annotation.cue` + `work/constraints/annotation.specs.cue` (`just annotation-validate`). Grounding of
map edges (`argdown-reconstruction.md [RECON-GROUNDING-RELATIONS]`) is checked by
`just alignment-validate`; edges with unreconstructed arguments are not checked.
