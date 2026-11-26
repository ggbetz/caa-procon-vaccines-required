---
title: "RFC 0001: Dialectics validation tooling"
status: superseded by RFC 0005
owner: governance-steward
---

# RFC 0001: Dialectics Validation Tooling

## Status

**Superseded by RFC 0005 (2026-10-08).** `alignment validate` grounds an edge
iff its relation follows, by Z3 at title level, from the logical relations
declared in the argument files involved; relations in the map file ground
nothing. `formalization validate` checks declared relations against the
formulas within each argument file, so no shared cross-argument vocabulary is
needed. Not checked: whether every declared relation has a matching map edge.
See RFC 0005 §5.

*Status until 2026-10-08:* **Partially implemented (2026-10-05).** The label-based checks are part of
`caa alignment validate` (RFC 0004, Phase 2), following Argdown's normalization
of relations of reconstructed arguments: a statement → reconstructed-argument
support must come from one of its premises, an attack from a statement declared
incompatible (`><`, contrary, attack) with one of them; statement → statement
relations count as declared logical relations; relations involving
unreconstructed arguments and undercuts are reported as unchecked (`info`).
Still open: establishing equivalence/contradiction from formalizations (needs a
shared cross-argument vocabulary or bridging axioms — e.g. `cens_wrong` vs
`cens_not_wrong` below are unrelated constants for Z3; see RFC 0005), and the
"only if" direction of the rules below.

*Original status:* **Draft — tooling not yet implemented.** This document was formerly the
`validate-dialectics` skill. It was demoted to a design document because a
skill must be an executable procedure; agents invoking it received a
conceptual outline instead of a check. Once the tooling described here
exists, reintroduce a `validate-dialectics` skill that runs it.

## Goal

Mechanically check whether the dialectical relations in Argdown maps
(support, attack, rebuttal, undercut, ...) are grounded in the
corresponding logical reconstructions.

## Planned checks

- Check that each dialectical edge (support/attack) between two nodes
  in the map is grounded in a corresponding logical relation between
  component propositions of the two nodes involved.
- Ensure that:
  - Argument `<A>` supports argument `<B>` if, and only if, A's conclusion
    is equivalent with one of B's premises.
  - Argument `<A>` attacks argument `<B>` if, and only if, A's conclusion
    contradicts one of B's premises.
  - Argument `<A>` supports claim `[C]` if, and only if, A's conclusion
    is equivalent with C.
  - Argument `<A>` attacks claim `[C]` if, and only if, A's conclusion
    contradicts C.
  - Claim `[C]` supports argument `<B>` if, and only if, C is equivalent
    with one of B's premises.
  - Claim `[C]` attacks argument `<B>` if, and only if, C contradicts one
    of B's premises.
- Cross-reference with `validate-inferences` for formal validity and
  `validate-alignment` for label/ID consistency across components.

Equivalence and contradiction between propositions can be established
mechanically where formalizations exist (SMT check on `formula` metadata;
e.g. the cross-argument contradiction between `cens_wrong` and
`cens_not_wrong` in `resources/examples/censorship/` is exactly the kind
of relation this tooling must resolve), and via shared claim labels
(`[C]` reused as premise/conclusion) otherwise.

## Schematic Illustration: Grounding Dialectical in Logical Relations

```argdown
// Map
[C1]: claim 1
  <+ <A1>
    <+ <A2>
    <- <A3>
  <- <A4>
    <+ [C2]: claim 2
    <- [C3]: claim 3


// Reconstruction that grounds map:

<A1>

(1) [P1]: premise 1
(2) [P2]: premise 2
//  ...
-----
(3) [C1]: claim 1


<A2> // backs premise 1 in @<A1> and thus grounds first support edge

(1) some premise
//  ...
-----
(2) [P1]


<A3> // refutes premise 2 in @<A1> and thus grounds first attack edge

(1) some premise
//  ...
-----
(2) not premise 2
  >< [P2]


<A4> // refutes claim 1, building on claim 2 and negation of claim 3

(1) [C2]: claim 2
(2) not claim 3
  >< [C3]
//  ...
-----
(3) not claim 1
  >< [C1]
```
