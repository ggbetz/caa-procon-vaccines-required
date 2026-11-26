# Golden Example: Censorship by the State

A complete, minimal **comprehensive argumentation analysis (CAA)** that passes all mechanical validators. This is the reference fixture: when guideline prose and this example seem to conflict, **flag the conflict — do not improvise**.

Based on the debate "Censorship by the State" (Sather (ed.), *Pros and Cons: A Debater's Handbook*, 18th ed.), as developed in the [Argdown documentation](https://argdown.org/guide/a-first-example.html).

## Layout

This directory mirrors a project's layout. In a real project, the corresponding paths are:

| Here | In a project |
|---|---|
| `corpus/censorship.md` | `corpus/…` |
| `synopsis.md` | `work/synopsis.md` |
| `annotations/censorship.yml` | `work/annotations/…` |
| `annotated/censorship.xml` | `work/annotated/…` |
| `reconstructions/main.argdown` | `work/reconstructions/main.argdown` |
| `reconstructions/map.argdown` | `work/reconstructions/map.argdown` |
| `reconstructions/arguments/*.argdown` | `work/reconstructions/arguments/*.argdown` |

Accordingly, the `annotation_ids` cross-references in the Argdown files use this fixture's real paths (`method/examples/censorship/annotations/…`), so the fixture is internally consistent and mechanically checkable. In a project, these references point to `work/annotations/…`.

## What each file exemplifies

- **`corpus/censorship.md`** — the primary text.
- **`synopsis.md`** — annotator-owned argumentative synopsis: central thesis and key issues, an outline with argumentative functions and line locators, open interpretive questions marked firm or tentative. It coins the labels that annotations and map reuse.
- **`annotations/censorship.yml`** — the annotation file: front matter (`source`), then sections with their arguments and claims, each locating its span by a `regex`; IDs are content slugs (`S-pro`, `A-no-harm`, `C-censorship`); `supports`/`attacks` capture the textual dialectic; `labels` carry the Argdown node labels.
- **`annotated/censorship.xml`** — the rendering, generated from the annotation file by the toolkit (`annotation-validate` reports it stale when it differs): the primary text with inline `xa:` markup (stripping all tags restores it exactly). Never edited by hand.
- **`reconstructions/map.argdown`** — mapper-owned: central claims, argument gists (defined here, once), dialectical structure. Grouped by valence, shallow nesting, `annotation_ids` at first occurrence.
- **`reconstructions/arguments/*.argdown`** — reconstructor-owned: one file per reconstructed argument; bare `<Label>` header (gist lives in the map), numbered premises, `-- {"from": […]} --` separators. The three files deliberately span the spec's exactness levels: `argument-from-freedom-of-speech.argdown` with a propositional formalization, `argument-from-racial-hatred.argdown` with a predicate-logic formalization and an intermediate conclusion (smallest inferential steps), and `no-harm-trumps-freedom-of-speech.argdown` as a coarse reconstruction without formalization, as permitted for auxiliary arguments. All formalized inferences are Z3-checked: deductively valid, no redundant premises.
- **`reconstructions/main.argdown`** — reconstructor-owned thin entrypoint: frontmatter + `@include` lines only. Only this file carries Argdown frontmatter.

Deliberate scope choices, mirroring a typical spec: three of six mapped arguments are reconstructed (main arguments fine-grained, auxiliary ones map-only); `[Absolute Freedom of Speech]` has no `annotation_ids` because the text never asserts it — it is reconstructed as the implicit target the No-Harm argument attacks.

## Re-validate

From the repository root, in a devbox shell:

```bash
# Every check: corpus, annotations, map, reconstructions, formalizations, alignment, include graph, spec
just all-validate --root method/examples/censorship

# Single checks, e.g.
just annotation-validate --root method/examples/censorship
just formalization-validate --root method/examples/censorship
```

All checks must stay green. If a convention changes, update this fixture in the same commit.
