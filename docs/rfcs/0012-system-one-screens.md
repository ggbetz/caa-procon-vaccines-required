---
title: "RFC 0012: System One screens"
status: implemented (v1)
owner: principal (template maintainer)
---

# RFC 0012: System One Screens

## Status

**Implemented (2026-11-16), v1.** It has three screens (§4):
`formalization`, `relation`, `edge`; §8 done: live run in §7.6,
end-to-end runs in §7.7 and §7.8. For `relation` and `edge` the real items
are still few (§7.4, §7.5, §7.8).

**Amended (2026-11-26).** The decision model is `screening` in the model
config (RFC 0013), on a provider with `api: systemone`; `SCREEN_*` in
`.env` is gone (§5.5). Servers: vllm-sr, vLLM, llama.cpp, LM Studio
(§5.6). Live run with `otel-2.0-decision-26b-a4b` in §7.10.

## Terms

| Term | Meaning |
|---|---|
| decision model | A model that answers a typed question about a text with probabilities, not with text. Reference: TypeSafe's Jev (closed API). Here: an open Jev reproduction; model `vllm-sr/d3-ultra-FP8` since 2026-11-17, before that `vllm-sr/d3-FP8` (§5.6) |
| decision server | Our own server (2 × 48 GB GPU) that serves one decision model over HTTP |
| question | A yes/no question (returns P(yes)) or a choice question (returns a distribution over declared options), asked about a state |
| state | The text the question is about: a statement with its formalization, a statement pair, two map nodes |
| declaration | Something an artifact asserts: a formalization, a logical relation, a support or attack edge |
| screen | A recipe that asks one question family about every declaration of one kind and reports flagged items |
| battery | The questions asked about one item: negated forms, or parallel questions about one relation |
| incoherent | The battery's answers violate a probability identity by more than a set tolerance; for `edge`, E1 and E2 are both affirmed (§5.2) |
| flag | A `suspect` or `unclear` result (§5.3). Indicative and fallible: a reason to read the item; a finding only when the reading confirms it |
| verdict | The review-lead's one-line judgment on a flag: kept as finding or dismissed (§6) |

## 1. Problem

- Some declarations are checked by no tool:
  - Formalizations: Z3 checks relations between formulas, not whether a
    formula with its declarations says what its statement says.
  - Logical relations whose sides are not formalized:
    `formalization-validate` reports them as `formalization.relation-unchecked`
    (info). "Relations by fiat" is found only by reading.
  - Support and attack edges: `alignment-validate` checks that edges follow
    from declared relations, not that the relation holds between the
    contents.
- The review-lead checks these by reading, which is sampled.
- Running an LLM agent per item is too slow and costly to do for every item
  in every review.

## 2. Aim

1. Every declaration of a screened kind is checked, cheaply, on every review.
2. Flags feed the review as evidence; they never decide it.
3. The review-lead reads every flag first.
4. Screens find no green to aim at: producers cannot tune artifacts to a
   score.

Layers of checking:

| Layer | Checks |
|---|---|
| lint, CUE | Syntax and schema |
| Z3, alignment | Formal relations; consistency between artifacts |
| screens | Declarations at the level of meaning that formal tools cannot reach |
| review-lead | Grounding in the corpus; judgment on the whole |

Not in scope:
- Replacing lint, CUE, Z3 or alignment checks.
- Generative or holistic steps (critic pass a/b, decisions, major
  revisions, Scale (B) questions).
- Training or fine-tuning models.
- Finding what is missing: near-duplicates, missing opposition, omitted
  passages. These are search tasks, not checks of a declaration (§4.3).

## 3. Evidence on decision models

From Joy 2026 (arXiv 2609.33971) and Li, He & Li 2026 (arXiv 2609.33209),
on Jev 1.13, and from our own tests (§7).

| Finding | Consequence for design |
|---|---|
| At confidence ≥ 0.8: 3–8% errors on intent data | Flags are indicative; every flag is read (§6) |
| P(X) + P(not X) misses 1 by 0.064 on average | Ask both polarities; flag incoherence (§5.2) |
| Single-label probabilities over-endorsed (three sum to 1.14) | No absolute P(true) verdicts; no plausibility screen |
| Violations concentrate where the answer is uncertain | Incoherence is a useful flag, not only noise |
| Splitting a choice into stages costs up to 23 accuracy points | Flat questions; parallel, not staged, questions per relation |
| A constrained decision head can follow the option name over the rubric | Option keys state their criterion (§5.1) |
| Probabilities on a 0.01 grid, never 0 | Tolerances above the grid |
| Our server returns identical answers for identical input (§7.3) | No repeats of borderline items |
| First-token probabilities of a base model (Qwen3.8-27B) miss the negation identity by 0.293 | Base models read by first-token probability are a baseline only |

## 4. Screens

### 4.1 Admission

A screen is added only if it meets all of these:

| Criterion | Meaning |
|---|---|
| Checks a declaration | The artifact asserts something; the question asks whether it holds |
| Self-contained state | Everything needed fits in a short state; no section or corpus context |
| Determinate | Competent readers agree quickly on the answer |
| Linear | One battery per declared item; no pairs of all items |
| Testable | Errors can be planted mechanically for a test round (§7) |

A screen is enabled by default only after its test findings are recorded
in §7.

### 4.2 v1

| ID | Scope | Applies to | State | Battery | Status |
|---|---|---|---|---|---|
| `formalization` | reconstruction | Each formalized statement whose symbols all have glosses | Statement, formula, full declaration list of the argument | Yes/no and negated form (§5.2) | Tested (§7.1–7.3) |
| `relation` | reconstruction | Declared `->`, `><`, `+>` with at least one unformalized side | The two statements | Yes/no pairs per relation type (§5.2) | Tested (§7.4); few real items |
| `edge` | map | Declared support and attack edges | Source and target node, labels and gists | Three parallel questions (§5.2) | Tested (§7.5); few real items |

- Scopes do not overlap. Relations with both sides formalized are left to
  Z3 plus `formalization`: Z3 checks the relation between the formulas,
  `formalization` checks each formula against its statement.
- `edge` asks whether the source, if true, speaks for or against the
  target. Whether the source is true is not asked.
- Items with a symbol that has no gloss are skipped and reported
  (`screen.formalization-skipped`): without glosses the question has no
  answer (§7.3). `formalization-lint` reports each declared symbol without
  a gloss (`formalization.gloss-missing`, warning).
- `relation` and `edge` skip items where a side has no text or only a
  placeholder of one token ("p.", "c9."): nothing to judge (§7.4).
  Reflexive relations and edges (a node related to itself) are not
  screened (§7.7).
- `edge` states carry gists only; adding the conclusion of a reconstructed
  source argument changed nothing (§7.5).

### 4.3 Later and out of scope

Later candidates, each added after its own test round:

| Candidate | Idea | Evidence |
|---|---|---|
| Back-translation | Toolkit renders formula and declarations into natural language deterministically; model compares two statements | None yet. Option where symbol names mislead (§7.1) or qualifiers matter (§7.3) |
| Contrast with fixes | Second stage for flagged formalizations: flagged version against candidate fixes; a fix that wins in both orders at ≥ 0.9 is reported with the flag | §7.2: picks the correct of two versions reliably; detects only flaws some candidate fixes |
| `gist` | Argument gist against its premise-conclusion structure | None |
| `label` | Node label against its annotated span (faithful, stronger, weaker, other) | None |

Out of scope:

| Former candidate | Reason |
|---|---|
| Pairs of claims (near-duplicates, missing opposition) | Search, not a declaration check; quadratic; at 20,000 pairs a 3% error rate gives about 600 false flags against a handful of real ones |
| Coverage of sentences outside spans | Search; whether a passage was wrongly left out depends on the whole analysis |
| Annotation roles | Classification of spans, not a check of a declaration with a short state |
| Basis of implicit premises | Not determinate: implicit premises are borderline by nature |

## 5. Design

### 5.1 Questions

- Flat: one question per decision, all options at once.
- Option keys state the criterion in short form (`topic_only`, not `c`);
  `criteria` gives it in full.
- Option order shuffled with a seed derived from the item ID.
- One item per state; no other items in the same request.
- Question wording lives in the toolkit, one file per screen, versioned.
- Wording goes in each question's `instructions`; no request-level
  instructions (`d3` has a fixed prompt and rejects them).
- `formalization` shows the formula as written (SMT-LIB). Notation made no
  difference in §7.1.

### 5.2 Batteries

| Screen | Questions | Identity checked |
|---|---|---|
| `formalization` | A: "Read with the declarations, does the formula express the same proposition as the statement?"; B: "Read with the declarations, does the formula say something different from the statement?" | P(A) + P(B) = 1 |
| `relation` `->` | "Can both be true?", "Is it impossible that both are true?" | P₁ + P₂ = 1 |
| `relation` `><` | as `->`, plus "Can both be false?" and its negation | P₁ + P₂ = 1 per pair |
| `relation` `+>` | "Does the first make the second true?", "Can the first be true and the second false?" | P₁ + P₂ = 1 |
| `edge` | E1: "Does the source give a reason to accept the target?"; E2: "Does the source give a reason to reject the target?"; E3 (choice): {`reason_for`: gives a reason for the target, `reason_against`: gives a reason against the target, `topic_only`: is on the same topic but gives no reason for or against} | E1 and E2 not both ≥ `threshold` |

- The questions of a battery go in one request (one `questions` object per
  item).
- An item is incoherent if a deviation exceeds `tolerance` (default 0.15).
  `edge` has no such identity: an edge is incoherent if E1 and E2 are both
  ≥ `threshold`.
- The `relation` meanings follow `argdown-reconstruction.md`: `->` not both
  true, `><` exactly one true, `+>` the first entails the second.

### 5.3 Routing

Top answer: max(P, 1 − P) (yes/no) or the highest probability (choice).
The server's `confidence` field is reported, not routed on.

| Condition | Severity | Result ID |
|---|---|---|
| Coherent, top answer ≥ `threshold` (default 0.9), agrees with the artifact | not listed | `agrees` |
| Coherent, top answer ≥ `threshold`, disagrees with the artifact | warning | `screen.<id>-suspect` |
| Incoherent, or top answer < `threshold` | warning | `screen.<id>-unclear` |
| Item not screenable (missing gloss), backend error or no answer | info | `screen.<id>-skipped` |

- `relation`, per question pair: `suspect` if a coherent pair disagrees
  with the declared relation at ≥ `threshold`, even when another pair is
  incoherent; `agrees` if all pairs are coherent and agree at ≥
  `threshold`; `unclear` otherwise.
- `edge`: E1 and E2 both ≥ `threshold` → `unclear`. Otherwise
  `suspect` if at least two of E1–E3 disagree with the declared edge at
  ≥ `threshold`; `agrees` if all three agree; `unclear` otherwise.
- Never `error`: screens do not fail a run or a milestone.
- Only problems are listed: flags and skipped items. Agreeing items are
  only counted: stats per screen `screened`, `flagged`, `skipped`, plus
  the model ID (§7.7).
- Each listed result names the item (file, line, label) and the
  artifact's own declaration; a skipped item also gives the reason. The
  result ID says what was found; skill `read-screens` explains each.
  Probabilities stay in the cache.

### 5.4 Recipes

| Recipe | Screens | Run by |
|---|---|---|
| `reconstruction-screen [ARG]` | `formalization`, `relation` | review-lead |
| `map-screen` | `edge` | review-lead |
| `all-screen` | all enabled screens | review-lead, project-manager |

- Output: the report format of `docs/recipes.md`, `"check": "screen"`;
  `--json` as everywhere.
- Answers are cached in `.cache/screen/`, keyed by model ID, model
  revision (§5.5) and a hash of the full request body. A rerun on
  unchanged items asks nothing.
- Requests run in parallel, at most the provider's `concurrency` (default 8) at a
  time; more only adds latency (§5.6).
- Exit code `0` unless arguments or the backend configuration are wrong (`2`).

### 5.5 Configuration

Spec front matter (`method/schemas/spec.cue`):

```yaml
screening:
  enabled: true
  screens: [formalization, relation, edge]   # default: screens with recorded test findings
  threshold: 0.9
  tolerance: 0.15
```

- On in the shipped `work/spec.md`; off if the key is absent. Without a
  `screening` model in the model config, or with its key empty,
  `all-screen` reports `screen.unavailable` (info) and runs nothing; the
  explicit recipes fail (exit 2). Onboarding asks whether screens should run.
- Model config (`models.yaml`, or `models.local.yaml`; RFC 0013):
  `screening: <provider>/<model>`. The provider has `api: systemone`,
  `base_url` up to `/v1` (requests go to `<base_url>/systemone`), optional
  `api_key` (`${VAR}` from `.env`, sent as `Authorization: Bearer`),
  optional `concurrency`; the model optional `model_id` and `revision`.
  Agents never get `systemone` providers.
- The model ID comes from the config. `GET <base_url>/models` must list it
  (`data[].id` or `models[].name`); a server without that listing is asked
  anyway. The toolkit records the model ID in every report.
- Model revision: `revision` in the config, set by whoever deploys. Used
  in the cache key only.

### 5.6 Decision server

| Item | Value |
|---|---|
| Hosting | Self-hosted; corpus text stays on our infrastructure, no external provider |
| Model | `vllm-sr/d3-ultra-FP8` since 2026-11-17 (test round §7.9). Before: `vllm-sr/d3-FP8` (Qwen3.8-27B base, FP8 W8A8, 31.9 GB, Apache-2.0) |
| Runtime | vLLM Semantic Router (`vllm-sr`) in engine mode, one replica per GPU |
| Endpoint | `POST /v1/systemone` |
| Access | API key; requests without a valid `Authorization: Bearer` key get 401 |

- The toolkit talks only to this endpoint. Model, runtime and quantization
  are server concerns; a model change means a new test round, not a code
  change.
- Serving setup (config, launch commands) lives in `misc/decision-server/`
  (§9).

#### Wire format (`vllm-sr/5.0`, as served)

Request:

```json
{
  "model": "vllm-sr/d3-ultra-FP8",
  "state": "A: All swans are white.\nB: Some swans are black.",
  "questions": {
    "both_true": {"type": "noul", "instructions": "Can A and B both be true?"},
    "pair": {"type": "choice", "instructions": "How are A and B related?",
             "criteria": {"same": "A and B state the same proposition",
                          "cannot_both_true": "A and B cannot both be true",
                          "compatible": "A and B can both be true, and they state different propositions"}}
  }
}
```

Response:

```json
{
  "answers": {
    "both_true": {"type": "noul", "noul": 0.0005},
    "pair": {"type": "choice", "choice": "cannot_both_true",
             "probabilities": {"same": 0.0001, "cannot_both_true": 0.9990, "compatible": 0.0009},
             "confidence": 0.9984}
  },
  "model": "vllm-sr/d3-ultra-FP8",
  "usage": {"input_tokens": 375, "output_tokens": 0}
}
```

Model listing (`GET /v1/systemone/models`, also `/v1/models`):

```json
{"models": [{"name": "vllm-sr/d3-ultra-FP8", "description": "System One decision model",
             "version": "5.0", "card": {"api": "systemone", "id": "vllm-sr/d3-ultra-FP8"}}]}
```

- `name` is the model ID; `version` is the wire schema, not a model
  revision.
- Question types: `noul` (`instructions`, optional `criteria` with keys
  `true`, `false`), `choice` (`instructions`, `criteria`: key →
  description), `score` (`instructions`, 1–10 ordered `levels`); `set`
  and `span` for models that declare them.
- Unknown fields are rejected with 400 (`invalid_request`). The schema
  changed between `vllm-sr` releases (`choices` list → `criteria` object);
  the client pins the schema version and tests against a stub (§9).

#### Throughput

About 0.2 s per request; each replica answers one request at a time, so
two replicas give about 11 requests/s. More than 8 concurrent requests
only add latency. 300 formalized statements, 300 relations or 300 edges
take about 30 s each.

#### Candidates

Requirements: open weights under a licence that permits our use, fit
48 GB per GPU (or 2 × 48 GB) with a state of at least 8k tokens, serve the
wire format directly or through a thin adapter, run on vLLM 0.32 or later
or on a runtime that serves the wire format itself. Scores from the
community Jev Decision Index and model cards are self-reported; they
shortlist, test rounds (§7) decide.

| Model | Base, licence | Serving | Fit on 2 × 48 GB | Status |
|---|---|---|---|---|
| `vllm-sr/d3-ultra-FP8` | Not recorded | `vllm-sr` engine mode | Runs on the server | Current model since 2026-11-17, tested (§7.9) |
| `vllm-sr/d3-FP8` | Qwen3.8-27B; Apache-2.0 | `vllm-sr` engine mode | One GPU per replica | v1 model until 2026-11-17, tested (§7.1–7.8) |
| `vllm-sr/d3` (bf16) | Qwen3.8-27B; Apache-2.0 | Stock vLLM ≥ 0.33, native `/v1/systemone`; no prefix caching | Two GPUs (TP = 2), 52 GB | Needs CUDA 13 driver (≥ 580) |
| `turion-ai/turion-jev-31b` | Gemma-4-31B-it; Apache-2.0 | Own `/v1/systemone` server on vLLM 0.32.0, online FP8 | One GPU, ≈ 32 GB (untested) | Candidate (DI 0.4.1: 70.47) |
| `1000luca/FlexDM-LoRA-v2.1` | LoRA on Gemma-4-31B-it; CC BY-SA 4.0 | vLLM 0.30 offline engine, tested; adapter for the wire format | One GPU, FP8 base + 4 GB adapter (untested) | Candidate; same server could serve chat |
| `google/gemma-4-31B-it` | Gemma licence | vLLM ≥ 0.32 native `/v1/systemone` (first-token read) | One GPU, FP8 | Baseline only (§3) |

Excluded:

| Model | Reason |
|---|---|
| `Mapika/decider-31b` | NVFP4 weights (Blackwell only); server pinned to vLLM 0.29 |
| `jaredpalmer/kev-27b` | Own server, not vLLM; ≈ 65 GB on one GPU |
| `vllm-sr/Decision-2.0-Vega-27B` | Superseded by `d3` |
| `surogate/rune-26b-a4b-GGUF` | Own server; holds bf16, not GGUF; weakest index calibration (ECE 0.120) |
| `MachinePulseAI/karpo-decision-31B` | 62.5 GB bf16, no vLLM; licence restricts companies above US$10M revenue |
| `PelaAI/KnowLine-31B-Gen1.5` | 63 GB bf16, SGLang only |

## 6. Use in the review

| `review.md` step | Change |
|---|---|
| 1. Checks | Adds `just all-screen`; check summary gets screen counts (screened, flagged, skipped) |
| 3. Judgment questions | Flags are evidence for the questions they serve (below); the answer remains the review-lead's |
| 5. Report | Section "Screen verdicts": every flag with a one-line verdict, kept or dismissed. Kept findings cite the screen result and the corpus line, as any finding |

| Screen | Serves |
|---|---|
| `formalization` | C reconstruction (formalizations); new flaw "Formalization departs from statement" |
| `relation` | Flaw "Relations by fiat" |
| `edge` | D map "edges track support and attack, not mere topical association"; E.2 edges backed by reconstructions |

- Every flag is read.
- Verdicts accumulate across reviews into an error record per screen,
  which feeds §7.
- The critic pass (step 2) runs before the review-lead reads screen
  results.
- Findings go to producers as minor or major revisions. Producers never see
  probabilities and get no screen recipe (§10).

## 7. Test findings

Test rounds replace calibration. Each round plants errors in real items,
measures false flags on unaltered items, and is recorded here per model.
Scripts live in `misc/decision-server/screen-tests/`.

Model for §7.1–7.8: `vllm-sr/d3-FP8`, from 2026-11-15; for §7.9:
`vllm-sr/d3-ultra-FP8`. Items from
`method/examples/censorship`, `toolkit/tests/fixtures/logic/`,
`toolkit/tests/fixtures/dialectics/` and
`method/guidelines/argdown-reconstruction.md`.

### 7.1 `formalization`: planted errors

11 statements, 27 planted errors, 64 requests. Errors: negation added or
dropped, wrong constant or predicate, antecedent and consequent swapped,
∀↔∃, ∧↔∨, conjunct added or dropped, ⇒ replaced by ∧, disjunct added.

| Measure | Result |
|---|---|
| A on planted errors | 27/27 correct; 16/16 in Unicode notation |
| A on originals | 10/11; the miss is a real flaw (below) |
| Mean \|P(A) + P(B) − 1\| | 0.023 (max 0.284) |
| A at confidence ≥ 0.8 | 37/37 correct |

- Real flaw found: "All humans are mortal." as
  `(forall ((x Person)) (Mortal x))` in
  `toolkit/tests/fixtures/logic/syntax_valid.argdown` ignores the declared
  `Human` predicate (P(A) 0.22).
- A choice question {same, formula stronger, formula weaker, different}
  inverts the direction inside antecedents: a weakened antecedent (formula
  stronger) was called "weaker" every time. Not used.
- Symbol names that contradict their glosses: A followed the glosses in
  4/4 probes; the choice question failed one at 0.90.
- SMT-LIB and Unicode notation gave the same results.

### 7.2 Contrast of two formalizations

66 pairs, each in both orders, 132 requests. Choice: X better, Y better,
neither.

| Pair | Result |
|---|---|
| Original vs. altered formula | Original won in both orders, 27/27, p ≥ 0.85 |
| Original vs. altered gloss | Original won, 11/11 |
| Planted error vs. correct rewrite (contraposition, reordering) | Rewrite won, 9/9, p 0.93–0.999 |
| Two planted errors (expected "neither") | 7/11 in both orders; p mostly 0.5–0.8 |
| Original vs. equivalent rewrite (expected "neither") | 2/6; prefers the formula closer to the wording |

- No position bias; order-inconsistent pairs switch between "neither" and
  a pick, at p 0.5–0.75.
- "The original beats its altered versions" missed the real flaw of §7.1:
  the flawed formula beat its alterations at 0.98; the corrected formula
  beat it at 0.96. Contrast detects only flaws some candidate fixes.
- Conclusion: not a first stage; a candidate second stage (§4.3).

### 7.3 `formalization`: false flags on real items

51 real formalizations (about 26 placeholders such as "p."), 72 requests.

| Threshold | Flagged | Justified | Debatable | False | False-flag rate |
|---|---|---|---|---|---|
| 0.8 | 3 | 1 | 1 | 1 | 2.0–3.9% |
| 0.9 | 3 (same) | 1 | 1 | 1 | 2.0–3.9% |

| Flag | P(A) | Verdict |
|---|---|---|
| "All humans are mortal." → `(forall ((x Person)) (Mortal x))` | 0.22 | Justified (§7.1) |
| "not p." → `(not (not (not p)))` | 0.77 | False: equivalent, penalized for form |
| "notq2." → `NotQ2`, declarations without glosses | 0.33, incoherent | Debatable; no glosses, so no answer |

- No real item has P(A) between 0.8 and 0.9 (next lowest 0.969); hence
  threshold 0.9.
- Known-bad control ("Socrates is mortal." as `(Mortal platon)`): P(A)
  0.000.
- Repeating an item gives identical answers: the server is deterministic
  for identical input.

Subtler planted errors (6):

| Error | P(A) | Flagged at 0.9 |
|---|---|---|
| ∃ scope widened over ⇒ | 0.50 | Yes |
| Gloss fits only roughly | 0.20 | Yes |
| "wrong in principle" → "wrong in some cases" | 0.82 | Yes |
| Modality dropped ("permissible" → "practised") | 0.89 | Yes |
| "in principle" dropped from gloss | 0.94 | No |
| "regularly" added to gloss | 0.997 | No |

- Blind spot: qualifiers dropped from or added to a gloss pass when the
  core predicate stays. With `d3-ultra-FP8` a dropped modality passes
  too (§7.9).

### 7.4 `relation`

97 requests for §7.4 and §7.5 together. Battery of §5.2; threshold 0.8
gave the same routing as 0.9.

| Group | agrees | suspect | unclear | Result |
|---|---|---|---|---|
| Real relations (10) | 9 | 1 | 0 | The flag is justified: "p." `->` "q." in the fixture `relations_contrary_fail`; 0 false flags. v1 does not screen it: both sides are formalized (Z3) and placeholders (§4.2) |
| Constructed correct relations (6) | 5 | 0 | 1 | Debatable: a loosely worded `+>` ("may be banned" → "censorship is permissible"), incoherent |
| Placeholders without content (4) | 1 | 0 | 3 | Not judgeable; skipped (§4.2) |
| Planted errors (12) | 0 | 10 | 2 | Warned 12/12 |
| Broken fixtures (3) | 0 | 3 | 0 | Caught 3/3 |

- Planted errors: relation type swapped, `+>` reversed, `->` for compatible
  or entailing pairs, `+>` where the first does not make the second true,
  `><` for contraries, relations between unrelated statements.
- The "both false?" pair separates contraries from contradictories: `><`
  declared for contraries was caught. Margin on true contradictories:
  0.93–0.97.
- Weak spots: loosely worded entailments come back incoherent, not as a
  clear verdict. With per-pair routing (§5.3), one of the two `unclear`
  planted errors becomes `suspect`.
- Most real items are placeholders (p, q, x > 5); only two are
  substantive.

Smoke test before the round (six statement pairs):

| Pair | Gold | Both true? / Impossible both true? |
|---|---|---|
| All swans white / some black | incompatible | 0.001 / 0.999 |
| Low-carbon / emits little CO2 | same | 0.998 / 0.002 |
| Raise minimum wage / costs jobs | compatible | 0.71 / 0.10 (sum 0.81) |
| Every citizen / no citizen has free speech | contrary | 0.03 / 0.99 |
| Censorship protects children / has no effect | contrary | 0.003 / 0.994 |
| Raining / streets dry | contrary | 0.03 / 0.93 |

### 7.5 `edge`

Edges from `method/examples/censorship/reconstructions/map.argdown`.
Two wordings of E1/E2 compared; E3 and the two-of-three rule unchanged.

| Battery | Real edges (7) | Constructed (3) | Truth probes (4) | Planted errors: suspect / any flag |
|---|---|---|---|---|
| "more / less plausible" | 7 agree | 2 agree, 1 unclear | 4 agree | 8/11 / 11/11 |
| "reason to accept / reject" (§5.2) | 7 agree | 2 agree, 1 unclear | 4 agree | 10/11 / 11/11 |
| E3 alone | 7 agree | 2 agree, 1 unclear | 4 agree | 10/11 / 11/11 |

| Planted error | "more / less plausible" | "reason to accept / reject" |
|---|---|---|
| Support relabelled as attack (3) | 3/3 | 3/3 |
| Attack relabelled as support (3) | 3/3 | 3/3 |
| Unrelated source (2) | 2/2 | 2/2 |
| Same-topic source that gives no reason (3) | 0/3 | 2/3 |

- "More plausible" gives same-topic sources partial credit (E1 up to
  0.70); "reason to accept" pushes them to ≤ 0.09, with one exception at
  0.44 (a source readable as weak support).
- The one flag on a correct edge: a constructed support that needs an
  unstated bridge premise (`unclear`).
- Truth probes: implausible sources that clearly support or attack ("All
  birds can talk" → "Parrots can talk"). All four agree at ≥ 0.97 under
  both wordings: the question does not turn into "is the source true?".
- Adding the reconstructed conclusion to the source state changed no
  verdict (margins ≤ 0.015); the gists already state the conclusion.
- The state does not carry the declared edge type, so a relabelled edge
  gets the same answers as the original; catching relabels measures how
  well the original is classified.
- E3 alone matches the full battery on this set; all three are kept until
  there is more data.
- Real items: 7 edges from one map; planted errors built from the same
  nodes.
- E3 options were not shuffled in this round; v1 shuffles them (§5.1). See
  §7.6.

### 7.6 Live run of the toolkit

`vllm-sr/d3-FP8`, 2026-11-16, `caa reconstruction screen` and
`caa map screen` on `method/examples/censorship`; `syntax_valid.argdown`
in a scratch project.

| Screen | Items | agrees | unclear | Compared with §7.1–7.5 |
|---|---|---|---|---|
| `formalization` (censorship) | 9 | 9 | 0 | As expected |
| `formalization` ("All humans are mortal.") | 1 | 0 | 1 | P(A) 0.22, as in §7.3 |
| `relation` (censorship) | 1 | 1 | 0 | As expected; the only relation with an unformalized side |
| `edge` (censorship) | 7 | 6 | 1 | §7.5: 7 agree |

- The `unclear` edge, `<Importance of inclusive public debate>` `->`
  `<Argument from racial hatred>`: E1 0.01, E2 0.97 agree; E3
  `reason_against` 0.899, 0.912 in §7.5. Shuffled option order moves E3
  by about 0.01, enough to cross the threshold on a borderline edge.
- A second run asks nothing: every answer is cached.

### 7.7 End-to-end run

`SCREENING=1 SRC=local make -C adapters/opencode-v2 e2e`, 2026-11-16,
corpus `vaccines.md`; 41 min, all milestones met, `all-validate` green.

| Review | Screens |
|---|---|
| First (M6) | formalization 25 agree; relation 2 agree, 4 `unclear`; edge 20 agree |
| Last (M7) | 47 agree, all cached |

- Every flag got a verdict with corpus lines: 3 kept, 1 dismissed as an
  error but kept as a wording hint. The kept flags fed a minor revision.
- The revision formalized both sides of the flagged relations, which moved
  them from `relation` to Z3. Whether those formulas hide the review's own
  finding (contrariety only at the level of the verdicts) is open.
- The review-lead cited agreeing items as evidence ("all 47 screens
  agree", "strong corroboration that the map's edge structure is sound").
  Hence agreeing items are no longer listed, and `all-evaluate` no longer
  shows screen counts per attribute.
- Two reflexive relations (`[No Mandate] +> [No Mandate]`) came back
  `agrees`. Hence reflexive relations and edges are no longer screened.

### 7.8 Second end-to-end run

Same command and corpus, 2026-11-16, after the changes of §7.7 (only
problems listed; flags `suspect`, `unclear`). 136 min, all milestones met,
`all-validate` green. Three reviews ran the screens:

| Review | formalization | relation | edge | Kept |
|---|---|---|---|---|
| First (M6) | 26 screened, 9 flagged | 14, 11 | 17, 4 | Relation and edge flags; fed major revision R-1 (three central claims) |
| Confirmation | 25, 9 | 15, 11 | 20, 5 | Relation flags; fed major revision MR-1 |
| Final (M7) | 25, 9 | 15, 11 | 20, 3 | 1 formalization flag (minor revision M-5); 22 dismissed |

- No agreeing item was cited as evidence. Every flag got a verdict with a
  reason in "Screen verdicts".
- The same nine formalizations were flagged in every review. They are real
  departures from the statement, accepted on purpose and documented: scope
  shift to a constant (`(Illegitimate R)` for "Mandatory vaccination is
  illegitimate"), strengthening ("can cause" and "not safe" as `forall`),
  content moved to another premise. Formal checks pass on all of them. The
  screen has no memory, so an accepted departure is flagged again in every
  review.
- The kept `suspect` (antecedent `Targeted` for "diseases that have
  essentially disappeared") was answered with a gloss, not a new formula,
  and stays flagged.
- Most relation flags are `+> [Vaccination Beneficial]` from specific
  benefits: the known false flag of loosely worded entailment (§7.4).

### 7.9 Model change to `vllm-sr/d3-ultra-FP8`

2026-11-17. Rounds §7.1–7.6 rerun with unchanged scripts and items. Not
rerun: the end-to-end runs (§7.7, §7.8).

`formalization` (§7.1–7.3):

| Measure | `d3-FP8` | `d3-ultra-FP8` |
|---|---|---|
| A on planted errors, SMT-LIB | 27/27 | 27/27 |
| A on planted errors, Unicode | 16/16 | 27/27 |
| A on originals | 10/11 | 10/11; same miss, the real flaw of §7.1 |
| Mean \|P(A) + P(B) − 1\|, SMT-LIB | 0.023 (max 0.284) | 0.005 (max 0.085) |
| Symbol names that contradict their glosses | 4/4 | SMT-LIB 3/4 (P(A) 0.57 on the miss); Unicode 4/4 |
| Choice {same, stronger, weaker, different} | Inverts direction inside antecedents | Direction right in antecedents; 38/42 overall |
| Contrast: altered formula, altered gloss, correct rewrite | 27/27, 11/11, 9/9 | 27/27, 11/11, 9/9 |
| Contrast: two planted errors ("neither") | 7/11 | 8/11 |
| Contrast: equivalent rewrite ("neither") | 2/6 | 4/6 |
| Contrast: real flaw of §7.1 against its fix | Missed (§7.2) | Fix wins in both orders, 0.99 |
| Real items flagged at 0.9 | 3 | Same 3 |
| Known-bad control | 0.000 | 0.000 |

| Flag on real items | P(A), `d3-FP8` | P(A), `d3-ultra-FP8` |
|---|---|---|
| "All humans are mortal." → `(forall ((x Person)) (Mortal x))` | 0.22 | 0.002 |
| "not p." → `(not (not (not p)))` | 0.77 | 0.85; still a false flag |
| "notq2." → `NotQ2`, no glosses | 0.33 | 0.37, incoherent |

| Subtler planted error | P(A), `d3-FP8` | P(A), `d3-ultra-FP8` | Flagged at 0.9 |
|---|---|---|---|
| ∃ scope widened over ⇒ | 0.50 | 0.06 | Yes |
| Gloss fits only roughly | 0.20 | 0.06 | Yes |
| "wrong in principle" → "wrong in some cases" | 0.82 | 0.59, incoherent | Yes |
| Modality dropped ("permissible" → "practised") | 0.89 | 0.98 | **No** (was yes) |
| "in principle" dropped from gloss | 0.94 | 1.00 | No |
| "regularly" added to gloss | 0.997 | 1.00 | No |

`relation` (§7.4), routing per question pair (§5.3):

| Group | `d3-FP8` | `d3-ultra-FP8` |
|---|---|---|
| Real relations (10) | 9 agrees, 1 suspect (justified) | 7 agrees, 1 suspect (same), 2 unclear |
| Constructed correct relations (6) | 5 agrees, 1 unclear | Same |
| Placeholders without content (4) | 1 agrees, 3 unclear | Same |
| Planted errors (12) | 11 suspect, 1 unclear | 12 suspect |
| Broken fixtures (3) | 3/3 | 3/3 |

- The two new `unclear` real items are `p.` `><` `not p.` and `q.` `><`
  `not q.`: "Can both be false?" at 0.24 and 0.54. v1 skips one-token
  placeholders (§4.2); no change for real runs.

`edge` (§7.5):

| Battery | Real (7) | Constructed (3) | Truth probes (4) | Planted errors: suspect |
|---|---|---|---|---|
| "more / less plausible" | 7 agree | 3 agree | 4 agree | 11/11 |
| "reason to accept / reject" (§5.2) | 7 agree | 3 agree | 4 agree | 11/11 |
| E3 alone | 7 agree | 3 agree | 4 agree | 11/11 |

- Same-topic sources that give no reason: 3/3 (`d3-FP8`: 2/3).
- The constructed support with an unstated bridge premise now agrees.
- Per question, against the edge type present: E1, E2, E3 25/25 each.

Live run of the toolkit (§7.6), fresh cache, `method/examples/censorship`:
`formalization` 9, `relation` 1, `edge` 7 screened, none flagged (`d3-FP8`:
one `unclear` edge).

- Better than `d3-FP8` on every measure but one: a dropped modality in a
  gloss now passes. `read-screens` names it with the qualifier blind spot.
- Threshold 0.9 and tolerance 0.15 kept.

### 7.10 Live run with `otel-2.0-decision-26b-a4b` (LM Studio)

2026-11-26, Gemma 4 26B-A4B decision build, `Q4_K_M` GGUF, LM Studio on a
laptop (`type: decision`); `caa reconstruction screen` and `caa map screen`
on `method/examples/censorship`, fresh cache; about 3 s per screen.

| Screen | Items | agrees | flagged | `d3-ultra-FP8` (§7.9) |
|---|---|---|---|---|
| `formalization` | 9 | 9 | 0 | 9 agree |
| `relation` | 1 | 0 | 1 `unclear` | agrees |
| `edge` | 7 | 6 | 1 `suspect` | 7 agree |

- The `suspect` edge is the borderline edge of §7.6
  (`<Importance of inclusive public debate>` `->` `<Argument from racial hatred>`).
- Answers are near 0 or 1 (e.g. 5.6e-10, 0.9999999); the model card calls
  its label probabilities uncalibrated. Not a replacement for
  `d3-ultra-FP8` without a test round (§7.1–7.5).

## 8. Implementation

1. Client for the wire format, cache, stub server for tests.
2. `formalization` and `relation` in `reconstruction-screen`, `edge` in
   `map-screen`, with batteries, routing and skip rules.
3. One end-to-end run on a real project with screening enabled; record
   verdicts (§7.7, §7.8). Real relations and edges from that run extend
   §7.4 and §7.5. Comparison with a run without screens: dismissed.

## 9. Changes

| File | Change |
|---|---|
| `toolkit/src/screen/` | Wire-format client, cache, batteries, routing; one module per screen |
| `misc/decision-server/` | `config.yaml` template, launch commands per candidate; `screen-tests/` with test-round scripts |
| `toolkit/src/modules.ts`, `justfile` | Recipes of §5.4 |
| `method/schemas/spec.cue` | `screening` block (§5.5) |
| `method/guidelines/review.md` | Steps 1, 3, 4, 5 (§6); flaw "Formalization departs from statement" |
| `agents/manifest.yaml` | Screen recipes for review-lead; `all-screen` also for project-manager |
| `agents/roles/review-lead.md` | Run screens in review mode; read every flag, record a verdict |
| `skills/` | New skill `read-screens`: result IDs, what each screen asks, known blind spots (§7) |
| `agents/roles/onboarding.md`, `skills/onboard-project/` | Ask whether screens should run; set `screening.enabled` |
| `toolkit/argdown-plugins/syntax-validator-plugin.ts` | `formalization-lint`: `formalization.gloss-missing` for declared symbols without a gloss |
| `models.yaml`, `docs/environment.md` | `screening`, providers with `api: systemone` (amended 2026-11-26; was `SCREEN_*` in `.env`) |
| `docs/recipes.md` | Generated recipe table; function `screen` |
| `toolkit/tests/` | Unit tests with a stub backend |

## 10. Alternatives

| Alternative | Why not |
|---|---|
| Hosted Jev (TypeSafe API) | Corpus text leaves our infrastructure; closed model, versions change without notice; per-call cost |
| An LLM agent per item | Slow and costly at every review; verbalized probabilities cluster on round values |
| LLM first-token probabilities | Larger negation violations (0.293 vs. 0.064, §3); baseline only |
| Calibration gate per screen and model | Heavy for a pilot; flags are indicative anyway. Test rounds plus verdicts record the error rate |
| Screens as `error` gates | Turns screens into targets; a probabilistic answer cannot be a precondition |
| Screens for producers during production | Producers would reword artifacts until the screen agrees |
| A broad catalogue mapped to every review step | Most review questions are search, context-heavy or indeterminate (§4.3) |
| Stronger/weaker choice for `formalization` | Inverts direction in antecedents (§7.1) |
| Contrast with alterations as first stage | Misses flaws no alteration fixes (§7.2) |
| Back-translation in v1 | Not needed: the yes/no question follows glosses (§7.1); kept as later option |
| Staged questions (argumentative? then which role) | Costs Jev accuracy (§3) |

## 11. Risks

| Risk | Mitigation |
|---|---|
| Decision server down or busy | Results `skipped` (info); the review proceeds without screens and says so |
| `relation` and `edge` tested on few real items (§7.4, §7.5) | Flags are indicative; verdicts from the end-to-end run (§8) extend the record |
| Loosely worded entailments and bridge-premise support come back `unclear` | Read as a hint to tighten wording, not as an error |
| Qualifier and modality changes in glosses pass `formalization` (§7.3, §7.9) | `read-screens` names the blind spot; review-lead still reads qualifiers |
| Equivalent formulas in unusual form flagged (§7.3) | Flags are indicative; verdict "dismissed" |
| Symbol names that echo the statement mislead | Glosses decide in tests (§7.1); back-translation as later option |
| Review-lead treats `agrees` as "checked" | Agreeing items are not listed, and screens are not linked to attributes in `all-evaluate` (§5.3, §7.7) |
| Gaming via the reviewer | Producers receive findings as revisions, never scores or questions |
| Model changes silently | Model ID in cache key and report; new test round on model change |
| Question wording drives answers | Versioned wording; test round per version; option keys carry criteria |
| Test items mostly from the template, not real projects | End-to-end run (§8) and accumulated verdicts |
| `vllm-sr` pre-release: wire schema changes between releases | Pin the runtime image; client pins the schema; stub tests |
| API key over plain HTTP | Endpoint reachable from the internal network only; TLS or a reverse proxy before wider exposure |

## 12. Open questions

1. **Access to the server.** Shared across projects and e2e runs; queue or
   rate limit? Recommendation: shared, one model at a time, one key per
   client (`api_keys` takes a list), the provider's `concurrency` as the
   client-side limit.
2. **Producers' access.** Should the reconstructor run `formalization` on
   its own formalizations before handing in? Recommendation: not in the
   pilot; revisit with e2e evidence on gaming.
3. **Critic pass.** May the research-assistant use screen results in phase
   c? Recommendation: not in phase a/b; in phase c only after it has
   written its own attack points.
4. **e2e.** Should the e2e evaluation use screen counts as a run metric, or
   would that reintroduce a target?
5. **Runtime.** Keep `vllm-sr`, or move to stock vLLM ≥ 0.33 (native
   `d3`)? Recommendation: `vllm-sr` for the pilot; a runtime change means
   a new test round.
