---
name: formalize-smtlib
description: Attach SMT-LIB formalizations to the statements of an argument reconstruction (work/reconstructions/arguments/) — paraphrase to logico-semantic form, declare sorts/functions/constants, write the formula per statement, and repair quantifier scope so the inference is machine-checkable. Use to make a reconstruction's validity formally verifiable, or when logic checks flag syntax or validity problems.
---

# Formalizing in SMT-LIB

You attach **formalizations** to the numbered statements of a reconstruction in
`work/reconstructions/arguments/`, so the inference can be checked mechanically
(Z3). Formalization is also a reconstruction tool: rendering the logico-semantic
form exposes hidden assumptions, quantifier-scope bugs, and equivocations.

## What good looks like

- Every statement of a formalized argument carries a `formula` (and, where symbols are first
  introduced, `declarations`) in **structured metadata**, per
  `[FORMAL-METADATA-PER-SENTENCE]` (`argdown-reconstruction.md`): natural-language
  statement and formal content stay separate, symbols are declared once, nothing
  is re-declared.
- The formalization makes the argument's **valid inference pattern** visible
  (Maxim 14) — reading the formulas, one sees why the conclusion follows.
- Quantifier scope, domain, and identity are handled correctly, so the formal
  argument is valid *for the right reason*, not by a quirk of the encoding.

## How to formalize

1. **Paraphrase to logical form, then symbolize.** First reword the statement so
   its logical structure is transparent (subject–predicate, connective,
   quantifier, modal); then introduce placeholders and write the `formula`. For
   conditionals, pin down the necessary and sufficient conditions so the arrow
   points the right way (Maxim 21).

2. **Align wording across statements.** Adjust the statements of the argument to
   each other so the same concept is symbolized by the same predicate/constant
   throughout — this is what makes the inference pattern show and the check
   succeed. Use only admissible substitutions (Maxim 20).

3. **Declare once per argument.** Put `declare-sort` / `declare-fun` / `declare-const`
   in the `declarations` block at a symbol's **first** occurrence in the argument;
   later statements of the argument reuse it with no new declaration
   (`[FORMAL-METADATA-PER-SENTENCE]`). Never re-declare a symbol within an argument.
   Each argument is checked on its own, so a symbol used in several arguments
   is declared in each, with the identical declaration line and the same meaning.

   Inline relation targets (`>< [S]`, `-> [S]`, `<+ [S]`) of a formalized
   argument may be formalized too (optional, in this formalization pass), in this
   file's vocabulary; declared logical relations are checked once both sides have a formula. One formula per title
   per file: a bare target reuses the title's formula, a different second formula
   is `formalization.formula-clash`.

4. **Fix the domain and identity.** Interpret all quantifiers as ranging over one
   and the same domain of discourse, and let proper names denote objects in it
   (Maxim 30). Make uniqueness and multiple-existence explicit with standard
   forms ("there is exactly one…", "there are at least two…") (Maxim 31).

5. **Repair quantifier scope.** A common failure: two existential premises do not
   guarantee a *single* witness for a universal subjunction's antecedent. Repair
   by asserting the antecedent conditions within the scope of one existential, or
   by naming the objects with proper names (the two repairs in ch.1 §1.4). Watch
   for scope errors that make an inference spuriously valid or invalid.

6. **Check.** Run `just formalization-lint ARG` (well-formed SMT-LIB, declarations) first, then `just formalization-validate ARG` (Z3-backed deductive validity and relevance). These verify a formula; it does not tell you how to write it — for SMT-LIB / Z3 syntax and
   semantics you are unsure of, request a docs lookup (**tool syntax**) via `research-assistant`
   rather than guessing.

## Notes

- Formalization frequently **exposes** a missing premise or an invalidity — that
  loops back to `revise-validity-relevance`, and possibly `refine-inference-tree`.
- Formalize at the exactness the spec asks for; not every argument in every
  project needs full SMT-LIB (`work/spec.md` → exactness/scale).

## Delegate when the method is in question

The choice of logical framework, a quantifier encoding, or a scope repair are
prime `research-assistant` questions (**tool syntax**/**background**: SMT-LIB / Z3 docs, logic literature). Verify
unfamiliar syntax and semantics before committing them, and flag the choice.

## Output

Edit the argument file under `work/reconstructions/arguments/`. Report back with:
the formalizations added, any scope/domain repair you made, any invalidity the
formalization exposed (for `revise-validity-relevance`), and the verbatim
`just formalization-lint` / `just formalization-validate` output.
