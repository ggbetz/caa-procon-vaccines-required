---
name: differentiate-theses
description: Differentiate and sharpen the central theses / claim nodes of an argument map (work/reconstructions/map.argdown) — turn a topic label into truth-apt claims, positivize negations, disambiguate and grade them by strength, record their inferential relations, and stipulate a central thesis as a revisable interpretive hypothesis. Use when the map's central claims are vague, ambiguous, or missing, or when downstream reconstruction reveals the thesis was underspecified.
---

# Differentiating the Central Theses

You edit the **Central Claims** of `work/reconstructions/map.argdown`: the
`[Claim]` nodes the whole debate is organised around. This is the single
highest-leverage mapping operation — every support/attack edge points, directly
or indirectly, at one of these theses, so an ambiguous or ill-formed thesis
quietly corrupts the entire map.

A *thesis* is a claim node the debate argues **for or against**. The job of this
operation is to take the debate's guiding idea — often first coined as a working
central thesis in `work/synopsis.md` (via `draft-synopsis`) — and make it a set
of precise, truth-apt, disambiguated `[Claim]` nodes, then **stipulate** which
of them the reconstruction treats as central.

This is *not* argument mapping (drawing gists and edges) and *not* wording polish
of arbitrary nodes — it is specifically the analysis and refinement of the
theses. Keep it to the Central Claims section.

## What good looks like

- Every central node is a **single, truth-apt sentence**, not a topic
  catchphrase — see `[CLAIM-SINGLE-SENTENCE]` (`argdown-core.md`).
- Negations are **positivized** where possible (assert `p`, not "it is not the
  case that not-`p`").
- Genuine **ambiguities and strength differences** in the guiding idea are made
  explicit as distinct, side-by-side claim nodes rather than papered over —
  this is Maxim 3 (`rulebook.md`) applied to theses.
- The **inferential relations among the theses** (implication, contrariety,
  contradiction) are recorded where they are not trivially derivable.
- One (or a small, inferentially related set) of these is **stipulated as the
  central thesis**, explicitly marked as a revisable interpretive hypothesis,
  with the stipulation's ground (exegetical or systematic) recorded.

## The differentiation moves

Apply these to the guiding idea. They are ordered, but you will loop back as
later moves expose earlier imprecision.

1. **Truth-apt or catchphrase?** A topic label ("State censorship", "Drug
   policy") is not a statement — nothing can support or attack it. If the
   central node is a catchphrase, replace it with the truth-apt claim the
   reasons actually bear on. Derive candidate theses *from the reasons*: read
   what the pro/con arguments assert or deny, and record which reasons point to
   each candidate (a `/* Cf. <Reason> */` comment preserves the provenance).

2. **Positivize.** Prefer a non-negated statement as a thesis — it is more
   transparent. `[X]: It is not the case that censorship is wrong` becomes
   `[X]: Censorship is not fundamentally wrong`, or, better, the positive claim
   the debate actually turns on.

3. **Make implicit qualifications explicit.** Surface suppressed restrictions:
   *whose* action, *which* domain, *what* modality. "We need censorship"
   sharpens to "In some cases, state censorship is **obligatory**."

4. **Disambiguate — the distinctness test.** When a key term carries several
   readings, split the thesis by reading. Confirm two readings are genuinely
   distinct with the **distinctness test**: *find a case that falls under one
   reading but not the other*. If you can, they are different concepts and
   deserve separate, indexed nodes (`[Legalisation-1]`, `[Legalisation-2]`); if
   you cannot, it is one thesis.

5. **Grade by strength / modality.** Distinguish variants that differ in logical
   strength or modal force — moral vs. legal, "may be weighed against" vs. "any
   violation is wrong", "should" vs. "must". Place them side by side (Maxim 3).

6. **Relate the theses.** The differentiated theses stand in logical-conceptual
   relations. Record them as edges among the claim nodes — but **only where they
   are not trivially derivable** from ones already noted. Typical relations:
   implication (`+>` / `<+`), contrariety and contradiction (`->` / `<-`). To
   see a relation clearly, it often helps to paraphrase the theses so their
   logical-semantic form is transparent (subject–predicate, quantifier, modal)
   before deciding how they connect.

7. **Stipulate the central thesis — as a hypothesis.** You cannot carry every
   differentiation into one analysis. Deliberately **stipulate** which thesis
   (or small, inferentially linked set) is central. The choice rests on:
   - *exegetical* grounds — the reading under which the corpus's arguments hang
     together most coherently; and/or
   - *systematic* grounds — a question brought to the text from outside.

   Treat the stipulation as an **interpretive hypothesis**: it frames the
   reconstruction provisionally; it is *confirmed* if the arguments relate
   coherently to it and *questioned* if important passages do not. Be ready to
   adjust the central theses, or discard the hypothesis and restart from a
   different thesis. Once stipulated, you may drop the disambiguating index and
   refer to the plain label while the hypothesis holds.

## Procedure

1. **Locate the guiding idea.** Read the current Central Claims in
   `map.argdown` and the working central thesis in `work/synopsis.md`. Note the
   reasons (argument gists) already on the map — the theses must be what those
   reasons bear on.
2. **Run the differentiation moves (1–7 above)**, working in the Central Claims
   section. Place candidate and variant theses **side by side** so you can
   compare and comment on them (Maxim 3) — this exploration is the point, not a
   detour.
3. **Comment as you go.** Attach a short `/* … */` note to a node recording an
   ambiguity you resolved, a distinctness-test case, or why a variant was
   rejected. Interpretive decisions must stay traceable and revisable. Keep a
   note only while it is open or relevant; remove it once it is outdated or
   superseded (`invariants.md` [LEAN-COMMENTS]).
4. **Stipulate and prune.** Fix the central thesis/theses (move 7). Remove
   variant nodes that the stipulation discards; state the discarded readings
   and the ground of the stipulation in one short comment, so the decision can
   be revisited. Do not leave the map cluttered with unstipulated variants.
5. **Validate.** Load the `validate-argdown` skill and run `just map-lint` and
   `just map-validate`. Central claims must remain single truth-apt sentences and
   the file must still compile.

## House integration

- **Labels are alignment currency.** Central-thesis labels are shared across the
  synopsis, the annotations, and the reconstructions. Renaming or splitting a
  thesis changes that vocabulary. Keep labels stable where you can; when a
  differentiation *forces* a vocabulary change, reconcile the side you own
  (`map.argdown`) yourself, and route every needed edit to a sibling artifact
  (synopsis, annotations) as a change request through the project-manager
  (`invariants.md §3`). Never edit across the ownership boundary.
- **Provisionality is explicit**, exactly as in the synopsis: mark the stipulated
  thesis as a working hypothesis, not a settled result.
- **Neutral, non-evaluative wording** — describe the thesis, do not endorse or
  criticise it.
- **Claim nodes only.** This operation touches `[Claim]` nodes. Do not put
  reasoning into them (`[CLAIM-SINGLE-SENTENCE]`, `[MAP-ONE-ARGUMENT-PER-NODE]`);
  reasons belong in `<Argument>` gists, a different operation.

## Delegate when the method is in question

Differentiating theses is high-judgment interpretive work. When a call is
genuinely underdetermined — whether two readings are distinct, which thesis
gives the most coherent reading, how to render a modality — consult
`research-assistant` (**method**) to check the framework of reference and the
argumentation-theory literature before settling it by intuition, rather than
guessing. Flag the decision and its alternatives in your report.

## Output

Edit `work/reconstructions/map.argdown` (Central Claims section). Report back
with: the differentiated theses, the stipulated central thesis and the ground
(exegetical / systematic) for choosing it, any vocabulary changes that other
roles must mirror (for the project-manager to route), the open interpretive
questions you are leaving, and the verbatim output of `just map-lint` and
`just map-validate`.
