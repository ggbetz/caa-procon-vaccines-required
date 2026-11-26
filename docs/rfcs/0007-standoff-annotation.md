---
title: "RFC 0007: Standoff annotation"
status: implemented
owner: principal (template maintainer)
---

# RFC 0007: Standoff Annotation

## Status

**Implemented (2026-11-12).** Decisions set (§2–§9); questions resolved in
§11; all changes of §10 in place.

## Terms

| Term | File | Content |
|---|---|---|
| primary text | `corpus/<doc>.md` | Source text; read-only for all agents |
| annotation file | `work/annotations/<doc>.yml` | Sections, arguments, claims and their relations, as spans of the primary text (annotator) |
| rendering | `work/annotated/<doc>.xml` | Primary text with inline `xa:` markup, generated from the annotation file (tool) |
| span | — | The stretch of primary text an item covers, given by its `regex` |

## 1. Problem

Today the annotator edits `work/annotations/<doc>.xml`: a copy of the
primary text (`just annotation-init`) into which `xa:` tags are inserted by
hand (`method/guidelines/annotation.md` §3).

| Constraint the annotator must keep by hand | Checked by | When the error shows |
|---|---|---|
| Text is unchanged, character for character | `annotation-validate` | after the edit |
| Line structure is unchanged (tags add no newlines) | `annotation-validate` | after the edit |
| Sections partition the text, no gaps or overlaps | `annotation-lint` (XSD) | after the edit |
| ID encodes the start line (`A013a`), `sourceLine` equals it | `annotation-lint` | after the edit |
| XML is well-formed, entities escaped | `annotation-lint` | after the edit |

Agents spend many tokens on these edits and get them wrong often: patching a
long verbatim line without altering it is hard, and a failed edit corrupts the
text that every later step relies on. Line numbers in IDs must be counted, not
copied.

## 2. Aim

1. **Text correct by construction.** The annotator never edits the primary
   text or a copy of it. A tool produces the rendering from the primary text.
2. **The annotator writes structure only.** One YAML item per section,
   argument and claim, in text order.
3. **Constraints are checked on the annotation file**, with errors that point
   at YAML items.
4. **Agents keep reading XML.** The rendering stays in the `xa:` scheme;
   other roles read it as before. Toolkit commands read the resolved model
   (§7).

## 3. Files

| File | Role | Owner | Written by |
|---|---|---|---|
| `corpus/<doc>.md` | primary text | — | — |
| `work/annotations/<doc>.yml` | source of truth | annotator | annotator |
| `work/annotated/<doc>.xml` | rendering, read by all roles | annotator | `just annotation-render` only |

The two kinds of file live in separate directories so that `write` grants
(files and directories only) can tell them apart: the annotator writes
`work/annotations/`, not `work/annotated/`. A hand edit of a rendering is
refused by the framework.

The current `work/annotations/<doc>.xml` and `annotation-init` are dropped.
No migration: existing annotations are redone as annotation files.

## 4. Annotation file format

Front matter (`source`: the primary text), then a list of items in block style
(one field per line). Every item
has a `kind`. The rendering path follows from the file name
(`work/annotations/<doc>.yml` → `work/annotated/<doc>.xml`).

| Field | section | argument | claim | Type |
|---|---|---|---|---|
| `kind` | required | required | required | `section` \| `argument` \| `claim` |
| `id` | required | required | required | see §6 |
| `regex` | required (start only) | required | required | see §5 |
| `title` | required | — | — | string, unique per file |
| `summary` | required | — | — | string |
| `children` | optional | optional | — | list of items |
| `supports`, `attacks` | — | optional | optional | list of argument or claim IDs |
| `labels` | — | optional | optional | list of Argdown labels |

Nesting: top-level items are sections; sections contain sections, arguments
and claims; arguments contain claims; claims contain nothing. Nested sections
are new.

Example (excerpt, `corpus/vaccines.md`):

```yaml
---
source: corpus/vaccines.md
---
- kind: section
  id: S-background
  title: Background
  summary: Status of vaccine mandates in the US; proponents call vaccines safe and life-saving, opponents point to natural immunity and side effects.
  regex: '^# Should Vaccines'
- kind: section
  id: S-debate
  title: Debate
  summary: Pro and con arguments on mandatory childhood vaccination, one claim and its reasons per paragraph.
  regex: '^\*\*Debate\*\*'
  children:
    - kind: section
      id: S-religious-freedom
      title: Religious freedom
      summary: Mandates infringe the constitutionally protected freedom of religions that oppose vaccination.
      regex: '^Mandatory vaccines infringe'
      children:
        - kind: claim
          id: C-religious-freedom
          regex: 'Mandatory vaccines infringe upon .*?religious freedoms\.'
          labels: [Religious freedom]
        - kind: argument
          id: A-religious-freedom
          regex: 'Several religions oppose vaccines.*?by all authorities\."'
          supports: [C-religious-freedom]
          labels: [Argument from religious freedom]
    - kind: section
      id: S-diseases-gone
      title: Have the diseases disappeared?
      summary: Targeted diseases no longer occur in the US, so vaccination is unnecessary; reply that they persist at home and abroad.
      regex: '^Diseases that vaccines target'
      children:
        - kind: claim
          id: C-diseases-gone
          regex: 'Diseases that vaccines target have essentially disappeared\.'
          labels: [Diseases gone]
        - kind: argument
          id: A-diseases-gone
          regex: 'There is no reason to vaccinate.*?rubella since 1979\.'
          supports: [C-diseases-gone]
          labels: [Argument from disappeared diseases]
        - kind: claim
          id: C-diseases-persist
          regex: 'Vaccine-preventable diseases have not disappeared.*?still necessary\.'
          attacks: [C-diseases-gone]
          labels: [Diseases persist]
        - kind: argument
          id: A-diseases-persist
          regex: 'still necessary\.\n(?<span>The CDC notes.*?vaccine-preventable diseases\.)'
          supports: [C-diseases-persist]
          labels: [Argument from persisting diseases]
```

Read top-down, the file is a structured synopsis of one document: section
titles and summaries, the claims and arguments in each, and their relations.

## 5. Spans: `regex`

| Rule | Detail |
|---|---|
| Dialect | JavaScript `RegExp`, flags fixed by the tool: `s` (`.` matches newline), `m` (`^`/`$` at line ends). No flags in the file. No `u` flag, so unnecessary escapes (`\"`, `\-`, `\,`) are harmless, not syntax errors. |
| Uniqueness | The regex matches exactly once in the whole primary text, not only within the parent's span. Matches are counted per start position (after a match, the search resumes one character after its start, not after its end), so `A.*?B` on "A … A … B" counts two; matches with the same span count once (`\s*(?<span>Foo)` is unique). Several matches: error listing the candidates (line, first words), marking those inside the parent's span, and suggesting context plus `(?<span>…)`. |
| No match | Error naming the longest prefix of the regex that does match, and where (line, first words). Typical causes: a line break inside the phrase, typographic quotes or dashes. |
| Line breaks | Primary texts may be hard-wrapped. Between words that may wrap, write `\s+`, not a space. |
| Span | The whole match; or, if present, the named group `(?<span>…)`. Text around the group is context for uniqueness only. Never empty. |
| Long spans | Start and end joined by a lazy `.*?`: `'Several religions oppose.*?by all authorities\."'`. |
| Sections | `regex` marks the start only, which must be the start of a line. A section ends where the next section at the same or a higher level starts, or at the end of the text. |
| Text before the first section | Whitespace only; otherwise error. |
| Control characters | A primary text with control characters that XML cannot hold (e.g. form feed) is an error. |
| YAML quoting | Single quotes: backslashes stay literal; a `'` in the text is written `''`. |

Sections partition the text by construction: there can be no gap or overlap.
A parent section's text before its first child section belongs to the parent.

Risk: unescaped metacharacters (`.`, `(`, `?`, `$`, `[125]`) often still
match, but at the wrong place. `annotation-validate` therefore prints every
resolved span (line, first and last words, length), so a wrong boundary is
visible.

## 6. IDs

| Rule | Detail |
|---|---|
| Who writes them | The annotator, when creating the item. Tools only check them. |
| Form | Prefix by kind, then a short slug: `S-` section, `A-` argument, `C-` claim. Pattern `^[SAC]-[a-z0-9]+(-[a-z0-9]+)*$`, at most 40 characters. |
| Content | The slug names the content (`C-diseases-gone`), not the position. |
| Uniqueness | Per annotation file. |
| Stability | Once other files cite an ID (`supports`, `attacks`, `annotation_ids`), it is not renamed. |

IDs no longer encode line numbers. The pattern is a valid XML NCName, so IDs
can be used as `xs:ID` and `IDREFS` in the rendering. Because the annotator
chooses IDs, `supports` and `attacks` can be written in the same pass as the
spans.

Slugs are handles, not Argdown labels: the same argument presented in two
places gets two IDs and one shared label (as today, `annotation.md` §5.3).

## 7. Constraints

Schema: CUE, `method/schemas/annotation.cue` (alongside `argdown.cue`).
Checking runs in two steps.

| Step | Checks |
|---|---|
| 1. Resolve (toolkit) | YAML parses; IDs are unique (a JSON map cannot hold duplicate keys); each `regex` compiles and matches exactly once (§5); each section starts at a line start; text before the first section is whitespace only. Output: the resolved model. |
| 2. CUE on the resolved model | Field types and required fields per kind (§4); ID pattern (§6); section titles unique; `parent` has an allowed kind (§4 nesting); `supports`/`attacks` targets exist and are arguments or claims; span within the parent's (`start >= parent.start`, `end <= parent.end`); text order without overlap (`start >= prev.end`); labels are non-empty strings. |

The resolved model is flat and keyed by ID, so every check in step 2 is one
lookup, with no recursion and no pairwise comparison:

```json
{
  "source": "corpus/vaccines.md",
  "items": {
    "S-diseases-gone":  { "kind": "section", "parent": "S-debate", "prev": "S-religious-freedom", "start": 4210, "end": 6032, "line": 21, "title": "...", "summary": "..." },
    "C-diseases-gone":  { "kind": "claim", "parent": "S-diseases-gone", "start": 4210, "end": 4271, "line": 21, "labels": ["Diseases gone"] },
    "A-diseases-gone":  { "kind": "argument", "parent": "S-diseases-gone", "prev": "C-diseases-gone", "start": 4272, "end": 4730, "line": 21, "supports": ["C-diseases-gone"], "labels": ["Argument from disappeared diseases"] }
  }
}
```

| Field | Meaning |
|---|---|
| `parent` | ID of the enclosing item; absent for top-level sections |
| `prev` | ID of the preceding sibling in the annotation file; absent for the first child |
| `start`, `end` | Offsets of the span in the primary text (JavaScript string indices); a section's `end` is computed (§5) |
| `line` | Start line of the span in the primary text |

Every error names the item's ID and its line in the annotation file. CUE
errors carry the item's path in the model (`items."C-diseases-gone"`), which
the toolkit maps back to that line.

Project constraints in `work/constraints/annotation.specs.cue` (optional) add
rules on the same model, e.g. required labels or a minimum number of sections.
Project constraints on the Argdown model move from `project.cue` to
`work/constraints/argdown.specs.cue`: one constraints file per vetted model,
named after its schema. A shared file would break: a count on one model is an
incomplete value when the other model is vetted.

## 8. Rendering

`just annotation-render` writes `work/annotated/<doc>.xml` from the annotation
file and the primary text:

- Deterministic: same input, same output byte for byte.
- `xa:` scheme as today, with the changes in §10 to `annotation.xsd`
  (nested `xa:section`, new ID pattern, section `id`).
- Section `title` and `summary`, item `id`, `supports`, `attacks`, `labels`
  become attributes; `labels` as a JSON list, as today. `sourceLine` is the
  resolved start line.
- Stripping all tags gives back the primary text exactly.

The rendering is committed with the annotation file. It is never edited by
hand; `annotation-validate` reports it as stale when it differs from a fresh
rendering.

## 9. Recipes

| Recipe | Does |
|---|---|
| `annotation-lint` | YAML syntax and front matter (`source` exists and matches the file name) |
| `annotation-validate` | Resolve + CUE (§7); prints resolved spans; reports a missing, stale or orphaned rendering |
| `annotation-render` | Runs the checks of `annotation-validate`; if every annotation file passes, writes renderings and removes orphaned ones in `work/annotated/`, nothing else |
| `annotation-stats` | Metrics from the resolved model (below) |

Dropped: `annotation-init`, `annotation-inspect`.

`annotation-stats` keeps its output shape, so `all-stats` and `all-evaluate`
(attribute A) read it as before:

| Metric | From |
|---|---|
| Corpus files, annotated files | `corpus/`, `work/annotations/` |
| Sections, arguments, claims, labelled items | item counts per kind |
| `supports`, `attacks` | relation counts |
| `coverage` | Share of non-whitespace characters of the primary text inside an argument or claim span; replaces `lineCoverage` |
| Empty sections | Sections without arguments or claims |

An annotation file that fails to resolve is reported as an error, not counted
as unannotated.

Reading and navigation use grep, which every role has (`docs/adapters.md`):

| Find | Pattern | File |
|---|---|---|
| An item by ID | `id: C-diseases-gone` | `work/annotations/` |
| A span with its text | `id="C-diseases-gone"` | `work/annotated/` |
| Items pointing at an ID | `C-diseases-gone` | `work/annotations/` |
| Items with a label | `Diseases gone` | `work/annotations/` |
| All sections (outline) | `title:` | `work/annotations/` |

## 10. Implications

| Area | File | Change |
|---|---|---|
| Schema | `method/schemas/annotation.xsd` | Nested `xa:section`; section `id`; ID pattern `[SAC]-…`; `uniqueSectionTitle` selector `.//xa:section` |
| Schema | `method/schemas/annotation.cue` | New (§7) |
| Guideline | `method/guidelines/annotation.md` | Rewrite for the annotation file: format, `regex` rules, IDs, style rules kept |
| Guideline | `method/guidelines/argdown-core.md` [LINK-XML-AT-FIRST-OCCURRENCE] | `annotation_ids` keyed by the annotation file (`work/annotations/<doc>.yml`), where the IDs are defined; new ID examples |
| Law | `method/guidelines/invariants.md` | "schema" names the CUE schema and the XSD of the rendering; ownership table: `work/annotations/*` and `work/annotated/*` (via `annotation-render`) owned by the annotator |
| Toolkit | `toolkit/src/annotation.ts` | Resolve, CUE check, render; `stats` on the resolved model; drop `init`, `inspect` |
| Toolkit | `toolkit/src/core/project.ts` | `loadAnnotation`, `Span` read the resolved model, not XML |
| Toolkit | `toolkit/src/alignment.ts` | Read the resolved model instead of `work/annotations/*.xml`; `annotation_ids` keys are annotation file paths |
| Recipes | `justfile` | §9 |
| Sandbox | `agents/manifest.yaml` | Annotator keeps `write: work/annotations/` (now YAML only) and runs `annotation-render`; `work/annotated/` is readable by all roles that read `work/`; reads `annotation.cue`. `annotation-inspect` removed from mapper and reconstructor. Governance-steward runs `annotation-validate` (for `annotation.specs.cue`). |
| Roles | `agents/roles/annotator.md`, `mapper.md`, `reconstructor.md`, `project-manager.md` | New workflow; replace `annotation-inspect` hints with grep; `annotation-stats` stays |
| Skills | `mark-argumentation`, `partition-into-sections`, `wire-relations`, `validate-annotations`, `read-annotation`, `align-annotations` | Edit the annotation file; `regex` and ID rules |
| Skills | `draft-synopsis` | `work/synopsis.md` stays: it covers the whole corpus; section titles and summaries in annotation files overlap with it, they do not replace it |
| Example | `method/examples/censorship/` | Hand-written annotation file, rendering, `annotation_ids` in `map.argdown` with new IDs |
| RFC 0006 | `docs/rfcs/0006-argunauts-dashboard.md` | Annotation metrics from `annotation stats` (`coverage` replaces `lineCoverage`); IDs no longer encode `sourceLine`, cross-snapshot matching uses the stable slugs |

Breaking for existing projects: annotation files and `annotation_ids` must be
redone; `work/constraints/project.cue` is renamed `argdown.specs.cue`.

## 11. Resolved questions

1. **Uniqueness scope.** Resolved: whole text (§5). Within the parent's span
   would make resolution depend on sibling and parent boundaries, turn
   misplaced items into "no match" errors, and make the "child within
   parent" check vacuous. Collisions are handled by diagnostics instead.
2. **Write protection for the rendering.** Resolved: separate directories
   (§3), `work/annotations/` for annotation files, `work/annotated/` for
   renderings. The existing file/directory grants enforce it; no globs in
   `write` (would touch manifest schema, lint, probe and every adapter for
   one case), no reliance on convention.
3. **Annotation metrics.** Resolved: keep `annotation-stats`, computed from
   the resolved model (§9). `all-stats`, `all-evaluate` (attribute A), the
   project-manager and RFC 0006 depend on it; grep cannot aggregate across
   files.
4. **`map-validate` on the template's `work/`.** Closed: fails because the
   template's map is empty and `argdown.cue` requires at least one argument.
   Predates this RFC; intended for a fresh project.
5. **Regenerating the example's rendering.** Closed: `annotation-render`
   writes only to `work/`, so no recipe regenerates
   `method/examples/censorship/annotated/censorship.xml` after its annotation
   file changes. Accepted: `annotation-validate` reports the rendering as
   stale.
