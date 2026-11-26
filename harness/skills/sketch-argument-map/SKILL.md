---
name: sketch-argument-map
description: Produce a first, generous, provisional argument map (work/reconstructions/map.argdown) that covers every argumentative line and objection in the corpus — build the reason hierarchy from the central thesis outward, sketching support/attack relations liberally. Use to bootstrap a map from a synopsis/annotations, or to widen coverage before the map is refined.
---

# Sketching an Argument Map

You produce a **first, provisional pass** of `work/reconstructions/map.argdown`:
a generous sketch that gets *every* argumentative line and objection in the
corpus onto the map, organised around the central thesis. Breadth over polish —
later operations differentiate, regroup, reword, and correct. The one thing a
sketch must not do is silently drop a line of argument.

Start from the central thesis (coined in `work/synopsis.md` via `draft-synopsis`,
sharpened by `differentiate-theses`) and the annotations, and work *outward*.

## What good looks like

- **Full coverage** — every pro and con consideration in the corpus appears as
  an argument node; no argumentative passage is left off the map (the scope
  requirement; `work/spec.md` → scope).
- **A reason hierarchy, not a flat list** — reasons hang off what they actually
  bear on: depth-1 reasons on the central thesis, depth-2 reasons on depth-1
  reasons, and so on.
- **Generous relations** — when in doubt whether a support/attack edge holds,
  the sketch **includes** it and flags it, rather than omitting it (Maxim 6).
- **Titled argument nodes with because-gists**, single-sentence claim nodes, and
  a structure that follows the house map conventions.
- **Explicitly provisional** — a sketch is a hypothesis about the debate's
  structure, to be tested and revised.

## How to sketch

1. **Anchor on the thesis.** Put the central claim(s) at the core. Every reason
   attaches, directly or transitively, to a thesis.

2. **Harvest every consideration.** Sweep the corpus (via the annotations and
   synopsis) and pull *each* pro and con onto the map. Do not filter for quality
   or prune yet — coverage first.

3. **For each consideration, ask the five questions** (they build the hierarchy):
   - *What* exactly is it a reason **for** or **against**? (its target)
   - Is it **one** reason or **several**? (split candidates)
   - Are there **unspoken** reasons or theses it refers to that belong in the
     hierarchy? (implicit nodes)
   - Which **formulation** — possibly departing from the text — adequately
     represents it? (the working gist)
   - Is it on the **object level**? Criticism of an argument goes on the map as
     an attack on what the argument says, not as a node about the argument; a
     bare verdict gets no node (`[CORE-OBJECT-LEVEL]`,
     `[CORE-NO-BARE-VERDICTS]`, `argdown-core.md`).

4. **Sort by justificatory relation, not by text order.** Place each reason
   where its justificatory role puts it, allowing substantial departures from
   the corpus's conversational flow or chronology (Maxim 5). Distinguish
   first-order reasons (on the thesis) from higher-order reasons (on other
   reasons) by checking *what each supports or attacks* (Maxim 4).

5. **Err toward including relations.** In this first sketch, note intended and
   hypothesised support/attack relations liberally — too many rather than too
   few (Maxim 6). You will prune and correct later (`reconcile-relations`).

6. **Render in house form.** Argument nodes `<Title>` carry a because-gist that
   shows premises and conclusion (`[MAP-ONE-ARGUMENT-PER-NODE]`); claim nodes
   `[Label]` are single truth-apt sentences (`[CLAIM-SINGLE-SENTENCE]`). Prefer
   right-to-left arrows (`[MAP-ARROW-ORIENTATION]`), group nodes of equal rank by
   valence (`[MAP-GROUP-BY-VALENCE]`), and keep chains shallow
   (`[MAP-SHALLOW-NESTING]`) — introduce an intermediate node rather than deepen
   the nesting. See `[FILE-SKELETON]` for the file layout (`argdown-core.md`).

7. **Validate.** Load the `validate-argdown` skill and run `just map-lint` and
   `just map-validate` (the sketch must at least parse and compile). CUE constraints
   that assume a finished map may not yet be satisfiable — note, don't force, any
   that fail at sketch stage.

## House integration

- **Coin/reuse stable labels.** Reuse the labels from the synopsis and
  annotations; new nodes coin labels in the same neutral vocabulary. Labels are
  the alignment currency — keep them consistent (`invariants.md §1`; reconcile
  cross-links later with `align-map`).
- **Neutral, non-evaluative** titles and gists — describe the moves, do not rate
  them.
- **Mark provisionality** in comments: which lines you are unsure about, which
  relations are hypothesised.

## Delegate when the method is in question

Sketching applies a specialised method. When a call is genuinely
underdetermined — what a passage is a reason *for*, whether it is one reason or
several — consult `research-assistant` (**method**: framework of reference, argumentation
literature) rather than guessing, and flag the decision in your report.

## Output

Edit `work/reconstructions/map.argdown`. Report back with: the coverage you
achieved (which corpus lines are now on the map), the relations you sketched
generously and are least sure of, the open structural questions, and the verbatim
output of `just map-lint` and `just map-validate`.
