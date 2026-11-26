---
title: Framework of Reference for Argumentation Analysis 
summary: "This document defines a shared vocabulary and descriptive attributes for “comprehensive argumentative analysis” (CAA) projects."
version: 0.1.0a
licence: AGPL-3.0
---



# III. STANDARD OF RATIONALITY

Argument analysis in this framework is understood as **rational reconstruction**: it presents what is argued in a primary corpus as if it were governed by standards of good reasoning. Such reconstructions always presuppose a **standard of rationality**, i.e. a background view of what counts as a “correct” or “acceptable” inference.

The present framework does **not** endorse any particular standard of rationality. Instead, it describes how comprehensive argumentative analyses (CAAs) depend on such standards and provides a vocabulary for making them explicit in separate project documents (e.g. reconstruction requirement specifications, evaluation guidelines). Concrete projects are expected to fix their own standard(s) of rationality and to state them clearly by referring to this section.

## Why Projects Must Fix a Standard of Rationality

Many central judgements in a CAA are only meaningful **relative to some standard of rationality**. Examples include:
- whether an inference in a logical reconstruction is “correct” or needs to be repaired,
- whether an omitted premise “should” be added,
- whether the support one argument provides for a claim is “sufficient”,
- whether a certain pattern counts as a fallacy or as an acceptable scheme of reasoning.

Without a fixed background standard, such judgements become ambiguous: different analysts may implicitly rely on different logics, different epistemic norms, or different conceptions of argument schemes. For this reason, any serious CAA should **make explicit which standard(s) of rationality it presupposes**, even if the standard itself is adopted from external theories (e.g. logic, epistemology, argumentation theory).

## Elements of a Rationality Standard for CAAs

For the purposes of this framework, a “standard of rationality” can be described in terms of a few key elements. A project‑specific standard may thus specify:

- **Reasoning types in focus**  
  Which forms of reasoning are treated as primary targets of reconstruction and evaluation (e.g. deductive, inductive/probabilistic, abductive, defeasible or scheme‑based inferences).
- **Criterion for a “correct inference”**  
  Under what condition an inference is counted as correct or acceptable within the project (e.g. deductive validity; inductive strength such that `Pr(C) < Pr(C | P)`; conformity with an argumentation scheme and its critical questions).
- **Target level of assessment**
  Whether the standard applies mainly to single inference steps, to whole argument chains, to the pattern of arguments and counter‑arguments in a debate, or to combinations of these levels.
- **Treatment of defeasibility and context**  
  Whether and how the standard accounts for defeasible reasoning, exceptions, and contextual information (e.g. via probabilistic notions, argumentation schemes with critical questions, or explicit default rules).

## Options for Specifying Rationality Standards

Reconstruction projects may draw their standards of rationality from different theoretical sources such as **logic**, **epistemology**, **argumentation theory / informal logic**, **computer science and AI**, **linguistics**, or **cognitive science**. The following options illustrate potential choices.
- **Reconstructive deductivism**  
  Arguments are treated as if they aimed at **deductive validity**. A reconstruction of an argument is “correct” if the underlying inference is deductively valid (relative to some underlying logic) and the premises can reasonably be attributed to the author. Implicit premises may be added and formulations may be sharpened in order to secure validity, subject to constraints on attribution and faithfulness to the corpus.
- **Inductive or probabilistic standards**  
  Arguments are evaluated in terms of **inductive strength**, confirmation, or reliability. A reconstruction is “correct” if the premises provide sufficient probabilistic or evidential support for the conclusion, for instance if `Pr(C) < Pr(C | P)` or if the premises significantly increase the probability or credibility of the conclusion. Deductive validity is not required; ampliative support may be acceptable or even central.
- **Argument‑scheme‑based standards**  
  Arguments are reconstructed and evaluated primarily via **argumentation schemes** (e.g. argument from expert opinion, causal reasoning) and their associated critical questions. A reconstruction is “correct” if it can be reasonably classified as an instance of an appropriate scheme and adequately addresses the relevant critical questions, even if it is not deductively valid or probabilistically precise.
- **Tool‑based standards**
  Correctness judgements are primarily tied to the behaviour of specific software tools (e.g. theorem provers, model checkers, probabilistic reasoners, or argumentation engines). A reconstruction is “correct” if, once formalised in the project’s target language, the configured tool verifies the relevant property (e.g. that the conclusion is a logical consequence of the premises, that the argument satisfies a chosen semantics, or that a probabilistic threshold is met). 

Projects may also choose entirely different standards.

## Documenting the Standard in Project Specifications

Project‑specific documents such as **Reconstruction Requirements Specifications (RRS)**, project briefs, or evaluation guidelines should state their chosen standard(s) of rationality explicitly and may use the vocabulary of this section to do so. A specification will typically include formulations of the following kind:
- **Type of standard and primary focus**  
  - “This project treats core arguments as aiming at deductively valid inferences in classical logic.”  
  - “This project evaluates evidential reasoning primarily in terms of inductive strength: the premises must significantly increase the probability of the conclusion.”  
  - “This project classifies and evaluates arguments with reference to a fixed set of argumentation schemes and associated critical questions as documented in textbooks A and B.”
- **Criterion for correctness of inference**  
  - “An inference is considered correct if, after suitable reconstruction, the conclusion is a deductive consequence of the premises and no premise is redundant.” 
  - “An inference is considered correct if the premises render the conclusion sufficiently probable, according to the project’s agreed probabilistic threshold.”  
  - “An inference is considered correct if it instantiates an accepted argumentation scheme and no unanswered critical question undermines it.”
- **Scope and combination of standards**  
  - “Deductive standards apply to arguments in chapters 2–4; inductive standards apply to arguments involving statistical evidence.”  
  - “Scheme‑based evaluation is primary; deductive and probabilistic considerations are used only as secondary checks.”

## Relation to Attributes and Evaluation

The attributes introduced in Section IV below (scope, scale, exactness, accuracy, alignment) are defined **descriptively** and, as such, do not themselves depend on any particular standard of rationality. However, some uses of these attributes in specifications and evaluations are naturally **relative to a project’s declared standard**:
- **Accuracy (fit)**  
  When logical reconstructions are said to be a charitable interpretation of the author's argument, this often presupposes a view about how the text is *supposed* to argue under the chosen standard (e.g. reconstructive deductivism vs inductive strength). Different standards may favour different reconstructions as more faithful to the author’s intended reasoning.
- **Exactness and correctness judgements**  
  Decisions about how finely to articulate inference steps, or whether to introduce implicit premises, often serve to make the reasoning conform to the selected standard of rationality (e.g. exposing a deductive structure, making an inductive pattern explicit). Specs that combine attribute requirements with rationality standards should keep this dependency in view.
- **Evaluation of CAAs**
  Evaluation reports that use the framework’s attribute vocabulary should indicate which standard of rationality they assume when assessing the correctness or quality of inferences. Two analyses might have similar scope, scale, and exactness but differ systematically because they adopt different standards of rationality.
