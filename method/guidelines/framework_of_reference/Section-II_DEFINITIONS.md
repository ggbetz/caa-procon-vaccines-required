---
title: Framework of Reference for Argumentation Analysis 
summary: "This document defines a shared vocabulary and descriptive attributes for “comprehensive argumentative analysis” (CAA) projects."
version: 0.1.0a
licence: AGPL-3.0
---


# II. DEFINITIONS

This section defines the core components for which the framework later provides attribute‑specific indicators.

## Primary corpus

The **primary corpus** is the collection of argumentative texts to be analysed.
- It may contain a single text or a set of texts (e.g. a chapter, an article plus responses, a policy document plus commentaries).
- It is the reference system against which the accuracy of all CAA components is assessed.

## Argumentative synopsis

An **argumentative synopsis** is a free‑form, natural‑language text that summarizes the argumentation in the primary corpus.
- It carves out the **overall argumentative structure** of the material (main theses, lines of support and attack, key debates), without being bound to the exact wording of the corpus.
- It typically abstracts away from local rhetorical details and is not bound to the linear text order while preserving the main argumentative moves.

## Annotation

An **annotation** is a structured markup of a primary text that marks text spans and assigns argumentative functions to them.

In this framework, we assume at least the following types of annotated elements:
- **Sections**: contiguous text blocks that form larger argumentative units (e.g. “Objections to legalisation”), often with a title and summary.
- **Arguments**: text spans that present an argument, typically including references to other elements as metadata.
- **Claims**: text spans that express a proposition with an argumentative role, typically including references to other elements as metadata.

Example (schematic `xml`‑style annotation with line numbers):

```
001 <xa:section id='S-against-legalisation' title='Arguments Against Legalisation'>First, <xa:argument id='A-cheaper-drugs' supports='C-legalisation-wrong'>we know that legalisation would significantly cheapen the price of cocaine, cannabis, and heroin, making them more accessible and therefore increasing addiction.</xa:argument>
002 
003 Second, <xa:argument id='A-market-persists'>it is unclear that a major attraction of legalisation - the supposed reduction of the violent, underground market - would materialise.</xa:argument>
004 
005 That's why <xa:claim id='C-legalisation-wrong'>legalisation would be wrong.</xa:claim></xa:section>
```

## Argument map

An argument map is a graph‑based representation of (part of) the argumentation in the primary corpus.
- Nodes represent arguments and claims.
- Edges represent dialectical relations, in particular support and attack.
- Nodes may be grouped into clusters or subgraphs (e.g. objections, replies, subtopics).
- Each claim node has at least a label and a proposition.
- Each argument node has at least a label and a short gist summarizing its key point.

Example (schematic argdown map):

```argdown
[Legalisation]: Soft drugs should be legalised. // central claim
<- <Increasing Addiction>: Legalisation would facilitate access and hence increase addiction. // objection
<+ <Criminality Reduction>: Legalisation reduces the violent, underground market. // supporting argument
    <- <Lack of Evidence>: There is no conclusive evidence that legalisation reduces crime. // objection to supporting argument
```

## Logical reconstruction

A logical reconstruction is a premise–conclusion representation of an argument, typically in standard form.
- It lists premises and conclusions, optionally with intermediate conclusions (sub‑arguments).
- It may add inference step metadata, indicating which premises are used to infer which conclusion and which inference scheme is applied.
- It may include logical formalizations (e.g. propositional or predicate logic formulas) with keys that relate formal symbols to natural language.

Example (schematic argdown reconstruction):

```argdown
<Increasing Addiction>: Legalisation would facilitate access and hence increase addiction.
(1) Legalisation reduces the price of soft drugs.
(2) Whatever reduces the price of a product facilitates its accessibility.
--- { "from": [1,2] } ---
(3) Legalisation facilitates access to soft drugs.
(4) Whatever facilitates access to a drug increases addiction. { "formalization": "∀x: Fx→Gx", "keys": {"F": "facilitates access to a drug", "G": "increases addiction"} }
(5) A policy measure that increases soft drug addiction should not be implemented.
--- { "from": [3,4,5] } ---
(6) Soft drugs should not be legalised.
    -> [Legalisation]
```

## Comprehensive argumentative analysis (CAA)

A comprehensive argumentative analysis (CAA) is an analysis of a given primary corpus that bundles several components:
- an argumentative synopsis of the corpus,
- annotations of the primary texts,
- one or more argument maps,
- one or more logical reconstructions.

These components may be cross‑linked (e.g. map nodes linked to annotated spans; reconstructions linked to map nodes). The framework’s attributes (scope, scale, exactness, accuracy, alignment) are applied to each component and to their interrelations.
