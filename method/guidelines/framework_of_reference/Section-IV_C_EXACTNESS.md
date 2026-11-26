---
title: Framework of Reference for Argumentation Analysis 
summary: "This document defines a shared vocabulary and descriptive attributes for “comprehensive argumentative analysis” (CAA) projects."
version: 0.1.0a
licence: AGPL-3.0
---

# IV. ATTRIBUTES


## C. EXACTNESS (PRECISION)

Exactness (precision) describes how sharply and exactly the units of a CAA are carved out, formulated, and represented, **given a chosen scale**. It assumes that the set of units and their level of abstraction are fixed (e.g. which sections, which argument nodes, which premises), and then asks how precisely each of these units is delimited and described. So, increasing exactness keeps the number and identity of units fixed and focuses on how clearly each unit is formulated and represented.

For textual and graph‑based units (sections, argument and claim spans, argument and claim nodes), exactness concerns the clarity and specificity of labels, gists, and boundaries: whether one node clearly corresponds to one argument, whether claim formulations are unambiguous, and whether annotated spans have precise start and end points. For premises, conclusions, and formalizations, exactness concerns logical streamlining and notational exactness: whether each premise is a single, well‑formed proposition rather than a blend of several, whether ambiguity has been appropriately resolved, and whether formal syntax and placeholder notation are used consistently.

Exactness is typically assessed comparatively: one CAA may exhibit higher exactness than another CAA at the same scale. Together with scope and scale, exactness contributes to the overall informational content of a CAA.

> Illustration (cartography):  
> Two city maps can share the same scale and still differ greatly in exactness. Both may show the same districts, river, and main roads, but one draws exact district boundaries, traces the riverbed precisely, and shows detailed road geometry, while the other only sketches rough shapes. The first has higher exactness: it is more informative in supporting finer-grained inferences from the same set of units.

### C.1. Exactness – Annotations 

**Key idea**  
Exactness for annotations characterizes how sharply annotated units are delimited and described at the chosen scale. Higher exactness means clearer sectioning, more informative titles and summaries, precise span boundaries, and specific labels and metadata that make argumentative roles and relations within the existing annotation scheme explicit. 

**High-exactness indicators**  
- Section titles and summaries follow a consistent, constrained style (e.g. indicating argumentative role and topic) and are phrased as short, explicit propositions or clearly structured lists rather than vague catch‑all descriptions.  
- Span boundaries are encoded with explicit, unambiguous anchors (e.g. line/character offsets or stable IDs), consistently use the same inclusion convention, and avoid unintended overlaps where the annotation schema does not allow them.
- Argument and claim spans are assigned labels in accordance with annotation conventions; each span has a clearly identifiable primary argumentative role, and free‑text fields (if present) are short and focused instead of discursive.  
- Relations between annotated elements (e.g. “supports”, “attacks”) and links to other components are represented by explicit, typed fields with stable identifiers, so that the intended structure can be recovered without interpreting free‑text comments.  

**Low-exactness indicators**  
- Section titles and summaries are heterogeneous in style, often long or multi‑topic, and frequently mix synopsis, commentary, and meta‑information in the same field without a clear internal structure.  
- Span boundaries are only loosely specified (e.g. approximate line ranges or ambiguous anchors) or use inconsistent inclusion conventions, and overlapping or nested spans occur in ways that the annotation schema does not clearly support.  
- Argument and claim spans often share generic or ad‑hoc labels (e.g. “argument”, “comment”), combine several argumentative roles in one tag, or rely on lengthy free‑text descriptions instead of a controlled vocabulary.  
- Relations between annotation elements and external resources are encoded inconsistently or only implicitly (e.g. in prose notes or over‑loaded fields), so that it is difficult to reconstruct the intended argumentative structure from the annotation data alone.  
 
### C.2. Exactness – Argument Maps 

**Key idea**  
Exactness for argument maps characterizes how precisely nodes and edges express their intended claims, arguments, and inferential roles at the chosen scale. Higher exactness means well-formed, unambiguous formulations of claims and gists, clarified terminology and distinctions, and explicitly represented support and attack patterns within the existing node structure. 

**High-exactness indicators**  
- Claim nodes are formulated as single, truth‑apt propositions in clear, specific, and unambiguous sentences, rather than as loose topics or slogans.  
- Argument nodes have gists that explicitly distinguish conclusion and key premises and mark their different inferential roles (e.g. “Because P1, P2, therefore C”), while remaining short and focused.  
- Terminology used in node labels and gists is clarified and applied consistently across the map; ambiguous expressions are disambiguated, and relevant distinctions in the intended meaning are reflected in the wording.  
- Support, attack, and other dialectical relations between existing nodes are represented by explicit, typed edges, so that for each reason node it is clear which claim(s) or argument(s) it targets and in what role.  
- Where the analysis is supposed to present alternative interpretations of one and the same argument (claim), rather than alternative arguments (claims), the argument map makes this explicit (by means of metadata, labels, or gists). 

**Low-exactness indicators**  
- Many claim nodes are labelled by fragments, topic phrases, or ambiguous shorthand (e.g. “addiction”, “bad policy”) rather than by truth‑apt sentences, so that it is unclear what proposition is actually asserted.  
- Argument gists tend to blur premises and conclusions or omit key premises, making the intended inferential structure hard to recover from the argument node alone.  
- Ambiguous or overloaded terms are used in different senses across the map without clarification, or central distinctions in meaning that matter for the debate remain implicit in the wording of nodes.  
- Support and attack relations are only partially or inconsistently represented by edges; e.g., many reasons have no indicated targets, reasons are connected to any similar node whatsoever, edges use a single generic relation type where the scheme allows more precise typing.    
- Reasons that play different dialectical roles (e.g. direct support for the main claim vs support for a sub‑argument) are placed in the graph as if they operated at the same undifferentiated level. 

### C.3. Exactness – Logical Reconstructions 

**Key idea**  
Exactness for logical reconstructions characterizes how precisely the chosen premises, conclusions, and inference steps are formulated and regimented. Higher exactness means linguistically clear premises and conclusions, explicit step structures and inference schemes, and formalizations that make the internal logical structure and key distinctions within each unit transparent without changing the underlying unit system. 

**High-exactness indicators**  
- Premises and conclusions are paraphrased into single, well-formed propositions in plain, unambiguous language that make their logical contribution within the reconstruction explicit.  
- For each inference step, it is documented which premises are used to derive which conclusion, and (where relevant for the project) which inference rule or argumentation scheme is applied.  
- Logical formalizations of premises and conclusions make internal structure explicit (e.g. conditionals, quantifiers, modal operators) in a systematic way that matches the intended logical form of each unit.
- A legend or key specifies the intended interpretation and type of placeholders used in formalizations (e.g. statement letters, predicate symbols, individual constants), and these placeholders are used consistently across the reconstruction.
- Propositions that recur across several arguments are given stable labels or identifiers, so that their re-use in different inference steps and argument chains is transparent.  

**Low-exactness indicators**  
- Premises and conclusions are left at the surface linguistic level, often as long or syntactically complex sentences that mix several propositions, so that their precise logical content within the reconstruction remains unclear.  
- Inference steps are not (or only partially) documented: it is often unclear which premises are supposed to yield which conclusion, and which rule or scheme (if any) is being applied.  
- Formalizations are lacking or, where present, expose internal structure only in an ad hoc or inconsistent way; some units are formalized while others are left informal, and there is no clear rationale for the level of detail.  
- Placeholders in formalizations are used inconsistently or without type discipline (e.g. the same letter used both as a statement variable and as a predicate, or mixing names/concepts/statements without indication), and there is no legend that systematically explains their intended interpretation.  
- Propositions that reappear in several arguments are repeatedly rephrased or re-formalized without stable labels or links, making it difficult to see that the same content is being used across different parts of the reconstruction.  

### C.4 Usage snippets

**Example 1**
- Specs
  - “Annotations shall have high exactness for the entire corpus with tight span boundaries carefully worded summaries”
  - “Argument maps shall have high exactness with clearly distinct claims and gists separating premises from conclusions”
  - “Logical reconstructions of main arguments about policy P shall have high exactness with carefully streamlined premises and conclusions, all of which need to be consistently formalized; other arguments may be reconstructed with lower precision”
- Tasks
  - “When annotating passages about P, trim spans to the argumentative sentences and rewrite section titles as short theses”
  - “When mapping the P‑debate, rewrite vague claim labels as full sentences and use ‘because… therefore…’ gists with the prescribed support/attack types”
  - “When reconstructing main arguments on P, split complex sentences into several numbered premises, iteratively streamline and formalize propositions, and record inferential structure”

**Example 2**
- Specs
  - “Annotations may remain at low exactness outside core debates, so that the analysis stays manageable: span boundaries may follow paragraph breaks and section summaries may be brief topic phrases, unless higher exactness is specified elsewhere”
  - “Argument maps may remain at low exactness for peripheral material: claim nodes may use short topic labels and gists may blur premises and conclusions outside designated core nodes”
  - “Logical reconstructions are required only at low exactness to keep the project feasible: premises and conclusions may stay close to the original wording, and detailed step annotations are needed only where later analysis depends on them; where formalization is required, it may remain rough and sketchy”
- Tasks
  - “When annotating peripheral text, keep spans at paragraph level and use short topic descriptions instead of polished propositional summaries”
  - “When mapping outside the core P‑debate, you may leave claim labels as topic phrases and use a single generic support/attack type”
  - “When reconstructing under this low‑exactness brief, paraphrase premises and conclusions only enough to avoid obvious ambiguity and omit fine‑grained step annotations or fully detailed formulas unless explicitly requested”
