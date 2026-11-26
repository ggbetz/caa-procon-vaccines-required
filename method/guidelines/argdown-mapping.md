---
title: Argdown Mapping Conventions
summary: "House rules for informal argument maps: argument nodes, groups, nesting, arrow orientation, valence."
audience: mappers
---

# Purpose and Scope

Mapping-specific house rules for informal Argdown argument maps. Read together with the shared conventions in `argdown-core.md` (file skeleton, claim nodes, cross-linking to annotations). Reconstruction-specific rules live in `argdown-reconstruction.md`.


## [MAP-ONE-ARGUMENT-PER-NODE] One argument per argument node (gist)
_Audience: mappers_

Each argument node `<Argument>` represents exactly **one argument** with an explicit gist. Gists should indicate premises and conclusion (for example in a "because … therefore …" style). Do not put reasoning into claim nodes.

Good:

```argdown
[Legalisation]: Soft drugs should be legal.

<No harm, no ban>: Because the law should only prevent harm to others and taking soft drugs is a victimless crime, therefore @[Legalisation].

[Legalisation]
  <+ <No harm, no ban>
```

Bad:

```argdown
// Reasoning is hidden in the claim; the argument node adds no information.
[Legalisation]: Soft drugs should be legal because they are a victimless crime.

<No harm, no ban>: Argument about legalisation.
```

Note: argument nodes always use angle brackets (`<Label>`), claim nodes always square brackets (`[Label]`). Never define an argument as a `[Label]:` claim node.


## [MAP-GROUPS-SUBDEBATES] Groups and subdebates
_Audience: mappers_

Use headings (`#`, `##`, …) to group parts of the map into subdebates. Use `# Ungrouped {isGroup: false}` to **close** a group and continue with content that does not belong to that subdebate.

Good:

```argdown
[Legalisation]: Soft drugs should be legal.

# Harm principle

[Victimless]: Soft drugs are a victimless crime.

<No harm, no ban>
  +> [Victimless]
  +> [Legalisation]

# Ungrouped {isGroup: false}

[Tax revenue]: Legalisation raises tax revenue.

[Legalisation]
  <+ <Tax argument>
    <+ [Tax revenue]
```

Bad:

```argdown
[Legalisation]: Soft drugs should be legal.

# Harm principle

[Victimless]

<No harm, no ban>
  -> [Legalisation]

// This claim still visually belongs to the group,
// although it should not.
[Tax revenue]: Legalisation raises tax revenue.
```


## [MAP-SHALLOW-NESTING] Shallow, consistent nesting of support/attack chains
_Audience: mappers_

Keep support and attack chains **shallow**. Avoid more than three nested levels of indentation. If a chain would become deeper, introduce intermediate claims or arguments instead of further indentation.

Good:

```argdown
[A]
  <+ <B>
    <- <C>

<C>
  <+ <D>
    <+ <E>
      <+ <F>
```

Bad:

```argdown
[A]
  <+ <B>
    <- <C>
      <+ <D>
        <+ <E>
          <+ <F>
```


## [MAP-ARROW-ORIENTATION] Prefer right-to-left over left-to-right arrows
_Audience: mappers_

Prefer to represent graphs so as to maximize right-to-left arrows.

Good:

```argdown
[A]
  <+ <B>
    <- <C>
  <+ <D>
```

Bad:

```argdown
<C>
  -> <B>
    +> [A]
      <+ <D>
```


## [MAP-GROUP-BY-VALENCE] Group by valence
_Audience: mappers_

Try to group nodes with same rank / indent according to valence (support / attack), unless you've strong reasons for a different organization.

Good:

```argdown
[A]
  <+ <B>
  <+ <D>
  <- <C>
  <- <E>

[B]
  // arguments in text 01:
  <- <F>
  // arguments in text 02:
  <+ <H>
  <+ <G>
  <- <J>
```

Bad:

```argdown
[A]
  <+ <B>
  <- <C>
  <- <E>
  <+ <D>
```


## [MAP-RELATIONS-VIA-CLAIMS] Relations via claim nodes
_Audience: mappers_

A support or attack between two nodes may run through a claim node:

| Map | Counts as |
|---|---|
| `<A> +> [C]`, `[C] -> [B]` | `<A>` attacks `[B]` |
| `<A> +> [C]`, `[C] +> [B]` | `<A>` supports `[B]` |

The middle node must be a claim, not an argument. Use this when several arguments bear on the target through the same claim; the direct edges are then unnecessary. Each edge needs its own grounding.


## [MAP-EDGES-GROUNDABLE] Check that each edge claims entailment or incompatibility, not mere relevance
_Audience: mappers_

Every edge must later be grounded in the argument files (`argdown-reconstruction.md` [RECON-GROUNDING-RELATIONS]). An edge between unreconstructed nodes (including claim to claim, while neither claim occurs in an argument file) is not checked yet; keep it in the map if it will be groundable. Before arguments are assigned for reconstruction, check that this is plausible for the arguments as currently carved. Start with the edges into the central claims and between the arguments that bear on them directly: revising these late affects the most.

| Edge | Plausible if |
|---|---|
| `<A> +> [T]` | A's conclusion, as its gist states it, makes T true |
| `<A> -> [T]` | A's conclusion and T cannot both be true |
| `[S] +> [T]`, `[S] -> [T]` | S makes T true; S and T cannot both be true |
| `<A> +> <B>`, `<A> -> <B>` | B has a premise, stated or implicit, that A's conclusion makes true or contradicts |

The common failure: a reason that only counts for or against T (a benefit, a cost, a risk) is drawn as supporting or attacking T directly. Fix the map before reconstruction:

| Fix | When |
|---|---|
| Split: one argument concludes the reason `[C]`; a bridge argument takes `[C]` and a connecting premise and concludes T or its negation | `[C]` is a node of its own: other arguments support or attack it |
| Let the argument conclude T, with the reason as intermediate conclusion and the connecting premise added | Nothing else bears on the reason |
| Reword the claim or the gist | The node is stronger or weaker than the text |
| Route through an intermediate claim ([MAP-RELATIONS-VIA-CLAIMS]) | Several arguments bear on the target the same way |
| Retarget or drop the edge | No faithful reading supports the relation |

Never strengthen a reason beyond the text so that it entails T.

Good:

```argdown
[Legalisation]: Soft drugs should be legal.

[Tax revenue]: Legalisation raises tax revenue.

<Revenue for legalisation>: Because @[Tax revenue] and no cost of legalisation outweighs that revenue, therefore @[Legalisation].

[Legalisation]
  <+ <Revenue for legalisation>
    <+ [Tax revenue]
      <+ <Taxable sales>
      <- <Black market persists>
```

Bad:

```argdown
// Raising revenue does not make legalisation right: the edge cannot be grounded.
[Legalisation]
  <+ [Tax revenue]
    <+ <Taxable sales>
    <- <Black market persists>
```
