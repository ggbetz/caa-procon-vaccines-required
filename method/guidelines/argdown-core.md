---
title: Argdown Core Conventions (Maps and Reconstructions)
summary: "Shared house rules for all Argdown files: file skeleton, claim nodes, cross-linking to annotations, object and meta level."
audience: mappers, reconstructors
---

# 1. Purpose and Scope

This guide defines the **shared house conventions** for all Argdown files in this repository, used by both mappers and reconstructors. Mapping-specific rules live in `argdown-mapping.md`; reconstruction-specific rules in `argdown-reconstruction.md`.

It assumes basic familiarity with the Argdown language. For Argdown syntax and general documentation, see:

- Argdown documentation, via:
  - `/argdown/argdown` documentation (recommended: use context7)
  - <https://argdown.org/>
- Argdown primer and examples: <https://github.com/argdown/argdown/tree/main/examples>

Other project documents:

- Rulebook for Argument Analysis: `method/guidelines/rulebook.md`

Each rule has a stable code in square brackets (for example `[FILE-SKELETON]`) that can be used in cross-references.


# 2. File Skeleton and Shared Node Rules

## [FILE-SKELETON] File structure and skeletons
_Audience: mappers, reconstructors_

A CAA's Argdown content is split over three kinds of files under `work/reconstructions/`, with disjoint ownership (see `invariants.md §1`). The complete reference example is `method/examples/censorship/reconstructions/`.

```
work/reconstructions/
  main.argdown        # thin entrypoint (reconstructor): frontmatter + @include lines only
  map.argdown         # argument map (mapper): claims, argument gists, dialectical structure
  arguments/          # logical reconstructions (reconstructor): one file per argument
    <argument-slug>.argdown
```

**`main.argdown`** — the single compilation entrypoint. The only file with Argdown frontmatter (`=== … ===`); included files must not have frontmatter. Its body consists solely of `@include(…)` lines: first `map.argdown`, then one line per argument file. (Keeping `main.argdown` inclusive of every Argdown file is a structural invariant — see `invariants.md §2`.)

```argdown{filename="work/reconstructions/main.argdown"}
===
title: Legalisation of Soft Drugs
subTitle: Core arguments, map, and reconstructions
author: Analyst Name
date: 2026-04-22
===

@include(map.argdown)
@include(arguments/no-harm-no-ban.argdown)
```

**`map.argdown`** — central claims, then argument gists, then the map. Every claim and argument is **defined here exactly once** (label, gist, `annotation_ids` metadata); the map tree then uses bare labels.

```argdown{filename="work/reconstructions/map.argdown"}
/*******************************/
/***      Central Claims     ***/
/*******************************/

[Legalisation]: Soft drugs should be legal.

[Victimless]: Soft drugs are a victimless crime.

/*******************************/
/***     Argument Gists      ***/
/*******************************/

<No harm, no ban>: Because the law should only prevent harm to others and taking soft drugs is a victimless crime, it should not be banned.

<Tax revenue>: Because legalisation would raise tax revenue, it should be adopted as policy.

/*******************************/
/***      Argument Map       ***/
/*******************************/

[Legalisation]
  <+ <No harm, no ban>
    <+ [Victimless]
  <+ <Tax revenue>
```

**`arguments/<slug>.argdown`** — one reconstruction per file. Starts with the bare argument label (`<Label>` — no gist: the gist lives in `map.argdown`), optionally followed by a metadata block, then the premise-conclusion structure. Unexpressed premises are marked by number: `{implicit_premises: [1]}` (checked by `just map-validate`).

```argdown{filename="work/reconstructions/arguments/no-harm-no-ban.argdown"}
<No harm, no ban> {implicit_premises: [1]}

(1) The law should only prevent serious harm to others.
(2) Taking soft drugs does not seriously harm others.
  <+ [Victimless]
-- {"from": [1,2], "scheme": "Harm principle"} --
(3) Taking soft drugs should not be banned.
  +> [Legalisation]
```

**Organizational alternatives.** One-argument-per-file is the template **default**, not a law. Other organizations of the `arguments/` directory are legitimate project choices, e.g.:

- *several arguments per file*, grouped by subdebate — keeps an argument and its rebuttals together, but parallel reconstructor instances then edit the same file;
- *split by exactness level* (e.g. `informal_reconstructions.argdown` / `logical_reconstructions.argdown`) — mirrors the spec's scale/exactness tiers, but an argument migrates files when its analysis deepens.

A project's chosen organization is fixed in `work/spec.md` (changed via RFC). Two invariants hold regardless of organization (`invariants.md §1–2`): each file has exactly one owner, and `main.argdown` includes every Argdown file.

Notes:
- The inference separator is written `-- {...} --` (exactly two hyphens on each side). Do not use `--- {...} ---`; it parses, but pollutes the exported JSON with a spurious `"-"` inference rule.
- A statement or inference takes at most **one** metadata block: merge flags like `isInMap: false` into the same `{ … }` block as `formula`/`declarations`; never put two consecutive `{ … }` blocks on one element.
- Each file must parse standalone (`just map-lint`, `just reconstruction-lint`), and the merged entrypoint must compile too (`just map-validate`).
- An argument and a claim never share a title, across all files: not `<Censorship>` and `[Censorship]`. Argdown allows it, but annotation labels and map edges name nodes by title alone and cannot tell the two apart (`map.title-collision`, `alignment.title-collision`).
- No literal square brackets in statement text: `[someone]` inside a quotation parses as a reference to a statement and breaks the structure, with an "Incomplete pcs" error at the statement's first line. Use round brackets.
- An argument's premise-conclusion structure is one continuous block: a blank line or a comment line between its statements ends it, and the numbering restarts. Put notes in the header comment, short and current (`invariants.md` [LEAN-COMMENTS]).
- A nested relation belongs to the line above it, not to the block's first node: under `<- <X>`, an indented `+> [T]` says that X supports T. The symbol is read from that line's node: `<+ [S]` S supports it, `+> [T]` it supports T.


## [CLAIM-SINGLE-SENTENCE] Claim nodes are single, reusable sentences
_Audience: mappers, reconstructors_

Each claim node label is a **single, truth-apt sentence**. Titles in square brackets are reused whenever we mean the same claim elsewhere in the file.

Good:

```argdown
[Legalisation]: Soft drugs should be legal.

[Victimless]: Soft drugs are a victimless crime.

[Legalisation]
  <+ <No harm, no ban>
    <+ [Victimless]
```

Bad:

```argdown
[Legalisation]: Legalisation / drugs / bad idea

// later: silently strengthened and treated as the same node
[Legalisation]: Legalisation is always wrong in every possible situation.
```


## [LINK-XML-AT-FIRST-OCCURRENCE] Cross-linking to annotations at first occurrence
_Audience: mappers (primary), reconstructors (must not break)_

At the **first occurrence** of each claim or argument node, attach a small YAML metadata block with an `annotation_ids` field that maps annotation files (`work/annotations/<doc>.yml`) to lists of item IDs. Do not repeat or change this metadata on later references to the same node.

IDs are defined in the annotation file (e.g. `C-softdrugs-legal`, `A-no-harm`; ID form: `method/schemas/annotation.cue`, `method/guidelines/annotation.md`).

Shape of the annotation YAML (per claim or argument node):

```yaml
{
  annotation_ids:
    "<path/to/annotation-file>":
      - "<item ID>"
      - "<item ID>"
    "<path/to/annotation-file>":
      - "<item ID>"
}
```


Good:

```argdown
[Legalisation]: Soft drugs should be legal.
{
  annotation_ids:
    work/annotations/softdrugs.yml:
      - "C-softdrugs-legal"
}

<No harm, no ban>: Because the law should only prevent harm to others and taking soft drugs is a victimless crime, therefore @[Legalisation].
{
  annotation_ids:
    work/annotations/softdrugs.yml:
      - "A-no-harm"
}

// Later: re-use without metadata

[Legalisation]
  <+ <No harm, no ban>
```

Bad:

```argdown
[Legalisation]: Soft drugs should be legal.

// Later: first occurrence of metadata (too late)
[Legalisation]: Soft drugs should be legal.
{
  annotation_ids:
    softdrugs.yml: ["C-softdrugs-legal"]  // inconsistent path (must be repo-relative: work/annotations/...)
}

// Later: metadata in inline yaml/json
[Legalisation]: Soft drugs should be legal. {"annotation_ids": {"work/annotations/softdrugs.yml": ["C-softdrugs-legal"]}}

// Later again: slightly different YAML shape
[Legalisation]: Soft drugs should be legal.
{
  annotations:
    - "C-softdrugs-legal"
}
```


# 3. Object and Meta Level

Running example: the soft-drugs debate of §2, with `<No harm, no ban>` and its premise (2) "Taking soft drugs does not seriously harm others".

## [CORE-OBJECT-LEVEL] Reconstruct on the object level
_Audience: mappers, reconstructors_

**Definition.** A statement or argument is on the *meta level* if it refers explicitly to statements, arguments or speakers of the debate: that a premise is false, that an argument is unconvincing, that it is reasonable to believe something, that a speaker is unreliable. Otherwise it is on the *object level*: it is about the issue under debate (options, facts, goals, consequences).

**Test.** Does the sentence refer explicitly to a statement, argument or speaker of the debate? Then it is meta level; otherwise object level.

Signal words of the meta level: *argument, premise, claim, objection, reasoning, contrary to, fails, ignores, overlooks, (un)convincing, naive, the proponents, the critics, reasonable to assume*. Signal words are hints; the test decides.

- Reconstruct every consideration on the object level. Criticism of an argument becomes an attack on the premise it denies (`->`, `><`) or an undercut of its inference (`<_`). The relation says *that* the argument is criticised; the nodes say only what is said about the issue.
- **A reference makes a node meta**, even in an otherwise object-level text ("Contrary to the Slippery Slope argument, institutional brakes stop …"). Drop the reference: which node supports or attacks which is shown by the relations alone. Function labels ("objection to …", "reply to …") belong to the synopsis outline.
- A mention `@[…]` of the argument's own premise or conclusion reuses its content and does not make the node meta (`<No harm, no ban>` in [LINK-XML-AT-FIRST-OCCURRENCE]). A mention of any other node does.
- Recast meta statements this way:

  | Meta statement | Object-level recast |
  |---|---|
  | "Premise P of X is false." | not-P, against P |
  | "X ignores Y." | Y, against the premise of X that Y bears on |
  | "X is unconvincing because R." | R, against the premise of X that R bears on |
  | "X fails." (no reasons) | nothing ([CORE-NO-BARE-VERDICTS]) |
  | "It is reasonable to assume p." | p, or a premise with a default principle ("if H is the best explanation of E, H is true") |
  | "Source S says p." (as a reason for p) | p |

- **Meta nodes only when no recast says the same:** charges about the argumentation as a whole (inconsistency, circularity, equivocation), burden of proof, claims about speakers and sources as reasons for or against their statements (reliability, expertise, ad hominem), normative-doxastic claims without a faithful object-level stand-in. Give each meta node a one-line comment saying why it cannot be recast (`invariants.md` [LEAN-COMMENTS]).
- **The level is relative to the issue.** Where the issue is itself about documents, speakers or a discourse, claims about them are object level: in a debate about whether the health ministry's reports are biased, "The 2020 report overstates the risks of cannabis" is object level.
- Your own assessment (plausibility, strength, fallacies found) is never a node. It belongs in reconstruction judgments and reviews.

Bad:

```argdown
<No harm, no ban>: Because the law should only prevent harm to others and taking soft drugs is a victimless crime, it should not be banned.

// meta: rates the argument instead of saying what the families' costs are
<Naive harm argument>: Because the No-harm argument ignores the costs for users' families, it is unconvincing.

// meta: cites a source as a reason in a debate about soft drugs, not about reports
[Report]: The health ministry's report says that cannabis use often leads to psychoses, whose treatment the public pays for.

<No harm, no ban>
  <- <Naive harm argument>
  <- [Report]
```

Good:

```argdown
[Victimless]: Soft drugs are a victimless crime.

<Harm to families>: Because users' families bear emotional and financial costs, taking soft drugs harms others.

[Public costs]: Psychoses caused by cannabis use impose treatment costs on the public.

[Victimless]
  <- <Harm to families>
  <- [Public costs]
```

Bad:

```argdown
[Legalisation spiral]: Legalising soft drugs leads to legalising every drug, however harmful.

// meta: names the attacked argument instead of only stating the reason
<No spiral>: Contrary to the Slippery Slope argument, institutional brakes stop further legalisation.

[Legalisation spiral]
  <- <No spiral>
```

Good:

```argdown
[Legalisation spiral]: Legalising soft drugs leads to legalising every drug, however harmful.

<No spiral>: Because institutional brakes stop the legalisation of harder drugs, legalising soft drugs does not lead to legalising every drug.

[Legalisation spiral]
  <- <No spiral>
```


## [CORE-NO-BARE-VERDICTS] Bare verdicts are no nodes
_Audience: mappers, reconstructors_

**Definition.** A *bare verdict* rates a statement or argument without giving a reason: "This objection fails", "The tax argument is naive", "The Arm the Future Argument is not decisive".

**Test.** Strike the sentence. Is anything about the issue lost? If not, it is a bare verdict.

- A bare verdict is no node: neither argument nor claim, nor premise or conclusion. Reasons the text gives for it, in the same passage or elsewhere, are recast as attacks ([CORE-OBJECT-LEVEL]); the verdict drops out.
- Leaving a verdict out is an interpretive decision and can be revised.
- Exception: a verdict the CAA cannot do without, such as a main thesis that is itself a verdict, is a meta node ([CORE-OBJECT-LEVEL]).
- Annotations follow the same rule (`annotation.md` §6.1).

Text: "The tax argument is simply naive: a black market would persist and evade taxes."

Bad:

```argdown
<Tax revenue>: Because legalisation would raise tax revenue, it should be adopted as policy.

// bare verdict as a claim, and its reason hidden behind it
[Tax argument naive]: The tax argument is naive.

<Tax revenue>
  <- [Tax argument naive]
```

Good:

```argdown
<Tax revenue>: Because legalisation would raise tax revenue, it should be adopted as policy.

[More revenue]: Legalisation would raise tax revenue.

<Black market persists>: Because a black market would persist and evade taxes, legalisation would not raise tax revenue.

<Tax revenue>
  <+ [More revenue]
    <- <Black market persists>
```
