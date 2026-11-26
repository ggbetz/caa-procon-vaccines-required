---
title: Guidelines for Argumentative Text Annotations
summary: "Annotation files (YAML): sections, arguments and claims as regex spans of the primary text; IDs, relations, labels, style rules, checks (project agnostic)."
---

# 1. Files

| Term | File | Written by |
|---|---|---|
| primary text | `corpus/<doc>.md` | — (read-only for all agents) |
| annotation file | `work/annotations/<doc>.yml` | annotator |
| rendering | `work/annotated/<doc>.xml` | `just annotation-render` only |

- The annotation file holds structure only: one item per section, argument and claim. Each item locates its **span** in the primary text by a `regex`.
- The rendering is the primary text with inline `xa:` markup, generated from the annotation file. All roles read it. Never edit it by hand; stripping its tags gives back the primary text exactly.
- Schemas: `method/schemas/annotation.cue` (resolved annotation file; canonical for IDs and constraints), `method/schemas/annotation.xsd` (rendering).
- Project constraints: `work/constraints/annotation.specs.cue` (optional).
- What to annotate and which parts of the corpus to cover: `work/spec.md`.


# 2. Format

Front matter with `source` (the primary text), then a list of items in text order, in block style (one field per line; no `- {…}` flow items):

```yaml
---
source: corpus/<doc>.md
---
- kind: section
  id: S-pro
  title: Pro
  summary: Two arguments for censorship.
  regex: '^# Censorship by the State'
  children:
    - kind: argument
      id: A-racial-hatred
      regex: 'we all recognise the value.*?incitement to racial hatred\.'
      supports: [C-censorship]
      labels: [Argument from racial hatred]
```

## 2.1 Fields per kind

| Field | section | argument | claim | Type |
|---|---|---|---|---|
| `kind` | required | required | required | `section` \| `argument` \| `claim` |
| `id` | required | required | required | §4 |
| `regex` | required (start only) | required | required | §3 |
| `title` | required | — | — | string, unique per file |
| `summary` | required | — | — | string |
| `children` | optional | optional | — | list of items |
| `supports`, `attacks` | — | optional | optional | list of argument or claim IDs |
| `labels` | — | optional | optional | list of Argdown labels |

A `title`, `summary` or label that contains `: `, or starts with a YAML special character (`'"[]{}#&*!|>%@`), is single-quoted: `title: 'Background: COVID-19'`.

## 2.2 Nesting

| Item | Contains |
|---|---|
| top level | sections only |
| section | sections, arguments, claims |
| argument | claims |
| claim | nothing (no `children` field) |

A child's span lies within its parent's span. Siblings follow text order and do not overlap.


# 3. Spans: `regex`

| Rule | Detail |
|---|---|
| Dialect | JavaScript `RegExp`; the tool sets the flags `s` (`.` matches newline) and `m` (`^`/`$` at line ends). No flags in the file. Unnecessary escapes (`\"`, `\-`, `\,`) are harmless. |
| Uniqueness | Matches exactly once in the whole primary text, not only within the parent's span. Matches are counted per start position, so `A.*?B` on "A … A … B" counts two; matches with the identical span count once. |
| Line breaks | Primary texts may be hard-wrapped. Between words that may wrap, write `\s+`, not a space. |
| Long spans | Start and end joined by a lazy `.*?`: `'Several religions oppose.*?by all authorities\."'`. |
| Non-empty | A span contains at least one character; a regex that can match the empty string (`'x?'`) is an error. |
| Context | Span = the whole match, or the named group `(?<span>…)` if present. Text around the group only makes the match unique: `'still necessary\.\n(?<span>The CDC notes.*?diseases\.)'`. |
| Metacharacters | Escape `.` `*` `+` `?` `^` `$` `(` `)` `[` `]` `{` `}` `\|` `\` when they are text. Unescaped, they often still match, but at the wrong place. |
| YAML quoting | Single quotes: backslashes stay literal; a `'` in the text is written `''`. |

Sections:

- A section's `regex` marks its start only, which must be the start of a line (`'^## Con'`).
- A section ends where the next section at the same or a higher level starts, or at the end of the text. Sections therefore partition the text: no gaps, no overlaps.
- A parent section's text before its first child section belongs to the parent.
- Text before the first section: whitespace only.

Errors:

| Error | Fix |
|---|---|
| No match | The error names the longest matching prefix of the regex and where it matches. Look for a line break (`\s+`), typographic quotes or dashes, an unescaped metacharacter. |
| Several matches | The error lists the candidates. Add context and mark the span with `(?<span>…)`, or extend the regex. |


# 4. IDs

| Rule | Detail |
|---|---|
| Form | Prefix by kind, then a short slug: `S-` section, `A-` argument, `C-` claim. Pattern `^[SAC]-[a-z0-9]+(-[a-z0-9]+)*$`, at most 40 characters (canonical: `method/schemas/annotation.cue`). |
| Content | The slug names the content (`C-censorship`, `A-racial-hatred`), not the position. |
| Uniqueness | Per annotation file. |
| Stability | Once other files cite an ID (`supports`, `attacks`, `annotation_ids` in Argdown), do not rename it or reuse it for a different item. |

The annotator writes IDs when creating an item; tools only check them. IDs are handles, not Argdown labels: the same argument presented in two places gets two IDs and one shared label (§5.3).


# 5. Relations and labels

## 5.1 `supports` and `attacks`

- Lists of IDs of arguments or claims in the same annotation file: `supports: [C-censorship]`.
- Only argumentative support and attack, not arbitrary association.

## 5.2 `labels`

- List of Argdown labels: `labels: [Argument from racial hatred]`. A label may not contain `[` or `]`.
- Labels on an argument name Argdown argument nodes; labels on a claim name Argdown claim nodes.
- Projects may define controlled vocabularies.

## 5.3 Same label, same node

Give two spans the same label to express that they present one and the same argument (or claim).


# 6. Style rules

## 6.1 Item kinds

- **Section**: larger argumentative unit (e.g. a group of arguments or objections), with a short `title` that acts as a handle and a brief `summary` of its main argumentative content.
- **Argument**: single episode of reasoning: a connected piece of text that presents reasons, objections, or replies. It gives at least one reason.
- **Claim**: single propositional statement with an argumentative role (premise, intermediate or main conclusion, objection stated as a proposition, etc.).

**Bare verdicts.** A passage that rates a statement or argument without giving a reason ("This objection fails", "The tax argument is naive") is neither an argument nor a claim. Leave it unmarked, in its section (`argdown-core.md` [CORE-NO-BARE-VERDICTS]). A verdict together with its reasons is an argument. Leaving a verdict unmarked is an interpretive decision and can be revised.

**Meta-level passages.** Mark a passage that refers explicitly to statements, arguments or speakers of the debate as it stands: annotations follow the text. Map and reconstructions recast it on the object level (`argdown-core.md` [CORE-OBJECT-LEVEL]); label the span with the node that carries its reasons (§5.2).

Text: "Legalisation would raise tax revenue. The tax argument is simply naive: a black market would persist and evade taxes. But this objection fails."

```yaml
- kind: claim
  id: C-more-revenue
  regex: 'Legalisation would raise tax revenue\.'
  labels: [More revenue]
- kind: argument
  id: A-black-market
  regex: 'The tax argument is simply naive: a black market.*?evade taxes\.'
  attacks: [C-more-revenue]
  labels: [Black market persists]
# "But this objection fails." gives no reason: no item.
```

## 6.2 Span boundaries

- Mark arguments and claims at linguistically natural boundaries (typically full sentences or clearly delimited clauses).
- Keep unrelated material (headings, editorial notes, layout residue such as page numbers or running heads) out of argument and claim spans where possible. It stays in the section, unmarked.
- Sections cover the whole document, headings and source notes included.

## 6.3 Titles and summaries

- Titles: short handles (often noun phrases or very short propositions).
- Summaries: one or two sentences capturing the main argumentative content of the section.
- Section granularity: a section's summary names its argumentative content in one or two sentences. If it cannot, split the section into child sections along the text's own units (a position with its reasons, an objection with its reply). Leaf sections are the units the spec's scale requirement refers to.
- Neutral, non-evaluative language. Do not rate or criticize arguments here.

## 6.4 Neutrality and consistency

- Do not use titles, summaries, labels or IDs to judge the quality of arguments or authors.
- Annotate similar phenomena in similar ways across a corpus:
  - the same kinds of passages receive the same item kind;
  - comparable relations get the same `supports` / `attacks`.


# 7. Workflow and checks

1. Edit `work/annotations/<doc>.yml`. Never edit the primary text or the rendering.
2. `just annotation-render`; fix every error. It writes the renderings only if every annotation file passes.
3. `just annotation-validate`. Check the printed spans (line, first and last words, length): a wrong boundary shows there.

| Recipe | Checks |
|---|---|
| `just annotation-lint` | An annotation file for every corpus file and vice versa; YAML syntax; front matter (`source` exists and matches the file name) |
| `just annotation-validate` | Spans resolve (§3); fields, IDs, nesting, order, relation targets (`annotation.cue`, project constraints); prints resolved spans; reports a missing, stale or orphaned rendering |
| `just annotation-render` | Same checks; writes renderings to `work/annotated/` and removes orphaned ones only if every annotation file passes |
| `just annotation-stats` | Items per kind, relations, coverage (of the whole corpus), empty sections |

Every error names the item's ID and its line in the annotation file.


# 8. Navigation

| Find | Search for | In |
|---|---|---|
| An item by ID | `id: C-censorship` | `work/annotations/` |
| A span with its text | `id="C-censorship"` | `work/annotated/` |
| Items pointing at an ID | `C-censorship` | `work/annotations/` |
| Items with a label | `Censorship` | `work/annotations/` |
| All sections (outline) | `title:` | `work/annotations/` |


# 9. Example

Reference example: `method/examples/censorship/annotations/censorship.yml`, with its primary text `method/examples/censorship/corpus/censorship.md` and rendering `method/examples/censorship/annotated/censorship.xml`. It shows:

- sections that start at headings and cover the whole text,
- arguments and claims as lazy `.*?` spans at sentence boundaries,
- `supports` and `attacks` between arguments and claims,
- `labels` that name Argdown claim and argument nodes,
- headings and the source note left unmarked inside a section.
