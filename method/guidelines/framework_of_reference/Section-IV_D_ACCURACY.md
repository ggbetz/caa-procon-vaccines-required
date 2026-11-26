---
title: Framework of Reference for Argumentation Analysis 
summary: "This document defines a shared vocabulary and descriptive attributes for “comprehensive argumentative analysis” (CAA) projects."
version: 0.1.0a
licence: AGPL-3.0
---

# IV. ATTRIBUTES


## D. ACCURACY (FIT)

Accuracy characterizes the **fit between a CAA and its primary corpus**. It measures the representational adequacy of the analysis: to what extent its claims, arguments, and structures exhibit 
- *traceability*, i.e., correspond to what is actually, more or less verbatim, argued in the corpus, or 
- *attributability*, i.e., correspond to what can reasonably be attributed to corpus texts and authors under agreed principles of charitable interpretation.
 
In this sense, accuracy is always assessed *relative to the primary corpus*, not to external quality standards or idealized target arguments.

Exactness and accuracy are independent attributes. A CAA can describe its units in a very precise and regimented way (high exactness) and still misrepresent what is actually argued in the primary corpus (low accuracy); conversely, a low‑exactness reconstruction may still be largely accurate in what it does represent. Exactness concerns the internal precision of formulation and notation, given a fixed unit system; accuracy concerns how well those units and formulations track the argumentative content of the corpus.

> Illustration (cartography):  
> An accurate geographic map reproduces the relevant features of the terrain in the right places, shapes, and relations, so that inferences drawn from the map hold in the real world. Analogously, a CAA is accurate to the extent that its claims, arguments, and structures correspond to what is actually present in the primary corpus or is best supported by a charitable interpretation of it.

### D.1. Accuracy – Annotations

**Key idea**  
Accuracy for annotations concerns how well annotated spans, labels, and structural divisions correspond to the argumentative content and roles present in the primary corpus. Higher accuracy means that sections, arguments, and claims are tagged where the text genuinely performs those functions, and that boundaries and summaries reflect what is argued in the underlying passages rather than introducing or suppressing key argumentative content.

**High-accuracy indicators**  
- For each annotated element (e.g. claim, argument, section/division), the tag and its attributes pick out a text segment that genuinely plays the corresponding argumentative or structural role in the corpus (proposition with an argumentative role, argument episode, or higher-level division), and for claim and argument spans the tagged segment can be traced back to a passage that plausibly functions as a premise, intermediate conclusion, main conclusion, or objection.  
- Span boundaries are placed where argumentative episodes or statements begin and end in the text, rather than cutting through or bundling together unrelated material or omitting key parts.  
- The distribution of argumentative vs non‑argumentative labels follows the corpus: long stretches of purely narrative, descriptive, or rhetorical material do not normally receive argumentative labels, and clearly argumentative passages are not systematically misclassified or left untagged.  
- Section divisions reflect recognisable shifts in topic or argumentative role in the primary text, and section summaries capture the central theses and reasons of their segments without introducing new claims or suppressing central ones, so that the sectioning does not give a distorted picture of the text.  
- Both supporting and attacking moves around central issues are annotated, not only one “side” of the debate, so that the resulting annotation does not systematically skew the represented distribution of arguments and counter‑arguments in the corpus.  

**Low-accuracy indicators**  
- Non‑argumentative material such as rhetorical flourishes, examples, or digressions is frequently annotated as if it were argumentative content, while in-scope, genuinely argumentative passages remain untagged or are only partially annotated.
- Argument spans often bundle together heterogeneous text (reasons, objections, narrative, and meta‑commentary) under one argumentative label, so that it is unclear which parts of the text are supposed to do which argumentative work.  
- Section titles and summaries regularly distort the underlying text by omitting central theses or arguments, or by introducing interpretations and evaluative claims that are not supported by the corpus.  
- Supporting and attacking moves that are clearly present in the primary corpus are systematically ignored or under‑represented in the annotation, so that the resulting tagged material gives a skewed picture of the dialectical structure of the debate.  

### D.2. Accuracy – Argument Maps

**Key idea**  
Accuracy for argument maps concerns how well claim and argument nodes, together with their support and attack relations, reflect the propositions, reasons, objections, and argumentative structure of the primary corpus (according to its best charitable interpretation). Higher accuracy means that central theses, main lines of support and attack, and their interrelations are adequately and comprehensively represented by the argument map.

**High-accuracy indicators**  
- Central claim nodes faithfully restate the main propositions from the primary corpus, including their intended strength and qualifications, rather than silently strengthening, weakening, or re-framing them.  
- Where the corpus is ambiguous or underdetermined, distinct claim nodes are introduced only when needed, and the resulting thesis differentiations are made explicit in labels, gists, or metadata.  
- The main lines of support and attack in the corpus are represented by argument nodes and edges that link them to the correct central and intermediate claims, so that the map shows which arguments bear on which propositions in the debate.  
- Support and attack edges track the dialectical relations indicated or strongly suggested by the texts: edges are not systematically omitted where the corpus clearly signals a relation, nor introduced where the corpus provides no plausible basis.  
- Where logical relations between claims (e.g. incompatibility, entailment) are central to the debate, these relations are mirrored in map edges (in line with how they are actually invoked or discussed in the corpus).

**Low-accuracy indicators**  
- Reformulations in claim labels or argument gists often distort the meaning, strength, or presuppositions of the underlying statements, so that nodes misrepresent what is actually asserted or argued in the corpus.  
- Examples, illustrations, or side remarks with mainly rhetorical or heuristic function are regularly promoted to full arguments or central claims, overstating their argumentative role.  
- The map multiplies claim nodes for what the corpus presents as variants or restatements of the same standpoint, creating artificial distinctions that misrepresent the logical space of positions.  
- Edges between nodes reflect superficial associations (e.g. topical similarity or text order) rather than the support and attack structure indicated in the corpus, so that reasons are linked to the wrong targets or left unconnected where clear dialectical relations are present.  
- Important lines of support or attack in the corpus, or their links to central theses, are systematically omitted, misplaced, or redirected, so that the map gives a skewed picture of what is at stake and which arguments matter in the debate. 

### D.3. Accuracy – Logical Reconstructions

**Key idea**  
Accuracy for logical reconstructions concerns how well reconstructed premises, conclusions, and inference structures correspond to the arguments in the primary corpus. A reconstruction is accurate if its premises and conclusions can be traced back to what is actually written, if it only attributes premises and conclusions that the author could reasonably be taken to accept, and if it reproduces the way the text’s reasoning is structured under a charitable interpretation.

**High-accuracy indicators**
- Each reconstructed argument, and each of its premises and conclusions, even if paraphrased and streamlined, can be traced back to specific argumentative passages in the primary corpus.  
- Premises and conclusions that go beyond the exact wording of the text are ones the author could reasonably be taken to accept in light of the corpus; such implicit or background assumptions are clearly marked as unexpressed rather than presented as direct quotations.  
- Where several readings of a passage are possible, the reconstruction chooses premises and conclusions that fit the author’s overall stance and use of the passage, rather than cherry-picking an uncharitable or idiosyncratic interpretation.
- Where arguments are reconstructed as correct inferences (relative to a text-immanent or project-specific normative standard), implicit premises are discovered that can be reasonably attributed to the author.
- The pattern of support between premises, intermediate conclusions, and final conclusions in the reconstruction mirrors how the text presents its reasoning: which statements are offered as reasons for which others, how sub-conclusions are reused, and which lines of reasoning are linked vs independent.
- When intermediate conclusions or extra premises are introduced to make the inferential structure explicit, they are only added where needed to capture how the text actually argues, and they slot into the reconstruction without creating unused (“orphaned”) steps or artificial detours.

**Low-accuracy indicators**
- Reconstructed premise–conclusion structures, or individual steps within them, cannot be plausibly located in the primary corpus: there is no clear passage that could reasonably be read as expressing the stated premises or conclusion.  
- Key premises or conclusions are presented as if they came from the text, but in fact depend mainly on external theories, background knowledge, or the reconstructor’s preferences, with little or no support in the corpus.  
- The reconstruction attributes clearly implausible, needlessly strong, or otherwise unmotivated premises to the author (or debate participants) without textual backing, or silently adds powerful bridging assumptions to secure validity, thereby misconstruing or straw-manning the original argument.  
- The inferential structure in the reconstruction significantly rearranges how the argumentation unfolds in the text: distinct lines of reasoning are merged or split, intermediate steps are inserted that play no role in any further inference, or important sub-arguments are omitted, so that the reconstruction's inferential structure no longer matches the argumentative flow in the source texts. 
- Efforts to impose a correct inferential structure (e.g. making arguments deductively valid or decomposing them into neat micro-steps) lead to loss of nuance or emphasis, so that the reconstructed sequence of inferences no longer reflects what the text treats as the main moves in the argument, and the author's view is obscured rather than illuminated.

### D.4 Usage snippets

**Example 1**
- Specs
  - “Annotations shall achieve high accuracy for chapters 1–3 with spans and section summaries matching the text's argumentative flow exactly”
  - “Argument maps shall achieve high accuracy for the debate on policy option P with central claims and main support/attack relations reflecting the source text”
  - “Logical reconstructions of main arguments on P shall achieve high accuracy with the inference steps following closely the text’s flow of reasoning”
- Tasks
  - “When annotating chapters 1–3, re-read each tagged span in context and fix or remove tags that do not match its argumentative role”
  - “When mapping the P-debate, base each central claim and edge on specific passages and avoid adding phantom nodes or edges”
  - “When reconstructing main arguments on P, record the source passage for each premise and conclusion, prioritize wording and structure close to the text”

**Example 2**
- Specs
  - “Annotations shall maintain at least medium accuracy so they can serve as a reliable textual anchor”
  - “Argument maps may idealize the debate on P: positions and arguments may be grouped or simplified as long as their link to the corpus remains recognisable”
  - “Logical reconstructions need not be highly accurate: their aim is to develop plausible, coherent arguments inspired by the corpus, and additions, reorganisations, and radical re-interpretations are permitted”
- Tasks
  - “When annotating, ensure tags and summaries match the author’s main theses and arguments”
  - “When mapping, you may merge similar textual arguments into single nodes and add support and attack relations without textual evidence to streamline the P-argument map”
  - “When reconstructing arguments on P under this brief, use the text only as a starting point and freely add premises, revise conclusions, and restructure the inferences”
