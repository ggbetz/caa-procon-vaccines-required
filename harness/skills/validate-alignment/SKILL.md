---
name: validate-alignment
description: Mechanically validate cross-component alignment between annotation files, the argument map and reconstructions (labels, annotation_ids cross-references, symmetry, grounding of map relations). Use when checking that maps, reconstructions and annotations consistently reference each other.
license: AGPL-3.0
---

# Validate Cross-Component Alignment

Checks the cross-links between annotation files, the map and the
reconstructions. Ownership and change routing:
`method/guidelines/invariants.md` §1, §3.

## Recipes

1. `just alignment-validate`: the checks below. Validate the annotations first (`validate-annotations`): a file that does not resolve is not checked.
2. `just alignment-stats`: link counts. Informational.

Errors fail the check; warnings and infos do not. Exit code 0 = pass, 1 = check failed, 2 = usage or environment problem. `--json` gives a machine-readable report.

## What is checked

1. Every `annotation_ids` entry in an Argdown node (argument or claim) references an existing annotation file (`work/annotations/<doc>.yml`) and an existing item ID in it.
2. Every label in an annotation item's `labels` names an existing Argdown node.
3. Kind: labels on argument items name argument nodes; labels on claim items name claim nodes.
4. Symmetry: an annotation item is labelled with node `L` if and only if node `L` lists that item's ID under `annotation_ids` for that file.
5. Edge direction: each annotated `supports`/`attacks` between labelled items appears in `map.argdown` as an edge of that kind and direction between their nodes (framework E.1). An attack on a supporter of the target counts (`a -> X`, `X +> b`), and so does a path through a claim node: `a +> [I] -> b` for an attack, `a +> [I] +> b` for a support (`argdown-mapping.md [MAP-RELATIONS-VIA-CLAIMS]`).
6. Grounding: each map edge follows from the logical relations declared in the argument files (`argdown-reconstruction.md [RECON-GROUNDING-RELATIONS]`); statements are matched by title; relations in the map and inferences never count.

| Edge | Grounding checked | Grounded by logical relations declared in |
|---|---|---|
| Claim to claim (`[S] +> [T]`, `[S] -> [T]`), either claim in an argument file | Yes | All argument files |
| Claim to claim, neither claim in any argument file yet | No, until one is (`relations-unchecked`) | — |
| With an argument end, every argument reconstructed | Yes | The files of its arguments, and of arguments concluding the source claim |
| With an argument end, an argument not yet reconstructed | No, until it is (`relations-unchecked`) | — |
| Undercut | No (`relations-unchecked`) | — |

Not checked: gists, which are defined once, in `map.argdown`. An edge unchecked now is checked once its arguments, or one of its claims, are reconstructed: plan it so that it can be grounded then (`argdown-mapping.md [MAP-EDGES-GROUNDABLE]`), not so that it escapes the check.

## Results

| Result | Severity | Meaning | Fix |
|---|---|---|---|
| `alignment.missing-file` | error | `annotation_ids` names a file that does not exist | Correct the path (owner of the node) |
| `alignment.missing-id` | error | `annotation_ids` names an ID not in the file | Correct the ID (owner of the node) |
| `alignment.unknown-label` | error | A label names no Argdown node | Correct the label (annotator) or add the node (mapper) |
| `alignment.kind-mismatch` | error | Argument item labelled with a claim node, or the reverse | Whoever has the wrong kind corrects it |
| `alignment.title-collision` | error | A label is the title of both an argument and a claim; the message lists the spans using it | Rename one of the two nodes (its owner), then update the labels and `annotation_ids` that name it. Both nodes are still checked separately |
| `alignment.asymmetric` | error | Label and `annotation_ids` do not mirror each other | Add the missing side |
| `alignment.bad-annotation` | error | An annotation file does not resolve | Fix it first (`validate-annotations`) |
| `alignment.edge-mismatch` | error | Annotated relation and map edge point opposite ways or have opposite kinds | The mapper fixes the edge, or the annotator the relation, whichever misreads the text |
| `alignment.edge-missing` | warning | Annotated relation with no map edge or claim-node path between the labelled nodes | As for `edge-mismatch` |
| `alignment.ungrounded` | error | The declared logical relations do not imply the edge; the message names the statements, the files searched, and hints ("declare it in the argument file of …", "split <X> after [I]", "has no title") | If the relation holds, the reconstructor declares or repairs it in the argument files; otherwise the mapper revises the edge |
| `alignment.grounding-skipped` | info | Declared logical relations are inconsistent or force a statement; no edge is checked until fixed | The reconstructor fixes the named relations |
| `alignment.grounded` | info | The declared logical relations (file:line) that ground the edge | None |
| `alignment.relations-unchecked` | info | Count of edges not checked (table above) | None now; see the note above |
| `argdown.syntax` | error | An Argdown file does not parse | Fix it first (`validate-argdown`) |

Never add a relation only to pass the check.
