---
name: reconstruct-first-pcs
description: Produce a first premise-conclusion structure for an argument (one file under work/reconstructions/arguments/) — recognise the argument scheme, split justification from conclusion, and reconstruct from the conclusion backward into numbered premises. Use to create a reconstruction from a map gist or annotation, before refining its inference tree, validity, or formalization.
---

# Reconstructing a First Premise-Conclusion Structure

You create the **first draft** of a logical reconstruction: one argument file
under `work/reconstructions/arguments/`, turning a map gist (or an annotated
reasoning episode) into an explicit **numbered premise-conclusion structure**.
This is the entry operation; later operations refine the inference tree, secure
validity and relevance, formalize, and check plausibility and function.

## What good looks like

- The file follows `[FILE-SKELETON]` (`argdown-core.md`): it opens with the bare
  argument label `<Label>` (no gist — the gist lives in `map.argdown`, which you
  do **not** own), then the premises and conclusion.
- Premises and the conclusion are **numbered**; the inference is marked with a
  `-- {"from": [...]} --` separator carrying its metadata, not prose
  (`[RECON-NUMBERED-PREMISES]`).
- The conclusion is the statement the argument is actually meant to justify, and
  it connects to the map (`+> [Thesis]` / `-> [Thesis]`) where it bears on a
  central claim.
- Premises and conclusion are on the object level (`[CORE-OBJECT-LEVEL]`,
  `argdown-core.md`): an argument against another one concludes the negation
  of a premise it denies, not "X fails".
- The reconstruction is structurally sound: ≥1 premise, exactly one main
  conclusion (`invariants.md §2`, checked by CUE).

## How to reconstruct

1. **Find the conclusion first.** Identify what the argument is meant to
   establish — the statement being justified. A "because …, therefore …"
   reading of the gist separates the conclusion (what is concluded) from the
   justification (the premises). Distinguish the two and write both down
   (Maxim 7).

2. **Reconstruct from the conclusion backward.** Work back-to-front, from the
   conclusion to the premises that yield it (Maxim 27) — and, across a debate,
   from the central thesis outward. This keeps the reconstruction anchored to
   what the argument must deliver.

3. **Recognise the argument scheme.** Ask what pattern the reasoning
   instantiates (a practical syllogism, modus ponens, a subsumption, …). Naming
   the scheme tells you which premises the argument needs — often surfacing an
   unstated one (mark it, see *Marking unexpressed premises*). Record the
   scheme in the inference metadata (`"scheme": …`).

4. **Write it in house form.** Numbered premises `(1) …`, an inference separator
   `-- {"from": [1,2], "scheme": "…"} --`, then the conclusion, numbered too:
   `(3) …` (`[RECON-NUMBERED-PREMISES]`). Reuse a `[Claim]` label verbatim where a
   premise or conclusion **is** a claim node from the map
   (`[CLAIM-SINGLE-SENTENCE]`); do not silently reword it.

5. **Wire the include.** Creating a new argument file means adding its
   `@include(arguments/<slug>.argdown)` line to `main.argdown` (which you own for
   include lines only). `main.argdown` must reach every Argdown file
   (`invariants.md §2`); confirm with `just map-lint`.

6. **Validate.** Run `just reconstruction-lint` (syntax), `just map-lint` (syntax + includes) and `just map-validate` (CUE); see `validate-argdown`. A first PCS
   need not yet be provably valid — that is `revise-validity-relevance` — but it
   must parse, compile merged, and satisfy the structural CUE constraints.

## Marking unexpressed premises

The framework of reference asks that implicit premises be clearly marked as
unexpressed. List their numbers under `implicit_premises` in the argument's
metadata on the opening label; `just map-validate` checks that each names a premise.

```argdown
<No harm, no ban> {implicit_premises: [1]}

(1) The law should only prevent serious harm to others.  // presupposed by the harm-principle scheme
(2) Taking soft drugs does not seriously harm others.
-- {"from": [1,2], "scheme": "Harm principle"} --
(3) Taking soft drugs should not be banned.
```

- Mark a premise as implicit only when the text doesn't state it, even loosely.
- Add only what is reasonably attributable to the author.
- If you renumber premises, update the list.

## House integration

- **You never write `map.argdown`.** If the gist is wrong or a needed claim node
  is missing from the map, that is a change request routed to the mapper through
  the project-manager (`invariants.md §3`), not an edit you make.
- **Provisional.** A first structure is a starting point; flag the premises you
  are least sure of and the scheme you assumed.

## Delegate when the method is in question

Choosing the argument scheme or locating the real conclusion is high-judgment.
When underdetermined, consult `research-assistant` (**method**: framework of reference,
informal-logic literature) before settling by intuition, and flag it in your
report.

## Output

Create/edit the argument file under `work/reconstructions/arguments/` and its
`@include` line in `main.argdown`. Report back with: the conclusion and scheme
you chose, the premises you are least sure of, any map/annotation changes to
route to their owners, and the verbatim output of those recipes.
