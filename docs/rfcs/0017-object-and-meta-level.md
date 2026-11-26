---
title: "RFC 0017: Object and meta level"
status: implemented
owner: principal (template maintainer)
---

# RFC 0017: Object and Meta Level

## Status

**Implemented (2026-11-24).** Questions resolved in §7. Not yet run: the e2e comparison of §6.

## Terms

| Term | Meaning |
|---|---|
| object level | Everything else: statements about the issue itself: policy options, empirical facts, observations, goals, side-effects, etc. The level is relative to the issue (D2) |
| meta level | Statements and arguments that refer explicitly to statements, arguments or speakers of the debate: normative-doxastic statements about a statement p ("it is reasonable to assume p", "H is the best explanation of E"), and verdicts about arguments ("the Slippery Slope argument rests on an unwarranted premise", "X is unconvincing") |
| meta node | A claim or argument node whose content is on the meta level |
| reference | Naming another claim or argument in a node's text: "the Research First Argument", "this objection to …" |
| recast | Turning a meta-level consideration into object-level nodes and edges that say the same thing |

## Method basis

Betz, *Argumentationsanalyse*, ch. 2 (`misc/textbook/kapitel02.md`):

| Lines | Point |
|---|---|
| L929–934 | Object level: arguments in which p is premise or conclusion. Meta level: arguments for and against normative-doxastic statements about p. Two maps, possibly unconnected; the evaluation takes both into account |
| L516–524, L802–807 | Objections and rebuttals are stated on the object level and linked by edges; a refutation negates the content ("Es ist falsch, dass kein Tier sprechen kann") |
| L352, L529 | Sub-debates attach to premises; edges sketched against whole arguments are re-pointed later |
| L533, L595 | Dialectical development: objection and rebuttal can be folded into one argument (with Betz 2010, pp. 186f.) |
| L904, L1003–1005 | An object-level reconstruction with a default-principle premise stands in for the meta-level reasoning |
| L938, L993 | Two-level analysis: "confirms" is read off the inferential network, it is not a node |
| L142, L153ff. | Function labels ("Einwand … gegen …") belong to the outline, not to node texts |
| L414, L420 | Statements without argumentative function may be left out; leaving out is a revisable interpretive decision |

Scope: the textbook's meta level is epistemic (what it is rational to
believe about p). This RFC also covers verdicts about arguments, which the
textbook never puts in a map.

## 1. Problem

The method does not distinguish object from meta level. Agents move between
them without noticing.

- `method/`, the skills and the roles never mention the distinction.
  `[MAP-ONE-ARGUMENT-PER-NODE]` and `refine-node-wording` say what a gist
  must show, not what it must leave out.
- E2E run `e2e-20261123-1042`, `map.argdown`: 23 of 69 argument gists contain
  "argument". Most of these name another argument. In all, about 25–30 of the
  69 refer to other arguments.

| Node | Content | Recast |
|---|---|---|
| `[Arm the Future Argument is Not Decisive]` | Pure verdict; several arguments support it | Attacks on the AFA premises those arguments target |
| `<Against Research-Deployment Separation>` | "…cannot be limited to research in the way the Research First Argument suggests" | Attack on the premise "research can be separated from deployment" |
| `<Profound Skepticism>` | Premises (4), (5) are about the AFA's "exclusive focus" | Attack on the AFA premise that research is the best aid to future people |
| `<Survival Evasion of Responsibility>` | "The Survival Argument … ignores this" | "Devoting ourselves to this strategy is an evasion of responsibility", attacking the Survival Argument's premises |
| `<Hubris and Blindness>` | What climate scientists "commonly imply" | None needed: object level where the issue is the discourse (D2) |

What this costs:

- **Double counting.** A meta node and the object-level attack it summarizes
  both enter the map. The same criticism counts twice.
- **Evaluation in the map.** "Not decisive", "unconvincing" are verdicts. The
  map shows the debate; the assessment of it belongs in the review.
- **Hidden reasons.** A meta claim names a flaw. The object-level attack
  states the reasons and can itself be attacked.
- **Hubs.** Verdict nodes collect support from unrelated arguments and hide
  which premise each one targets.

## 2. Decision

### D1 Object level by default

Reconstruct criticism of an argument on the object level: as an attack on
the premise it denies (`-> [Premise]`), or as an undercut on the inference it
targets (`<_`). The dialectical relation carries "this argument is
criticised"; the nodes carry only what is said about the issue.

- Dialectical development is a second recast: an objection the author
  concedes becomes a qualification in a premise of the target ("Abgesehen von
  mathematischen Einsichten", kapitel02 L533–543).

### D2 Meta nodes only when irreducible

A meta node is allowed only when no recast says the same. Typical cases:

| Case | Example |
|---|---|
| Normative-doxastic and evidential claims about a statement | "It is reasonable to assume p", "H is the best explanation of E", "E confirms H" |
| Charges about the argumentation as a whole | Inconsistency, circularity, equivocation, begging the question |
| Burden of proof, procedure | "The proponents have to show …" |
| Claims about speakers and sources, as reasons for or against their statements | Reliability, expertise, ad hominem |

A meta node carries a short comment saying why it cannot be recast
(`invariants.md` [LEAN-COMMENTS]).

- Normative-doxastic claims often have an object-level stand-in: a premise
  with a default principle ("if H is the best explanation of E, H is true")
  turns the meta reasoning into an object-level argument (kapitel02 L904,
  L1003). Prefer the stand-in where it is faithful.
- Meta-level arguments may form their own part of the map, unconnected to
  the object-level part (kapitel02 L929–934).

**The level is relative to the issue.** Where the issue is itself about
documents, speakers or a discourse, claims about them are on the object
level of that issue, not meta nodes: "the DOE roadmap redefined
geoengineering", "climate scientists commonly imply that …", in a debate
about how geoengineering is framed. Such a claim is a meta node only where it
serves as a reason for or against another statement of the debate (the
source is unreliable, so its claim is doubtful).

### D3 No references in node texts

Follows from the definition: a reference makes a node meta, even in an
otherwise object-level text. D3 states it as its own decision because it is
the most frequent case (§1). Gists, claim texts, premises and conclusions say
what they say about the issue. They do not name or describe other claims or
arguments ("the X
argument", "this objection", "contrary to …"). Which node supports or
attacks which is read from the dialectical relations; function labels
("objection to …") belong to the outline in the synopsis (kapitel02 L142).
Exceptions:

- a meta node (D2), whose content is the reference;
- a mention (`@[…]`) of the argument's own premise or conclusion, which
  reuses its content (`argdown-mapping.md` reference gists). A mention of any
  other node is a reference.

### D4 Meta-level source text

Where the source itself argues on the meta level ("the Arm the Future
Argument is not decisive"):

- **Annotations** mark the span as it stands (they follow the text).
- **Map and reconstructions** recast the reasons the text gives (D1). The
  verdict itself adds nothing once its reasons are recast.
- **Alignment.** The span links to the object-level nodes that carry its
  reasons.
- A verdict with no reasons is not an argument (D6).

### D5 The analyst's verdicts are not nodes

The analyst's own assessments (plausibility, strength, fallacies found)
belong to reconstruction judgments and reviews, never to the map as nodes.
Likewise the analyst's finding that E confirms H is read off the inferential
network, not drawn as a node (kapitel02 L938, L993).

### D6 Verdicts without reasons are not arguments

"The Arm the Future Argument is not decisive", "this objection fails":
without reasons, such a sentence is a verdict, not a reasoning episode.

- **Annotations.** A span with a verdict is an argument only if it also
  gives reasons for the verdict. By default, a bare verdict is not marked at
  all: neither as an argument nor as a claim. It stays in its section,
  unmarked.
- **Map and reconstructions.** By default, a bare verdict is no node at all:
  neither argument nor claim, nor a premise or conclusion. Reasons the text
  gives for it elsewhere are recast as attacks on the target's premises or
  inferences (D1); the verdict drops out. Example: `[AFA is Not Decisive]`
  goes, and the arguments that supported it attack the AFA premises they
  target.
- A deviation from the default (a verdict the CAA cannot do without, for
  example a main thesis that is itself a verdict) is a meta node under D2,
  with its comment.
- Leaving a verdict unmarked is an interpretive decision and can be revised
  (kapitel02 L420).

## 3. Example

Before, mixed:

```argdown
<Slippery Slope>: Because legalizing soft drugs leads step by step to legalizing every drug, we must not legalize soft drugs.

[Unwarranted premise]: The Slippery Slope argument rests on an unwarranted empirical premise.

<Slippery slope unconvincing>: Because @[Unwarranted premise], the slippery slope argument is unconvincing.
  -> <Slippery Slope>
```

After, object level:

```argdown
<Slippery Slope>
(1) [Legalization spiral]: If soft drugs are legalized, every drug will be legalized in the end.
(2) ...
----
(3) We must not legalize soft drugs.

<No spiral>
(1) Institutional brakes stop the legalization of harder drugs.
(2) ...
----
(3) It is not the case that every drug will be legalized in the end once soft drugs are.
  >< [Legalization spiral]
```

`[Unwarranted premise]` and `<Slippery slope unconvincing>` disappear: the
contradiction with `[Legalization spiral]` says what they said, together with
the reasons.

## 4. Changes

The rules live in two places. Everything else points to them by rule ID.

**Rules**

| File | Rule | Content |
|---|---|---|
| `method/guidelines/argdown-core.md` | `[CORE-OBJECT-LEVEL]` | D1, D2 (with "the level is relative to the issue"), D3 (with the mention exception), D5; good/bad examples from §3 |
| | `[CORE-NO-BARE-VERDICTS]` | D6 for map and reconstructions |
| `method/guidelines/annotation.md` §6.1 | *Argument* definition | An argument gives reasons; a bare verdict is marked neither as argument nor as claim (D6); meta-level spans are marked as they stand and aligned to the object-level nodes (D4) |

**Pointers**, one line each, where an agent makes the decision:

| File | Points to |
|---|---|
| `harness/skills/mark-argumentation/SKILL.md` | `annotation.md` §6.1 |
| `harness/skills/sketch-argument-map/SKILL.md` | `[CORE-OBJECT-LEVEL]` |
| `harness/skills/refine-node-wording/SKILL.md` | `[CORE-OBJECT-LEVEL]` (references in gists and claims) |
| `harness/skills/reconstruct-first-pcs/SKILL.md` | `[CORE-OBJECT-LEVEL]` |
| `method/guidelines/review.md` §3 | New flaw **Level mixing**: breaches of `[CORE-OBJECT-LEVEL]`, `[CORE-NO-BARE-VERDICTS]` and of `annotation.md` §6.1 |
| `harness/skills/critique-caa/SKILL.md` | Phase c: the flaw *Level mixing* |

`consolidate-artifacts` needs no change: it takes review flaws as candidates.

**Check:** `method/examples/censorship/` against the rules; fix where it
breaks them.

No toolkit change. Out of scope: a metadata flag for meta nodes
(`{level: meta}`); the comment (D2) marks them. No mechanical check in the
first step (§7).

## 5. Projects

Not breaking: existing artifacts still validate. The next review reports
them under *Level mixing*; consolidation passes recast them.

## 6. Verification

E2E run on the corpus of `e2e-20261123-1042`, compared with that run:

- gists that name another argument (baseline: 23 of 69 containing "argument"),
- meta nodes, each with a comment saying why it cannot be recast,
- spans and nodes (argument or claim) that are bare verdicts (target: none),
- coverage does not drop.

## 7. Resolved questions

| Question | Decision | Where |
|---|---|---|
| Mentions in gists | A mention of the argument's own premise or conclusion is allowed; of any other node, it is a reference | D3 |
| Marking meta nodes (`{level: meta}`) | Out of scope; the comment (D2) marks a meta node | D2, §4 |
| Mechanical check for references | Not in the first step; later possibly a screen rather than a lint, since titles and words also occur in object-level text | §4 |
| Claims about texts and speakers | Object level where the issue is about them | D2 |
