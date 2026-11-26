---
name: read-screens
description: Read the results of `just all-screen` (`reconstruction-screen`, `map-screen`) — result IDs, what each screen asks, which flaw or judgment question a result serves, known blind spots and false flags, and how to record a verdict per flag. Use in review steps 3 and 4, after the critic pass is written.
---

# Reading Screen Results

Screens ask a decision model one question family about every declaration of one kind. A result is indicative and can be wrong: a flag is a reason to read the item; it becomes a finding only when your reading confirms it.

## Results

Only problems are listed; the stats count per screen the items `screened`, `flagged` and `skipped`.

| Result ID | Severity | Meaning |
|---|---|---|
| `screen.formalization-suspect` | warning | The formula, read with its declarations, says something different from the statement |
| `screen.relation-suspect` | warning | The declared logical relation does not hold. `->`: both can be true. `><`: both can be true, or both can be false. `+>`: the first can be true while the second is false |
| `screen.edge-suspect` | warning | The source does not give the declared reason: it gives the opposite one, or only shares the topic |
| `screen.<id>-unclear` | warning | The model's answers are unsure or contradict each other |
| `screen.<id>-skipped` | info | Not screened; the message gives the reason (symbol without gloss, side without text or only a placeholder, server error) |
| `screen.disabled` | info | The spec turns screening off; no screens ran |
| `screen.unavailable` | info | No decision model configured; no screens ran |

Each result names the item (file, line, label) and the artifact's declaration. Flags: `suspect`, `unclear`. Server down or busy: results `skipped`; the review proceeds without screens and says so in the check summary.

## What each screen asks

| Screen | Recipe | Item | Question |
|---|---|---|---|
| `formalization` | `reconstruction-screen` | Formalized statement whose symbols all have glosses | Read with the declarations, does the formula express the same proposition as the statement? (and the negated form) |
| `relation` | `reconstruction-screen` | Declared `->`, `><`, `+>` with at least one unformalized side | `->`: can both be true? `><`: also, can both be false? `+>`: does the first make the second true? (each with its negation) |
| `edge` | `map-screen` | Support or attack edge in the map | Does the source give a reason to accept the target, to reject it, or only share its topic? Not: is the source true? |

## Routing to the review

| Screen | Serves |
|---|---|
| `formalization` | Judgment questions C reconstruction (formalizations); flaw "Formalization departs from statement" |
| `relation` | Flaw "Relations by fiat" |
| `edge` | Judgment questions D map (edges track support and attack, not topical association), E.2 (edges backed by reconstructions) |

## Blind spots and known false flags

| Case | Reading |
|---|---|
| Qualifier or modality dropped from or added to a gloss ("in principle", "regularly", "permissible" → "practised") | Not flagged; read qualifiers and modalities yourself |
| Equivalent formula in unusual form (`(not (not (not p)))` for "not p.") | Flagged; dismiss if equivalent |
| Loosely worded entailment (`+>`) | `unclear`; a hint to tighten wording, not an error |
| Support that needs an unstated bridge premise | May come back `unclear`; check the reconstruction for the bridge |
| Symbol names that echo the statement but contradict the glosses | Glosses decide; check them |
| `relation`, `edge` | Tested on few real items (10 relations, 7 edges): weigh flags with care |
| Search tasks (near-duplicates, missing opposition, omitted passages) | Not screened |

## Verdicts

- Read every flag: the item, its declaration and, where the text is at issue, the corpus line.
- One line per flag in the report section "Screen verdicts": kept or dismissed, with the reason.
- A kept flag is a finding: cite the screen result (ID, file, line) and the corpus line; route it as a minor or major revision.
- Producers get findings, never probabilities or screen questions.
