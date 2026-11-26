---
title: Framework of Reference for Argumentation Analysis 
summary: "This document defines a shared vocabulary and descriptive attributes for “comprehensive argumentative analysis” (CAA) projects."
version: 0.1.0a
licence: AGPL-3.0
---

# IV. ATTRIBUTES



## E. ALIGNMENT (COHERENCE)

Alignment (coherence) characterizes the **fit between different components of a CAA**: annotations, argument maps, and logical reconstructions. It describes how consistently these components refer to “the same” claims, arguments, and argumentative moves, using compatible labels, identifiers, and structural links. Higher alignment means that elements in one component can be reliably traced to corresponding elements in the others.

Alignment is distinct from both accuracy and exactness. **Accuracy** is the fit between a component and the primary corpus: whether its claims, arguments, and structures correspond to what is actually argued in the texts (under a charitable interpretation). **Exactness** is the internal precision of formulation and representation within a component, given a fixed set of units. **Alignment**, by contrast, is about **cross-component coherence**: whether units that are already defined and described in each component are connected and coordinated so that they form a consistent overall representation.

A CAA can therefore exhibit high accuracy and exactness within individual components while still having low alignment (e.g. carefully annotated texts, precise maps, and well-structured reconstructions that are poorly linked to one another). Conversely, a project may have only medium exactness and accuracy in each component but still achieve relatively high alignment if corresponding claims, arguments, and argumentative relations are systematically cross-referenced and kept coherent across annotations, maps, and reconstructions.

> Illustration (cartography):  
> In layered geographic maps, different layers (e.g. roads, land use, public transport) must use compatible coordinates, symbols, and names so that they fit together when overlaid. Alignment in a CAA plays a similar role: the annotation, maps, and logical reconstructions should line up so that corresponding elements can be traced reliably across components.

### E.1. Alignment – Annotations <> Argument Maps

**Key idea**  
Alignment between annotations and argument maps concerns how well claim and argument nodes, together with their support and attack relations, can be traced back to annotated spans and sectioning in the primary texts. Higher alignment means that roles, labels, and identifiers used in the map systematically correspond to those used in the annotation, so that the same claims and argumentative episodes are recognisable across both components.

**Strong-alignment indicators**  
- For most mapped claims and arguments, nodes in the argument map carry explicit references (e.g. IDs, offsets) to corresponding annotated claim and argument spans, and most annotated claims and arguments within the map’s scope have at least one corresponding node.  
- Node labels and gists in the map reuse or closely parallel the wording and roles of annotated spans and section titles/summaries, so that the same claims and argumentative episodes are easy to recognise across both components.  
- Patterns of support and attack between nodes closely mirror the support/attack or objection/reply relations recorded in the annotation (where present), without systematic inversions or omissions.  
- Grouping of nodes into subgraphs or clusters corresponds to annotated sections and subsections, so that local argumentative episodes in the text appear as local substructures in the map. 
 
**Weak-alignment indicators**  
- Many argument and claim nodes in the map have no clear link (identifier, offset, or close label match) to any annotated span, and many annotated claims or arguments in the mapped portions of the corpus lack corresponding nodes.  
- Labels and gists in the map frequently diverge from or conflict with annotated roles and summaries, so that the same claim or argument is difficult to identify across annotation and map.  
- Support and attack edges in the map often contradict or ignore the support/attack or objection/reply relations encoded in the annotation (e.g. annotated objections appear as supporting nodes), or relations present in the annotation are systematically not represented in the map.  
- Clusters and subgraphs in the map cut across annotated section boundaries or bundle together material from unrelated annotated episodes, so that the map’s local structure no longer reflects how arguments are grouped in the annotated text.

### E.2. Alignment – Argument Maps <> Logical Reconstructions

**Key idea**  
Alignment between argument maps and logical reconstructions concerns how well mapped claims, arguments, and dialectical relations correspond to reconstructed premises, conclusions, and inference links. Higher alignment means that node labels match reconstructed propositions and that support and attack edges are systematically backed by corresponding premise–conclusion relations in the reconstructions.

**Strong-alignment indicators**  
- There is a one-to-one correspondence between argument nodes in the map and reconstructed arguments: each argument node has a unique label that is used as the identifier of exactly one logical reconstruction, and each reconstruction refers back to exactly one argument node.  
- For each such pair, the gist of the argument node and the gist of the corresponding reconstruction are identical or very close paraphrases, so that the same key point is expressed in both components.  
- The gist of each reconstruction correctly summarizes the argument as cast in its own premise–conclusion structure (standard form): it highlights the stated conclusion and the main premises actually present in the reconstruction, without introducing additional reasons or omitting central ones.  
- Where a map shows an argument node A supporting or attacking another argument node B or a claim node C, the logical reconstructions reflect this: the conclusion of A appears as an explicit or implicit premise in the reconstruction of B or as the contradiction of a premise or conclusion of B or C, in line with the support/attack type of the edge.  
- Every support and attack edge follows from the relations (`+>`, `><`, `->`) declared in the argument files: an argument's conclusion entails, or is incompatible with, a premise of the target argument; a claim takes the place of the conclusion or the premise.  
- Claim nodes in the map that are meant to correspond to reconstructed premises or conclusions use labels that closely match the propositions occurring in those reconstructions (same content, stance, and strength), so that propositions can be tracked across map and reconstruction.  

**Weak-alignment indicators**  
- Several argument nodes share the same label or point to no reconstruction at all, or there are reconstructed arguments without any uniquely matching argument node, so that no clear one-to-one pairing between nodes and reconstructions is available.  
- Gists for corresponding argument nodes and reconstructions regularly diverge in content, stance, or emphasis, so that it is unclear whether they are intended to represent the same argument.  
- The gist of a reconstruction does not fit its own premise–conclusion structure: it mentions reasons or conclusions that do not appear among the numbered premises and conclusions, or it omits steps that clearly play a central role in the reconstruction.  
- Many support or attack edges in the map are not backed up by the reconstructions: the conclusion of the supposed supporting or attacking argument does not occur as a premise for, or a contradiction of, any proposition in the target reconstruction, or reconstructions suggest such relations where no corresponding edges are drawn in the map.  
- Claim node labels frequently fail to match any premise or conclusion in the reconstructions, or they are phrased in ways that change the strength or content of the reconstructed propositions, making it difficult to trace propositions across map and reconstruction.  

### E.3. Alignment – Logical Reconstructions <> Annotations

**Key idea**  
Alignment between logical reconstructions and annotations concerns how well reconstructed premises, conclusions, and sub-arguments are anchored in annotated text spans and roles. Higher alignment means that each formal unit can be linked to specific annotated passages and that the way annotations group and type these passages coheres with how the reconstruction organises them into arguments.

**Strong-alignment indicators**  
- For almost every reconstructed argument, there are explicit links (e.g. span identifiers or offsets) to the annotated argument spans and sections from which its premises and conclusions are drawn, and these links are used consistently.  
- Each reconstructed conclusion is anchored in one or more annotated claim spans whose content and stance match the conclusion, and important reconstructed premises likewise map to annotated claim or argument spans or clearly delimited parts of them.  
- The way annotations group passages into arguments and sections broadly matches how reconstructions group premises and conclusions into arguments and sub-arguments: where the annotation treats a passage as one argumentative episode, the corresponding reconstruction normally treats it as one main argument (possibly with explicit sub-arguments), and long annotated arguments are split or merged in reconstruction only where this is clearly warranted by the text.  
- Annotation roles (e.g. claim, argument, objection, reply) and reconstruction roles (premise, intermediate conclusion, final conclusion, sub-argument) line up in a text-adequate way: material annotated as an objection is reconstructed as a contrary or undermining argument against the same target, material annotated as background or descriptive is not systematically turned into key premises, and section summaries and reconstruction gists tell a compatible story about what the argument is.  

**Weak-alignment indicators**  
- Many reconstructed arguments and propositions have no explicit link to annotated spans, or are linked only to very large sections, so that readers cannot see which specific parts of the text they come from.  
- Reconstructed conclusions often lack any matching annotated claim span, or differ in strength, polarity, or content to such an extent that it is unclear which annotated claim they are meant to capture; important reconstructed premises likewise have no clear span-level counterparts.  
- Annotations group text into arguments and sections in ways that do not match reconstruction boundaries: one annotated argument is scattered across several unrelated reconstructions, several annotated arguments are fused into a single reconstruction without explanation, or sub-arguments that the reconstruction treats as distinct are not reflected in the annotation at all.  
- Annotation roles and reconstruction roles systematically clash: material annotated as an objection or reply is reconstructed as supporting the very claim or argument it supposedly targets, material annotated as narrative or descriptive is regularly used as a key premise in reconstructions, or section summaries and reconstruction gists present different main theses and reasons for the same passage.  

### E.4 Usage snippets

**Example 1**
- Specs
  - “Annotations, argument maps, and logical reconstructions shall be tightly aligned via consistent use of unique labels for claims and arguments and explicit cross-references between components, so that discrepancies can be used to cross-check and improve the analysis”
  - “Node labels, gists, and reconstructed propositions shall remain semantically close to the annotated text spans they refer to”
  - “Each argument gist in the map shall accurately summarize the corresponding reconstruction’s premise–conclusion structure”
  - “Support and attack relations in maps shall correspond to annotated argumentative cross-span links and reflect how conclusions and premises in reconstructed arguments are logically related”
- Tasks
  - “When adding or renaming claims or arguments, keep labels and IDs consistent across annotations, maps, and reconstructions and update cross-references immediately”
  - “When revising a mapped argument, adjust its gist and the corresponding reconstruction together so that both reflect the same premise–conclusion structure”
  - “When changing a dialectic relation in the map, check the corresponding annotations and reconstructions and align cross-span links and revise the reconstruction if they diverge”

**Example 2**
- Specs
  - “Strong alignment is required only for a small core set of flagship arguments on policy P; outside this set, components may diverge and be used independently”
  - “For flagship arguments, annotations, maps, and reconstructions shall share labels and explicit refernces; for other arguments, maps may introduce nodes and edges without span or reconstruction links”
  - “Reconstructions outside the flagship set need only coarse textual anchoring (for example chapter or section references); precise span- and node-level alignment is not required”
- Tasks
  - “When mapping, maintain label consistency and references only for flagship arguments on P; for other nodes, you may disregard alignment with annotations and reconstructions”
  - “When reconstructing, keep one-to-one correspondence with map nodes only for flagship arguments; you may add, drop, or reshape other reconstructions without updating the map”
  - “When updating annotations, check and adjust links only for flagship arguments; do not spend effort keeping all other annotation changes aligned with maps and reconstructions”
