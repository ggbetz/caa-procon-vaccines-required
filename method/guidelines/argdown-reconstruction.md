---
title: Argdown Reconstruction Conventions
summary: "House rules for logical reconstructions: numbered premises, inference metadata, formalizations."
audience: reconstructors
---

# Purpose and Scope

Reconstruction-specific house rules for logical reconstructions and formalizations in Argdown. Read together with the shared conventions in `argdown-core.md` (file skeleton, claim nodes, cross-linking to annotations). Mapping-specific rules live in `argdown-mapping.md`.


## [RECON-NUMBERED-PREMISES] Numbered premises and JSON separator lines
_Audience: reconstructors_

Logical reconstructions use numbered premises and conclusions. Inference metadata (used premises, schemes, dependencies) is stored as a JSON object (inline YAML metadata) on the **separator line** between premises and conclusion, not in prose. The `from` key is required. The separator is written `-- {...} --` (exactly two hyphens on each side; three-hyphen separators pollute the exported JSON with a spurious `"-"` inference rule).

Good:

```argdown
<No harm, no ban>

  (1) The law should only prevent serious harm to others.
  (2) Taking soft drugs does not seriously harm others.
  -- {"from": [1,2], "depends_on": [1,2], "scheme": "Harm principle"} --
  (3) Taking soft drugs should not be banned.
    +> [Legalisation]
```

Bad:

```argdown
<No harm, no ban>

  (1) The law should only prevent serious harm to others.
  (2) Taking soft drugs does not seriously harm others.
  --
  Follows from 1 and 2 with the harm principle, depends on 1 and 2.
  --
  (3) Taking soft drugs should not be banned.
```


## [FORMAL-METADATA-PER-SENTENCE] Consistent formalizations in structured metadata
_Audience: reconstructors_

Attach logical formalizations and SMTLIB snippets as **structured metadata** in JSON fields.

Shape of the metadata JSON (per premise or conclusion):

```yaml
{
  formula: "<SMTLIB-or-other-formula-as-a-single-string>"
  declarations:
    "<SMTLIB-declare-line>": "<short human-readable comment>"
    "<SMTLIB-declare-line>": "<short human-readable comment>"
}
```

- `formula` is required on every premise and conclusion of an argument as soon as one of them carries formalization metadata; an argument without any is unformalized.
- `declarations` is optional and may be omitted or empty if all required symbols are declared elsewhere in the same argument.
- Each argument is checked on its own: declare every symbol an argument uses, once, at its first occurrence in that argument. A symbol used in several arguments, in the same file or not, is declared in each, with the identical declaration line and the same meaning.
- Inline relation targets in argument files may carry `formula` and `declarations` in this file's vocabulary. One formula per title per file: a bare target reuses it; a different second formula is `formalization.formula-clash`.
- A declared logical relation (`><`, `->`, `+>`) is checked by `formalization validate` once both sides carry a formula. Formalizing inline targets is optional and belongs to the formalization pass. A `><` that only holds as contrary fails with "use `->`".

Good:

```argdown
(1) Everyone who takes soft drugs increases their health risks.
{
  formula: "(forall ((x Person)) (=> (TakesSoftDrugs x) (IncreasedHealthRisk x)))"
  declarations:
    "(declare-sort Person)": "People"
    "(declare-fun TakesSoftDrugs (Person) Bool)": "takes soft drugs"
    "(declare-fun IncreasedHealthRisk (Person) Bool)": "has increased health risks"
}
(2) Alice takes soft drugs.
{
  formula: "(TakesSoftDrugs a)"
  declarations:
    "(declare-const a Person)": "Alice"
}
-- {"from": [1,2], "scheme": "Universal instantiation"} --
(3) Alice increases her health risks.  // No new declarations here
{
  formula: "(IncreasedHealthRisk a)",
}
```

Bad:

```argdown
// 👇bad – mixing natural language and formal content
(1) (forall ((x Person)) (=> (TakesSoftDrugs x) (IncreasedHealthRisk x))) and this means that everyone who takes soft drugs increases their health risks.
// 👇bad – fails to declare `TakesSoftDrugs`; opening `{` is last char in line and require YAML block syntax, not JSON
(2) Alice takes soft drugs. {
  "formula": "(TakesSoftDrugs a)",
  "declarations": {
    "(declare-sort Person)": "People",
    "(declare-const a Person)": "Alice"
  }
}
-- {"from": [1,2], "scheme": "Universal instantiation"} --
// 👇bad – re-declares constant `a`; inconsistent keys
(3) Alice increases her health risks.
{
  formula: "(IncreasedHealthRisk a)",
  placeholders:
    "(declare-const a Person)": "Alice"
    "(declare-fun IncreasedHealthRisk (Person) Bool)": "has increased health risks"
}
```

Two arguments in one file, each declaring the shared symbol:

```argdown
<A>

(1) p.
  {formula: "p", declarations: {"(declare-const p Bool)": "p"}}
(2) If p, then q.
  {formula: "(=> p q)", declarations: {"(declare-const q Bool)": "q"}}
-- {"from": [1,2]} --
(3) q.
  {formula: "q"}

<B>

(1) p.
  {formula: "p", declarations: {"(declare-const p Bool)": "p"}}  // declared again: new argument
(2) If p, then r.
  {formula: "(=> p r)", declarations: {"(declare-const r Bool)": "r"}}
-- {"from": [1,2]} --
(3) r.
  {formula: "r"}
```

Inline relation target with a formula:

```argdown
(2) [Q]: q.
  {formula: "q", declarations: {"(declare-const q Bool)": "q"}}
  >< [NotQ]: not q.
     {formula: "(not q)"}
```

## [RECON-GROUNDING-RELATIONS] Map edges are grounded in the argument files
_Audience: reconstructors, mappers_

An edge `<A> +> <B>` or `<A> -> <B>` claims that A's final conclusion bears on a premise of B. It is grounded when that relation follows from the logical relations between statements (inline `+>`, `><`, `->`) declared in the files of A and B, and of any other argument with the same final conclusion as A.

| Edge | Grounded if it follows that |
|---|---|
| `<A> +> <B>` | A's final conclusion entails a premise of B |
| `<A> -> <B>` | A's final conclusion and a premise of B are not both true |

One premise of B suffices. Only A's final conclusion and B's premises count, not the intermediate conclusions of either; to use one, split (below).

| Declared logical relation | Meaning |
|---|---|
| `[S] +> [T]` | S entails T |
| `[S] >< [T]` | Exactly one is true |
| `[S] -> [T]` | Not both true |

The statements an edge relates and both ends of a declared logical relation need titles. What follows from all declared logical relations together counts, so chains count: `[C] +> [X]` and `[X] -> [P]` ground an attack from C on P; so do `[C] >< [X]` and `[P] +> [X]`.

To ground an edge:
1. use the same statement: make A's final conclusion a premise of B (support only);
2. declare the logical relation;
3. split an argument at an intermediate conclusion; or
4. revise the edge.

Options 1–3 may require rewording A's final conclusion or a premise of B.

**Same statement.** Same title, same statement: if A's final conclusion is a premise of B, `<A> +> <B>` needs no declared logical relation.

**Declare.** Declare a logical relation only if it holds for the statements as worded: `[S] -> [T]` only if S and T cannot both be true, `[S] +> [T]` only if S makes T true (i.e., entails T). A reason that only counts for or against T (a benefit, a cost, a risk) does not make T true: ask the mapper, via the project-manager, for a bridge argument instead (`argdown-mapping.md` [MAP-EDGES-GROUNDABLE]). The check trusts every declared logical relation, so a false one grounds any edge. Never declare a logical relation only to pass the check.

**Split.** Split an argument when what the edge claims holds for one of its intermediate conclusions: that statement becomes the final conclusion of the first part and a premise of the second. The split keeps every inference:

| Intermediate conclusion `[I]` of | Split into | Map |
|---|---|---|
| the target `<B>` | `<B1>` concluding `[I]`; `<B2>` with `[I]` as a premise | Edge retargeted to `<B2>`; add `<B1> +> <B2>` |
| the source `<A>` | `<A1>` concluding `[I]`; `<A2>` with `[I]` as a premise | Edge from `<A1>`; add `<A1> +> <A2>` |

```argdown
// Before: [C] >< [I], but [I] is not a premise of <B>
<B>
(1) [P1]: p1.
----
(2) [I]: i.
(3) [P3]: p3.
----
(4) [T]: t.

// After: <A> -> <B2> is grounded by [C] >< [I]
<B1>
(1) [P1]: p1.
----
(2) [I]: i.

<B2>
(1) [I]: i.
(2) [P3]: p3.
----
(3) [T]: t.
```

### Edges with a claim

| Edge | The claim takes the place of |
|---|---|
| `<A> +> [T]`, `<A> -> [T]` | A premise of B |
| `[T] +> <B>`, `[T] -> <B>` | A's final conclusion |
| `[S] +> [T]`, `[S] -> [T]`, `[S] >< [T]` | Both. Logical relations declared in any argument file count. |

To ground `[T] +> <B>` or `[T] -> <B>` by a declared relation, write it in B's file, below the structure: the map claim at the top level, the relation to a titled premise of B indented.

```argdown
// in the file of <B>, whose premise (2) is [No serious harm]
[Victimless]
  +> [No serious harm]
```

### What never counts

Relations in `map.argdown`, relations with an `<argument>` end, and inferences.

### When grounding is not checked

While the declared logical relations are inconsistent, or force a statement true or false, grounding is not checked (`alignment.grounding-skipped`). Fix that first.

Not checked yet, and counted in `alignment.relations-unchecked`: undercuts, edges with an argument not yet reconstructed, and claim-to-claim edges whose claims occur in no argument file yet (as a premise, conclusion or end of a declared relation). They are checked once that changes.

### What the checks do

| Check | Tests |
|---|---|
| `just reconstruction-validate ARG` | The inference tree of one argument: every inference has a valid `from`, nothing is inferred from a later statement, every premise and intermediate conclusion is used |
| `just reconstruction-validate` | The trees of all arguments; also that all declared logical relations and inferences (premises together entail the conclusion) are jointly consistent and force no statement true or false |
| `just alignment-validate` | `annotation_ids` and labels; every map edge grounded as above, skipped while the previous check fails |
| `just formalization-validate` | Validity and relevance of formalized arguments; declared logical relations against the formulas in the same file. Unformalized arguments are skipped |
