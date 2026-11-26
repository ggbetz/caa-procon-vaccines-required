---
name: group-subdebates
description: Organise an argument map (work/reconstructions/map.argdown) into readable subdebates — introduce headed groups for coherent lines of argument, order siblings by valence, and keep support/attack chains shallow. Use when a map has grown and its structure is hard to read, or when distinct subdebates should be visually separated.
---

# Grouping a Map into Subdebates

You organise `work/reconstructions/map.argdown` into legible **subdebates**:
headed groups that carve the map into coherent lines of argument. This is a
structural/readability operation on an existing map — it changes grouping,
ordering, and nesting, not the nodes' content, wording, or edges.

## What good looks like

- Coherent lines of argument sit in **headed groups** (subdebates), each named
  by a heading.
- Siblings at the same rank are ordered so that **valence** reads clearly
  (supports together, attacks together).
- Chains stay **shallow** — no runaway indentation.
- Nothing is visually captured by a group it does not belong to.

## Moves

1. **Introduce subdebate headings.** Use headings (`#`, `##`, …) to group parts
   of the map into subdebates (`[MAP-GROUPS-SUBDEBATES]`). Give each a short,
   neutral heading naming the line of argument.

2. **Close groups deliberately.** When content after a group does *not* belong to
   it, close the group with `# Ungrouped {isGroup: false}` before continuing —
   otherwise later nodes are silently pulled into the subdebate
   (`[MAP-GROUPS-SUBDEBATES]`).

3. **Order siblings by valence.** Group nodes of the same rank/indent by valence
   — supports together, attacks together — unless there is a strong reason for a
   different organisation (`[MAP-GROUP-BY-VALENCE]`).

4. **Keep nesting shallow.** Avoid more than ~three nested levels
   (`[MAP-SHALLOW-NESTING]`). If a chain would go deeper, introduce an
   intermediate claim or argument rather than indent further — note that
   introducing a node is a `split-merge-argument-nodes` move, not a pure grouping
   change.

5. **Prefer right-to-left arrows** where the layout allows
   (`[MAP-ARROW-ORIENTATION]`).

## House integration

- **Structure only.** Grouping must not silently change a node's label, gist, or
  the valence/target of an edge. If regrouping tempts you to rewrite content,
  that belongs to `refine-node-wording` or `reconcile-relations`.
- **Labels unchanged.** Grouping touches no labels, so it raises no alignment
  concerns — `just alignment-validate` cross-links are unaffected.
- **Validate** with `just map-lint` and `just map-validate` (the grouped map
  must still compile).

## Output

Edit `work/reconstructions/map.argdown`. Report back with: the subdebates you
introduced, any regrouping that changed reading order, and the verbatim output of
`just map-lint` and `just map-validate`.
