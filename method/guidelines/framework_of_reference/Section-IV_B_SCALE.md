---
title: Framework of Reference for Argumentation Analysis 
summary: "This document defines a shared vocabulary and descriptive attributes for “comprehensive argumentative analysis” (CAA) projects."
version: 0.1.0a
licence: AGPL-3.0
---

# IV. ATTRIBUTES


## B. SCALE (ABSTRACTION)

Scale (abstraction) describes how coarsely or finely a CAA individuates argumentative units. It answers the question: **what counts as one unit in this analysis, and how much argumentative material does each unit cover?**

Scale applies systematically across CAA components and layers:
- in the textual layer (argumentative synopsis, annotated sections, claim and argument spans),
- in argument maps (claim and argument nodes),
- in logical reconstructions and formalizations (premises, conclusions, and symbolic placeholders in logical formulas).

At a **coarse scale**, longer stretches of reasoning are aggregated into fewer, more general units: one section may cover an entire family of objections, one argument node may summarize a complex chain of support, one premise may condense several inferential steps, and a single propositional or predicate symbol may stand in for a more complex internal structure. At a **fine scale**, the same material is decomposed into many smaller units: sections are subdivided, sub‑arguments are separated, intermediate conclusions become distinct arguments or claims, and multi‑step conditionals are represented by several premises.

In qualitative descriptions we talk about coarse, medium, or fine scale. The attribute sections below do not prescribe what scale a project should use; they describe what coarse‑scale and fine‑scale artifacts *look like* for different components.

> Illustration (cartography):  
> A city map at a coarse scale shows districts and main roads but no individual buildings or side streets. Moving to a finer scale reveals more, smaller units: individual streets, plazas, and buildings. Analogously, increasing the scale of a CAA means individuating more, smaller argumentative units; decreasing the scale means aggregating local moves into fewer, more abstract units.

### B.1 Scale – Annotations 

**Key idea**  
Scale for annotations characterizes the size and level of aggregation of annotated text spans: what counts as one section, one argument span, or one claim span, and how much argumentative material each of these covers. At a coarser scale, longer stretches of text are grouped into fewer, more general units, whereas at a finer scale the same material is divided into more, smaller spans that separate local steps and subarguments. 

**Coarse-scale indicators**  
- The text is divided into relatively few, large argumentative sections that each cover extended passages (e.g. several paragraphs) and bundle families of reasons or objections under one functional label.  
- Multi-sentence passages that develop a line of reasoning are typically annotated as a single argument span, rather than being split into separate premises and subarguments.  
- Closely related claims that differ only slightly in wording, strength, or modality are often covered by one broader claim span instead of distinct claim annotations.  
- Segment boundaries for arguments and claims usually coincide with whole paragraphs or long sentences, rather than with shorter clauses or sub-sentential phrases.  

**Fine-scale indicators**  
- Sections are subdivided whenever the topic or argumentative role shifts, yielding more, smaller sections that each cover a narrower argumentative function.  
- Multi-sentence arguments are segmented into several annotated spans (e.g. distinct argument and claim spans) that separate premises, intermediate conclusions, and replies.  
- Slightly different formulations of a standpoint (e.g. strengthened, weakened, or qualified versions of a claim) are annotated as distinct claim spans.  
- Many annotations target individual sentences or parts of sentences (e.g. clauses expressing single premises) rather than whole paragraphs, so that local inferential steps are captured as separate units.  

### B.2. Scale – Argument Maps 

**Key idea**  
Scale for argument maps characterizes how many distinct claims and arguments are individuated as nodes and how abstract these nodes are. Coarser-scale maps condense several specific claims or inferential steps into fewer, more general nodes, whereas finer-scale maps introduce separate nodes for more of the distinctions, alternatives, and intermediate steps present in the material. 

**Coarse-scale indicators**  
- Complex lines of reasoning are often represented as single argument nodes rather than chains of linked argument nodes with explicit support relations.  
- Sets of similar claims or arguments are grouped together into one more general claim or argument node, with the more specific instances treated as versions or specifications of that node.  
- The space of possible answers to the main question is divided into relatively few mutually exclusive positions, resulting in a small number of central claim nodes.  
- For a given portion of the corpus, the map contains relatively few claim and argument nodes, each covering a broad stretch of reasoning or a cluster of closely related considerations.  
- Many nodes are formulated at a relatively high level of abstraction, summarising what several more specific claims or arguments have in common.  

**Fine-scale indicators**  
- Complex lines of reasoning are represented as chains of several argument nodes connected by support relations, rather than being summarised in single argument nodes.  
- Similar but distinct claims or arguments are typically represented as separate nodes, especially when they differ in strength, modality, or important qualifications.  
- The logical space regarding the main question is partitioned into a larger number of central claim nodes, distinguishing more nuanced alternatives and intermediate stances.  
- For a given portion of the corpus, the map contains relatively many claim and argument nodes, each covering a narrower, more specific content.  
- Alternative interpretations, clarifications, or refinements of a statement tend to be modelled as distinct nodes with explicit relations between them, rather than being collapsed into a single unified claim.  

### B.3. Scale – Logical Reconstructions 

**Key idea**  
Scale for logical reconstructions characterizes how many premises, conclusions, and formal units are distinguished and how general they are. Coarser-scale reconstructions use fewer, more encompassing premises and often represent complex conditions or concepts by single, highly general propositional letters or predicates, so that fewer formal units are distinguished in the reconstruction. Finer-scale reconstructions split the same reasoning into more, smaller inferential steps and analyse complex conditions into multiple predicates or argument places, thereby distinguishing more formal units. 

**Coarse-scale indicators**  
- Individual arguments are typically reconstructed with relatively few, more general premises that each bundle together several conditions or reasons from the text.  
- Multi-step reasoning is often represented without separate intermediate conclusions; several inferential moves are collapsed into single premise–conclusion steps instead of being broken down into sub-arguments.  
- Premises and conclusions that are linguistically complex are frequently formalized by **atomic formulas** such as `P` or `Fa`, so that one propositional letter or predicate stands for an entire complex statement or condition, and the formal key contains only a small set of placeholders.  
- Complex conditions and concepts that could be analysed into multiple roles or properties are represented by single, highly general predicates or propositional letters, so that only a few formal symbols are distinguished for the argument's formalization as a whole.  

**Fine-scale indicators**  
- Individual arguments are reconstructed with a larger number of more specific premises that separate different aspects or conditions of the reasoning instead of bundling them into a few very general lines.  
- Multi-step reasoning is represented with explicit intermediate conclusions and sub-arguments, so that each major inferential step appears as its own premise–conclusion link.  
- Premises and conclusions are often formalized by **logically complex formulas** such as `P → (Q ∨ R)` or `∀x(Fx → Rxa)`, which decompose the content into several linked sub-formulas and distinct logical terms.  
- Complex conditions and concepts are analysed into multiple predicates or argument places, so that more fine-grained formal units (different roles, properties, relations) are distinguished and tracked by separate placeholders in the legend and substitution mapping.

### B.4 Usage snippets

**Example 1**
- Specs
  - “Annotations shall be at medium scale: sections and argument spans usually cover paragraph-sized passages that develop one line of reasoning”
  - “Argument maps shall be at medium scale: each substantial reason or objection gets its own argument node, while very similar claims may be grouped under one node”
  - “Fine scale logical reconstructions are required for main arguments (featuring intermediate conclusions and formalizations), other arguments shall be reconstructed at medium scale and be kept short”
- Tasks
  - “When annotating, try to create one argument span for each paragraph that develops a single line of reasoning; only split into sentence-level spans if distinct premises or standpoints must be separated”
  - “When mapping, introduce a separate argument node for each main reason or objection, but merge minor variants of the same consideration into one higher level node”
  - “When reconstructing, distinguish main arguments from minor ones: divide main arguments into sub-inferences whenever possible and formalize all component propositions; for minor arguments, use short premise–conclusion form without intermediate conclusions or formalization”

**Example 2**
- Specs
  - “Annotations shall be at coarse scale and use relatively few, large sections and argument spans that each bundle several closely related reasons or objections”
  - “Argument maps shall be at coarse scale and represent long stretches of reasoning by single argument nodes and use a small set of central claim nodes”
  - “Logical reconstructions are required only in coarse form: each main argument shall be represented by a few bundled premises and a single conclusion, without detailed sub-argument structure”
- Tasks
  - “When annotating, mark long passages that share the same argumentative role as one argument span instead of splitting them into multiple smaller spans”
  - “When mapping, summarise each extended line of reasoning in a single argument node, try to merge previously analysed argument nodes if possible”
  - “When reconstructing, bundle closely related reasons into single premises and avoid introducing intermediate conclusions unless they are explicitly needed later in the analysis”
