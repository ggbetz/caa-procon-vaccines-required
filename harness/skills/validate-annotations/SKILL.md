---
name: validate-annotations
description: Mechanically validate annotation files (work/annotations/<doc>.yml) against their primary texts — YAML and front matter, regex spans, IDs, nesting, relations, stale renderings — and read the diagnostics. Use when reviewing or preparing annotations for downstream analysis or publication.
license: AGPL-3.0
---

# Validate Argumentative Annotations

Mechanical validation of annotation files against their primary texts. It does
not assess argumentative quality; for what to annotate and how, see
`method/guidelines/annotation.md`. Ownership and change routing:
`method/guidelines/invariants.md` §1, §3.

## Layout and conventions

| File | Path |
|---|---|
| primary text | `corpus/$sub_path/$basename.md` |
| annotation file | `work/annotations/$sub_path/$basename.yml` (front matter `source: corpus/$sub_path/$basename.md`) |
| rendering | `work/annotated/$sub_path/$basename.xml` (generated) |

`$sub_path` may be empty. IDs: `^[SAC]-[a-z0-9]+(-[a-z0-9]+)*$`, at most 40
characters. Span rules: `annotation.md §3`.

## Recipes

1. `just annotation-lint`: file pairing, YAML, front matter. Fix its errors first.
2. `annotation-render` (annotator only): the validate checks; writes renderings and removes orphaned ones only if every annotation file passes. Run it after editing, before `annotation-validate`.
3. `just annotation-validate`: spans, items, relations, renderings. Prints every resolved span.
4. `just annotation-stats`: items per kind, relations, `coverage` (share of the non-whitespace corpus text in argument or claim spans), empty sections. Informational.

Errors fail a check; warnings and infos are hints. Exit code 0 = pass, 1 = check failed, 2 = usage or environment problem. `--json` gives the report as one JSON document.

## What is checked

| Recipe | Checks |
|---|---|
| `annotation-lint` | An annotation file for every corpus file and vice versa; YAML syntax; front matter `source` exists and matches the file name |
| `annotation-validate` | Each `regex` compiles and matches exactly once; sections start at a line start; only whitespace before the first section; fields per kind, ID form and uniqueness, nesting, span within parent, text order, unique section titles, `supports`/`attacks` targets (CUE schema plus `work/constraints/annotation.specs.cue` if present); rendering present, fresh, not orphaned |

Not checked: whether a span is the right passage, whether a relation holds. Read the printed spans (line, first and last words, length) even when the check passes: a regex can match at the wrong place.

## Results

| Result | Severity | Meaning | Fix |
|---|---|---|---|
| `files.missing-annotation` | error | A corpus file has no annotation file | Create it (`partition-into-sections`) |
| `files.missing-primary` | error | `source` names no corpus file | Point `source` at the primary text with the same base name, or rename the file |
| `yaml.syntax` | error | The file is not valid YAML | Fix at the line given; quote values with `: ` (`annotation.md §2.1`) |
| `yaml.front-matter`, `yaml.source`, `yaml.structure` | error | Front matter missing or its `source` wrong; not front matter plus an item list | Start with `---`, `source: …`, `---`, then the items |
| `regex.invalid` | error | `regex` missing or not a string | Add a single-quoted regex |
| `regex.no-match` | error | No match; the message names the longest matching prefix and where it matches | Look there for a line break (`\s+`), typographic quotes or dashes, an unescaped metacharacter |
| `regex.ambiguous` | error | Several matches | Add context and mark the span with `(?<span>…)`, or extend the regex |
| `section.line-start` | error | A section does not start at a line start | Anchor the section regex with `^` at the first words of a line |
| `section.leading-text` | error | Text before the first section, or no sections | Start the first section at the top of the text |
| `ids.duplicate` | error | An ID occurs twice | Rename; rename only IDs nobody cites yet |
| `cue` | error | Schema violation: fields per kind, ID form, nesting, span within parent, order, section titles, `supports`/`attacks` targets | The message names the item; move it to the right parent, fix the regex boundaries, or name an existing target ID |
| `text.control-char` | error | The corpus file holds a control character | Corpus files are the principal's: report it to the project-manager |
| `rendering.missing`, `rendering.stale`, `rendering.orphaned` | error | Rendering absent, outdated, or without annotation file | `annotation-render` (annotator) |
| `span.resolved` | info | A resolved span: line, first and last words, length | Check it is the intended passage |
