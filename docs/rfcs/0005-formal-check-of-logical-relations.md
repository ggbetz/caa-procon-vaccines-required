---
title: "RFC 0005: Formal check of declared logical relations"
status: implemented
owner: principal (template maintainer)
---

# RFC 0005: Formal Check of Declared Logical Relations

## Status

**Implemented (2026-10-08).** Aim and decisions set (§2, §4); open questions
resolved (§8); all changes of §7 in place, verified per §9. Supersedes the
grounding rules of RFC 0001 and its open item ("establishing
equivalence/contradiction from formalizations").

## Terms

| Term | File | Content |
|---|---|---|
| main file | `work/reconstructions/main.argdown` | `@include` lines only. Loading it gives the **merged model** of all files. |
| map file | `work/reconstructions/map.argdown` | Claims, argument gists, dialectical edges (mapper) |
| argument file | `work/reconstructions/arguments/*.argdown` | One argument's reconstruction (reconstructor). "B's argument file" is the one reconstructing `<B>`. |

## 1. Problem

Argument files and the map file declare logical relations between statements:

```argdown
(1) [P]: p.
  <+ [R]
----
(2) [Q]: q.
  >< [S]
```

| Check today | What it does with these relations |
|---|---|
| `formalization validate` | Nothing. Checks validity and relevance of inferences, one file at a time (every file except the main file). |
| `alignment validate` | Uses `><`, contrary and attack as labels to ground attacks (`grounding()` in `toolkit/src/alignment.ts`). Takes them from the merged model, wherever declared. |

No check verifies a declared relation against the formulas. An `[A] >< [B]`
in the map file alone grounds an attack between two reconstructions without
either argument file stating it.

## 2. Aim

1. **Formulas are checked within one file.** `formalization validate` checks
   properties of the formalized argumentation within a single argument file.
   Formalizations are consistent within an argument file and may differ across
   argument files. Statements in different files are linked by title only.
2. **Grounding relies on reconstructions.** A map edge is grounded when the
   relation it claims follows from the logical relations declared in argument
   files: for an edge with an argument end, those in the files of the arguments
   involved; for an edge between two claims, those in all argument files.
   Relations in the map file never count. Grounding never reads formulas: its
   results are the same whatever the formalizations.
3. **Declared relations are checked formally** wherever both sides carry a
   formula in the argument file: `><`, `->` and `+>` (and the reversed forms
   `<-`, `<+`).
4. **All declared relations are jointly coherent.** One global test, at title
   level, checks that the relations of all files together with all inferences
   can be true at once.
5. **Tool feedback says what to do.** Each result names the relation, the file
   and the fix (§6).

## 3. Facts that constrain the design

| Fact | Consequence |
|---|---|
| Formulas sit on PCS statements only (`[FORMAL-METADATA-PER-SENTENCE]`) | An inline relation target (`>< [S]`) has no formula unless the rule is extended (§5.2) |
| Argdown keeps `{…}` data on an inline target as that member's data (`statements[T].members[i]`, `role: "relation-statement"`, own `startLine`), in every indentation and for a bare `>< [T]` | §5.2 needs no parser change |
| `statements[T].data` is the last member's data; earlier members' data is overwritten | Formulas are read per member, never from `statements[T].data` |
| Argdown names statement relations `support` (`+>`), `attack` (`->`), `contradictory` (`><`), `undercut` (`_>`); `<+`, `<-` are stored with source and target swapped | Read here as entailment, contrary, contradictory; three query shapes (§5.3) |
| A relation's lines are in `relation.occurrences[*].startLine` | Results and cores cite file and line |
| `formalization validate` loads each argument file on its own | Relations written in an argument file are exactly the relations its per-file model contains |
| `formalization validate` also loads the map file | It carries no formulas; the relation check skips it (§5.1) |
| `alignment validate` loads the main file (merged model) | The merged model does not record in which file a relation was declared. Grounding reads the map file and argument files separately (§5.4). |
| Argdown normalizes `<A> -> <B>` to A's conclusion `-> <B>`, but only in a model that contains A's PCS | Loaded alone, the map file keeps `<A>` as an argument without PCS; local grounding resolves `<A>` to its conclusion from A's argument file |
| Untitled PCS statements are titled `Untitled N`, numbered per file | The same title in two files names two statements (§5.5) |
| Entailment and contrary are satisfied by making every statement false | At title level, only `><` and inferences can make the declared relations jointly unsatisfiable (§5.5) |
| `formalize: selected` (default) | Many statements stay unformalized; unformalized arguments are skipped and reported as `formalization.skipped` |

## 4. Decisions

| Id | Decision | Rejected alternatives |
|---|---|---|
| D1 | Formal checks per argument file (Aim 1) | Shared vocabulary file with bridging axioms; equivalence of same-title formulas across argument files |
| D2 | Inline relation targets in argument files may carry `formula` / `declarations`, in that argument file's vocabulary | Check only relations between two PCS members of one argument file (misses every cross-argument relation) |
| D3 | Grounding counts relations declared in an argument file of an argument in the edge; for an edge between two claims, in any argument file (§5.4; revised 2026-10-08) | Count relations anywhere (status quo); require one specific argument file |
| D4 | Relations in the map file are edges like any other: they are grounded, and never count as a base (revised 2026-10-08) | Forbid statement relations in the map file; map relations ground nothing and edges between two claims stay unchecked (until 2026-10-08) |
| D5 | Grounding stays label-based; `formalization validate` checks the same relations formally. A relation that fails Z3 still grounds at label level. | Grounding requires a passing formal check |
| D6 | `><` means exclusive or (exactly one true); one query, plus a follow-up query on failure for the message | Check "not both true" only |
| D7 | `->` (contrary) and `+>` (entailment), and their reversed forms, are checked too, and are grounding bases | `><` only |
| D8 | A failed relation is an `error` | `warning` (justified only with vocabulary shared across argument files) |
| D9 | Global test at title level: one atom per statement title, constraints from all declared relations (all files, incl. the map file) and all inferences; inconsistency is an `error`, a statement that is logically true or false given the constraints a `warning` | Global test over formulas (needs a shared vocabulary, conflicts with D1); relations only, without inferences (rarely fires) |
| D10 | The global test runs in `reconstruction validate` without ARG, after the per-file checks; with ARG only the per-file checks run. It uses no formulas, so it belongs with the reconstructions, not the formalization. It reaches the reconstructor, review-lead and `all validate`, not the mapper. | `formalization validate` (ties coherence to formalization); own command `relations validate`; `alignment validate` (would gain a Z3 dependency); global test in the mapper's recipes |
| D11 | One formula per title per argument file. A bare target uses the formula its title carries elsewhere in the file; a second, different formula is an `error` (`formalization.formula-clash`) | Formula per occurrence |
| D12 | A relation with a side without formula is not checked: one `relation-unchecked` `info` per formalized argument file, with the count. Declaring a relation never requires formalizing it. | `warning` per relation (pushes formalization into grounding); `error` under `formalize: all` |
| D13 | Edges from an argument to a claim are grounded like edges into an argument (§5.4) | Leave them unchecked |
| D14 | Minimal unsat cores from Z3 (`:smt.core.minimize`); all queries of the global test in one Z3 call | Core minimization in the toolkit |
| D15 | Grounding, coherence and formalization are separate checks, each in its own milestone of the plan template: grounding (`alignment validate`) and coherence (`reconstruction validate`) with the first reconstructions (M3), formal checks (`formalization validate`) in a formalization milestone (M4). Only the formal checks read formulas. A formalized relation that fails Z3 still grounds. | One milestone for reconstructions, grounding and formalization |
| D16 | An edge is grounded iff its relation follows, by Z3 at title level, from the declared relations of its base files; chains count. Inferences do not count. `alignment validate` needs Z3. | Direct declaration only (until 2026-10-08); composition rules in the toolkit; inferences count too |
| D17 | While the relations declared in argument files are inconsistent or force a statement true or false, no edge is checked: one `alignment.grounding-skipped` `info` names the defect | Check per edge whether its ends can be true |

D7 widens the grounding definition: support may rest on entailment, attack on
contrariety (§5.4).

## 5. Specification

### 5.1 Which relations

| Relation | Formal check per file (§5.3) | Grounding base (§5.4) | Global test (§5.5) |
|---|---|---|---|
| Statement → statement in an argument file | Yes, if both sides have a formula in that argument file | Yes, under D3 | Yes |
| Statement → statement in the map file | No | No | Yes |
| Any relation with an argument node | No (dialectical edge) | It is the edge being grounded | No |
| Undercut `_>` | No | No (counted as unchecked, as today) | No |

Relations inside one PCS (e.g. between a premise and the conclusion) are
checked like any other. `[P] <+ [R]` is the relation `R +> P`; `[P] <- [R]`
is `R -> P`.

### 5.2 Formalizing relation targets

`[FORMAL-METADATA-PER-SENTENCE]` extends to inline relation targets in
argument files:

```argdown
<B>

(1) [M]: m.
  {formula: "m", declarations: {"(declare-const m Bool)": "m"}}
(2) [Q]: q.
  {formula: "q", declarations: {"(declare-const q Bool)": "q"}}
  >< [NotQ]: not q.
     {formula: "(not q)"}
----
(3) [R]: r.
```

- The formula restates the target in this argument file's vocabulary. It may
  differ from the formula the target carries in its own argument file.
- One formula per title per argument file (D11). A target whose title already
  has a formula in the file needs none; a second, different formula is
  `formalization.formula-clash`.
- Declarations follow the existing rule: once per argument file, at first
  occurrence.

### 5.3 Formal check

Per relation with formulas `A` (source) and `B` (target), declarations of the
argument file:

| Relation | Holds if unsat | On sat |
|---|---|---|
| `A >< B` | `(or (and A B) (and (not A) (not B)))` | Follow-up `(and A B)`: unsat → "only contrary holds: use `->`"; sat → "compatible" |
| `A -> B` | `(and A B)` | "compatible" |
| `A +> B` | `(and A (not B))` | "A does not entail B" |

| Outcome | Result id | Severity |
|---|---|---|
| unsat | – | pass |
| sat | `formalization.relation-fails` | `error` |
| unknown / timeout | `formalization.relation-unknown` | `warning` |
| a side without formula, argument formalized | `formalization.relation-unchecked`, one per file, with the count | `info` |
| two different formulas for one title in the file | `formalization.formula-clash` | `error` |

Unformalized arguments under `formalize: selected` are skipped as today
(`formalization.skipped`); their relations yield no `relation-unchecked`.

### 5.4 Grounding

Normative wording: `argdown-reconstruction.md [RECON-GROUNDING-RELATIONS]`.

**Edge between arguments** `<A>` → `<B>`, both reconstructed. `C` := A's
conclusion. **Base files:** the argument files of A and B, and of each argument
whose conclusion is C.

| Edge | Grounded if it follows from the base that, for some premise P of B |
|---|---|
| support | C entails P (C is P, same title, needs no declaration) |
| attack | C and P are not both true |

**Edges with a claim.** The claim takes the place of C (`[S]` → `<B>`) or of P
(`<A>` → `[S]`, D13). **Edge between two claims** `[S]` → `[T]`: S takes the
place of C, T of P, `><` also checked (exactly one true); base files: all
argument files.

**Encoding** (D16). One Boolean atom per title (untitled statements per file),
one selector per argument file; each declared relation is asserted under its
file's selector (`+>` implication, `><` XOR, `->` not both). An edge follows
if assuming the base selectors, the source and the negated target (support),
or source and target (attack), is unsat. All queries in one Z3 call.

**Gate** (D17). Assuming all selectors: unsat → inconsistent; an atom whose
assumption (or its negation) is unsat → forced. Either way no edge is checked.

| Situation | Result id | Severity | Message adds |
|---|---|---|---|
| Does not follow from the base | `alignment.ungrounded` | `error` | Files searched |
| Follows only with relations from other argument files | `alignment.ungrounded` | `error` | "it follows with `[S] >< [P]` (file:line): declare it in the argument file of <B> or <A>" |
| Follows for an intermediate conclusion | `alignment.ungrounded` | `error` | "split <X> after [I]" |
| Declared relations inconsistent or forcing a statement | `alignment.grounding-skipped` | `info` | The relations involved |
| Unreconstructed argument, undercut | `alignment.relations-unchecked` | `info` | unchanged |

### 5.5 Global test

Built from the map file and all argument files, each loaded on its own, so
every constraint keeps its file and line. One Boolean atom per statement
title; formulas are not used. Untitled statements (`Untitled N`) get one atom
per file.

| Source | Constraint |
|---|---|
| `A >< B` | `(xor a b)` |
| `A -> B` | `(not (and a b))` |
| `A +> B` | `(=> a b)` |
| Inference in a PCS, premises `p1 … pn` (its `from`) to conclusion `c` | `(=> (and p1 … pn) c)` |

All reconstructed arguments contribute their inferences, formalized or not.
An inference without `from` contributes nothing (`reconstruction validate`
reports it).

| Check | Holds if | Result id | Severity |
|---|---|---|---|
| Coherence | Conjunction of all constraints is sat | `reconstruction.relations-inconsistent`, listing a minimal unsat core: the relations and inferences involved, with file and line | `error` |
| No logically true or false statements | For every atom, both `a` and `(not a)` are sat with the constraints | `reconstruction.statement-forced`: "[S] is logically false (true) given the declared relations and inferences", with the core of the failing query | `warning` |

Each constraint is a named assertion; Z3 minimizes the cores
(`:smt.core.minimize true`). The statement checks are `check-sat-assuming`
queries in the same Z3 call (D14).

Examples:

| Declarations | Result |
|---|---|
| `A >< B`, `B >< C`, `C >< A` | inconsistent |
| `A +> B`, `A +> C`, `B >< C` | `[A]` logically false |
| `A >< B`, `A +> B`, `B +> A` | inconsistent |
| Inference from `[P]` to `[C]`, and `C >< P` | `[P]` logically false, `[C]` logically true |

The check for logically true or false statements is skipped when coherence
fails (every statement would be both).

## 6. Feedback and fixes

| Result | Owner | Fix |
|---|---|---|
| `relation-fails`, `><`, "use `->`" | reconstructor | Change to `->`; grounding of attacks is unaffected |
| `relation-fails`, other | reconstructor | Correct a formula, or remove the relation if it does not hold |
| `relation-unknown` | reconstructor | Simplify the formulas (quantifiers, sorts) |
| `relation-unchecked` | – | None; formalize the target inline in the formalization pass if the relation should be checked |
| `formula-clash` | reconstructor | Keep one formula per title in the file; drop the inline one or align it |
| `ungrounded`, "it follows with …" | reconstructor (requested via project-manager) | Declare the named relations in the named argument file, if they hold |
| `ungrounded`, no hint | mapper or reconstructor | Mapper revises the edge, or reconstructor declares a relation that holds. Never add a relation only to pass the check. |
| `relations-inconsistent` | owners of the files in the core (via project-manager) | At least one relation or inference in the core is wrong; correct or remove it. Often a `><` that should be `->`. |
| `statement-forced` | owners of the files in the core | Check whether the statement really is logically false (true). If not, correct a relation in the core. |
| `grounding-skipped` | reconstructor | Fix the named relations (as `relations-inconsistent`, `statement-forced`) |

## 7. Changes

| Area | Files | Change |
|---|---|---|
| Toolkit | `toolkit/src/lib/z3-service.ts` | Named assertions, minimal unsat cores, `check-sat-assuming` queries in one call |
| Toolkit | `toolkit/src/reconstruction.ts`, `toolkit/argdown-plugins/` | Relation step in `formalization validate`; formulas per member, incl. inline targets; `formula-clash` |
| Toolkit | `toolkit/src/alignment.ts` | `grounding()` per §5.4: local per edge, resolves `<A>` to its conclusion, entailment for support, edges from an argument to a claim, hint for a base only in the map file |
| Toolkit | `toolkit/src/reconstruction.ts`, `toolkit/src/relations.ts` | Global test (§5.5) in `reconstruction validate` without ARG |
| Schema | `method/schemas/argdown.cue` | Metadata on relation targets |
| Tests | `toolkit/tests/`, fixtures | Split `dialectics/grounding.argdown` into main, map and argument files, incl. a base only in the map file and an edge from an argument to a claim; `logic/` fixtures for each row of §5.3; global-test fixtures per §5.5 examples |
| Docs | `justfile`, `docs/recipes.md` | Recipe help: `reconstruction-validate` "inference trees; without ARG also coherence of declared relations and inferences"; `formalization-validate` "validity, relevance and declared relations between formalized statements" |
| Template | `method/templates/plan.md` | Milestones M3 (1–3 reconstructions, grounded, no formalization), M4 (formalization of key arguments), M5–M7 (coverage, consolidation, RRS) |
| Guidelines | `argdown-reconstruction.md` | Extend `[FORMAL-METADATA-PER-SENTENCE]`; new rule for inline grounding relations; `><` vs `->` |
| Guidelines | `argdown-mapping.md` | Relations in the map file ground nothing |
| Guidelines | `framework_of_reference/Section-IV_E_ALIGNMENT.md` | E.2: support by identity or entailment, attack by contradiction or contrariety |
| Skills | `reconcile-relations`, `check-dialectical-function` | Widened definitions; drop "no validator grounds"; §6 routes |
| Skills | `formalize-smtlib`, `validate-inferences`, `revise-validity-relevance` | Formalize inline targets; new result ids and fixes, incl. §5.5 |
| Skills | `validate-alignment`, `align-map`, `align-reconstruction` | Grounding rule and the hint for a base only in the map file |
| Agents | `agents/` (reconstructor, mapper, review-lead), then `make -C adapters/opencode-v2 generate` | Inline relations in argument files owned by the reconstructor; relations in the map file ground nothing |
| Example | `method/examples/censorship/` | Must still pass `all-validate`. Reference relation: in the Freedom of Speech argument file, `(4) -> [Censorship]` becomes `>< [Censorship]` with `{formula: "(not cens_wrong)"}` |

## 8. Resolved questions

| Question | Resolution |
|---|---|
| Q1 — Same title twice in one argument file | D11 |
| Q2 — Coverage under `formalize: all` | D12: `relation-unchecked` is an `info`; formalizing relations stays optional |
| Q3 — Argdown keeps `{…}` on inline targets? | Yes, per member (§3) |
| Q4 — Unsat cores | D14: Z3 core minimization |
| Q5 — Who runs the global test | D10: reconstructor, review-lead, `all validate`; not the mapper |
| Q6 — Censorship grounding relies on map-only relations? | No. Its only edge into a reconstructed argument is grounded by premise identity; its two edges from an argument to a claim are declared in the arguments' own files. |

## 9. Verify

- Censorship example passes `just all-validate`.
- Fixtures: `><` XOR → pass; contrary-only `><` → `relation-fails` with "use
  `->`"; `->` sat → fail; `+>` not entailed → fail; reversed forms `<+`, `<-`;
  one side unformalized → one `relation-unchecked` info; bare target reuses the title's
  formula → pass; two formulas for one title → `formula-clash`.
- Grounding fixtures: base in B's argument file → pass; base in A's argument
  file → pass; base only in the map file → `ungrounded` with hint; support via `S +> P` → pass;
  `<A> -> <B>` with `A`'s conclusion `>< P` declared in A's argument file → pass;
  `<A> -> [S]` with `C -> S` in A's argument file → pass, without → `ungrounded`;
  same results with and without formulas.
- Global-test fixtures: each example of §5.5; untitled statements in two files
  stay distinct; censorship example coherent.

## 10. Decision log

| Date | Decision |
|---|---|
| 2026-10-06 | Redrafted: formal scope per argument file, inline relation targets formalized, grounding only from argument files, relations in the map file ground nothing, `><` as XOR, `->` and `+>` checked and grounding bases, failures are errors (D1–D8). |
| 2026-10-06 | Grounding is local per edge. Added a global coherence test at title level over all declared relations and inferences, in `formalization validate` without ARG (D9, D10). |
| 2026-10-07 | Accepted. Q1–Q6 resolved (§8); one formula per title per file (D11), `relation-unchecked` a per-relation warning (D12), edges from an argument to a claim grounded (D13), Z3 cores (D14), per-file atoms for untitled statements. |
| 2026-10-07 | Un-bundled after a live test: grounding independent of formulas, global test in `reconstruction validate` (D10 revised), unchecked relations an `info` (D12 revised), separate milestones for grounding and formalization (D15). |
| 2026-10-08 | Grounding by entailment: an edge is grounded iff its relation follows (Z3, title level) from the declared relations of its base; chains count, inferences do not (D16). Edges between two claims are grounded against all argument files; relations in the map file are edges, not bases (D3, D4 revised). Grounding is skipped while the declared relations are inconsistent or force a statement (D17). |
| 2026-10-08 | Implemented (PR #26): per-file formal check, grounding by entailment, global test; toolkit tests and censorship example pass. |
