---
name: read-annotation
description: Navigate annotation files (work/annotations/<doc>.yml) and their renderings (work/annotated/<doc>.xml) by searching for IDs, labels and section titles, to locate sections, arguments, claims, their text and their support/attack relations. Use when structural navigation of annotations is needed rather than full sequential reading.
---

# Navigating Annotations

| File | Content |
|---|---|
| annotation file `work/annotations/<doc>.yml` | Items (sections, arguments, claims) with `id`, `regex`, `supports`, `attacks`, `labels`; sections also `title`, `summary` |
| rendering `work/annotated/<doc>.xml` | The primary text with inline `xa:section`, `xa:argument`, `xa:claim` elements carrying the same fields as attributes; generated, read-only |

Format and ID rules: `method/guidelines/annotation.md`. Use your built-in tools:
search a file for a pattern (matching lines with line numbers) and read a file
or a line range.

## 1. Outline

Read the annotation file top-down: it is a structured synopsis of one
document (section titles and summaries, the claims and arguments in each, their
relations). For a long file, search `title:` for the section outline first
(only sections have titles).

## 2. Lookup

| Find | Search for | In |
|---|---|---|
| An item by ID | `id: C-censorship` | `work/annotations/` |
| A span with its text | `id="C-censorship"` | `work/annotated/` |
| Items pointing at an ID | `C-censorship` | `work/annotations/` |
| Items with a label | `Censorship` | `work/annotations/` |
| All sections (outline) | `title:` | `work/annotations/` |

An item starts at its `- kind:` line; its parent is the nearest enclosing
item above it with smaller indentation. In the rendering, read from the
`id="…"` hit to the closing tag for the full span text.

## 3. Support/attack neighborhood

For a target ID: its own `supports`/`attacks` lists are the outgoing edges;
the other items whose `supports`/`attacks` mention it are the incoming edges.
Summarize: "supports [...]; attacks [...]; is supported by [...]; is attacked
by [...]."

## 4. Cross-links to Argdown

`labels` hold Argdown labels; search for a label to find the items that refer
to it. Argdown nodes point back via `annotation_ids`, keyed by annotation file
path (`work/annotations/<doc>.yml`) and listing item IDs. Combine with the
skill `read-argdown` to move between items and Argdown nodes.
