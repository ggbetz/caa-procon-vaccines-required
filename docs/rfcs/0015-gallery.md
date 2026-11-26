---
title: "RFC 0015: Showcase bundles and gallery"
status: template side implemented
owner: principal (template maintainer)
---

# RFC 0015: Showcase Bundles and Gallery

## Status

**Template side implemented (2026-11-24)**: §3–§5, §9; checks §13 in
`harness/toolkit/tests/showcase.test.ts` and `output-stable.test.ts`.
Gallery repository (§6, §7): not started. Open questions in §12 all
resolved. Builds on RFC 0014 (run
log). Does not assume RFC 0011 (work repository); integration follows once
it is implemented (§8). Independent of RFC 0017. Map rendering is gallery
code, independent of RFC 0006.

Amendment (2026-11-24): paths after RFC 0016 (`harness/`); Argdown as
exchange format (§4.2, §7); verdicts (§4.5); one check pass at export,
agent tools unchanged (§4.1, §4.5); tag before export (§5); source texts
as annotated spans only, no licence handling (§4.3).

## Terms

| Term | Meaning |
|---|---|
| CAA repository | A project made from this template |
| showcase bundle | A versioned, self-contained export of one CAA state: data, renderings, run stats (§4) |
| showcase release | A tag of the CAA repository with the bundle attached (§5) |
| gallery | A separate repository and static site that lists showcase releases (§6, §7) |
| gallery entry | One line in the gallery's `gallery.yaml`: CAA repository and release tag |
| variant group | Entries whose corpora are identical (same content hashes) |
| verdict | Outcome of a toolkit check for the whole CAA, or for one argument or map edge (§4.5) |

## 1. Problem

- A finished CAA can only be inspected by cloning it and running the
  toolkit.
- Nothing records topic, summary, authors or the sources of the corpus
  texts in machine-readable form.
- CAAs made with different template versions, models or settings cannot
  be compared side by side.

## 2. Aim

1. One principal command turns a CAA state into a bundle that renders
   without the toolkit.
2. The toolkit version that made the CAA builds its bundle; the gallery
   never runs the toolkit.
3. The bundle shows the analysis and how it was made: checks, spec and
   RFCs, runs (RFC 0014).
4. Source texts appear only as annotated spans, linked to the full text in
   the public CAA repository.
5. Adding a CAA to the gallery is one line in a pull request.

Not in scope: the dashboard (RFC 0006), RFC 0011 (work repository,
decisions, history), hosting of non-GitHub repositories.

## 3. Project metadata: `showcase.yaml`

New file at the repository root. Project-owned, written by the principal,
denied to all roles (like `runs/`, RFC 0014 §3).

```yaml
title: Should vaccines be required for children?
summary: >-
  Annotation, map and reconstruction of the ProCon debate on school
  vaccine mandates.
topics: [public health, vaccination, education policy]
language: en
authors: [{ name: Jane Doe, role: principal }]
corpus:
  vaccines.md:
    citation: 'The Editors of ProCon. "School vaccine mandates". Encyclopedia Britannica, 7 Oct. 2026.'
    url: https://www.britannica.com/procon/school-vaccine-mandates-debate
```

- Citations live here, not in corpus front matter: annotations point into
  corpus lines, and `corpus/` is immutable.
- `just showcase-export` refuses if a corpus file has no entry.
- A template upgrade never touches `showcase.yaml`.

## 4. Showcase bundle

### 4.1 Build

`just showcase-export`, a principal step.

1. Requires `corpus/`, `work/`, `runs/` and `showcase.yaml` to be
   committed and clean, and exactly one `showcase-<n>` tag at `HEAD`; the bundle is the
   state at `HEAD`.
2. Runs every check and stat once on `work/` (`runAll` over `CHECKS`
   and `STATS`) and derives `validate.json`, `stats.json`,
   `evaluate.json` and `verdicts.json` from that pass (§4.5). Screens (`all-screen`) are not run.
3. Copies an allow-list of files (§4.2); resolves annotation spans
   (§4.3).
4. Writes `showcase/` and `showcase.tar.gz` (both git-ignored).
5. Prints a summary: check outcomes, missing metadata, size.

The export never fails on red checks; it records them (§4.4).

### 4.2 Content

| Path | Source |
|---|---|
| `manifest.json` | §4.4 |
| `annotations/<doc>.json` | Resolved spans (§4.3) |
| `synopsis.md` | `work/synopsis.md` |
| `reconstructions/main.argdown`, `map.argdown`, `arguments/*.argdown` | `work/reconstructions/`, unchanged |
| `checks/{validate,stats,evaluate}.json` | Reports of `all validate`, `all stats`, `all evaluate`, from the one pass (§4.1) |
| `checks/verdicts.json` | Per-argument and per-edge verdicts (§4.5) |
| `process/spec.md`, `process/rfcs/` | `work/spec.md`, `work/rfcs/` (approvals, RFC 0014 Q5) |
| `process/runs/` | `runs/*.json`, and `stats.json` generated from them at export (RFC 0014 §5); event logs (`*.events.jsonl`) are left out |

Never included: `corpus/`, `work/annotated/`, `work/tmp/`, `.env`, `method/background/`, e2e
`traces/`, search indexes, anything not in the table.

Argdown is the exchange format for map, arguments and formalizations: the
bundle carries the Argdown files, no JSON export of them. The gallery reads
them with plain `@argdown/node` and ignores harness-specific plugins and
data. Argdown syntax is part of the bundle contract.

### 4.3 Source text

The bundle carries no corpus files. The export resolves each annotation of
`work/annotations/<doc>.yml` against the corpus file and writes
`annotations/<doc>.json`:

| Field | Content |
|---|---|
| `id`, `kind`, `labels`, `title`, `summary` | from the annotation |
| `supports`, `attacks`, … | relations, from the annotation |
| `parent` | enclosing item; items are listed flat, in file order |
| `text` | matched span text; absent for sections, which cover the whole text |
| `lines` | first and last corpus line of the span |

- The gallery links each span to the full text in the CAA repository at
  the release tag: `github.com/<owner>/<repo>/blob/<tag>/corpus/<doc>.md#L<a>-L<b>`.
- Licence and copyright of the corpus are the CAA repository owner's
  responsibility; the bundle publishes nothing beyond what the public
  repository already holds.

### 4.4 `manifest.json`

| Field | Content |
|---|---|
| `schema` | bundle schema version (`1`) |
| `id` | `<owner>/<repo>@<release tag>` (tag at `HEAD`, §4.1) |
| `title`, `summary`, `topics`, `language`, `authors` | `showcase.yaml` |
| `corpus[]` | file, citation, url, words, `sha256` of the corpus file |
| `template` | `VERSION`, commit of the exported state |
| `spec` | `profile`, `formalize`, `approve_breaking_changes`, screening |
| `checks` | pass/fail per check group; `all_validate` |
| `stats` | headline numbers from `checks/stats.json` |
| `runs` | headline numbers from `process/runs/stats.json`: models by role, sessions, tokens, wall minutes, dates, human turns |
| `built` | export time, toolkit version, `@argdown/node` version |

The schema is defined in the toolkit (zod) and exported as JSON Schema
into each bundle (`schema.json`). It covers `manifest.json` and
`checks/verdicts.json`.

### 4.5 Verdicts

| Verdict | Level | Source | Gallery |
|---|---|---|---|
| Pass/fail per check (13 checks) | CAA | `all validate` | Tile badge, failed groups, overview |
| Attributes A–E: checks, stats, open judgment questions (count) | CAA | `all evaluate` | Evaluate section |
| Formalized | argument | Argdown (`formula` data) | Map overlay; read by the gallery from Argdown |
| Valid, premises relevant | argument | `formalization validate` (Z3) | Map overlay, argument page |
| Declared relations match the formulas | argument | `formalization validate` (Z3) | Argument page |
| Declared relations and inferences coherent | CAA | `reconstruction validate`, global test (Z3) | Overview |
| Edge grounded | map edge | `alignment validate` (Z3) | Edge overlay |
| Text anchors | node | Argdown (`annotation_ids` data) | Corpus links; read by the gallery from Argdown |

`checks/verdicts.json` records `pass`, `fail` or `skipped` per argument
(keyed by Argdown title) and `pass`, `fail`, `unchecked` or `skipped` per
map edge.

Not included: screen results (model-based, not reproducible, reviewed
anyway); judgment questions beyond their count; lint diagnostics beyond
`checks/validate.json`.

Agent tools stay unchanged:

| File | Change |
|---|---|
| `harness/toolkit/src/reconstruction.ts` | `checkFile` split: an internal function returns the raw plugin results, passes included; the existing wrapper keeps dropping passes and formatting messages |
| `harness/toolkit/src/alignment.ts` | Same split for the per-edge grounding results |
| `harness/toolkit/src/all.ts` | `runAll` exported |
| `harness/toolkit/src/showcase/` | Builds `verdicts.json` from the internal functions |

No change to `Result`, `Report`, `formatText` or any recipe output.

## 5. Showcase release

1. Tag `HEAD` `showcase-<n>`.
2. `just showcase-export`.
3. `gh release create showcase-<n> showcase.tar.gz`.
4. Add an entry to the gallery (§6.2), or let a dispatch do it (§6.3).

Releases are immutable: a new state means a new release.

## 6. Gallery repository

### 6.1 Layout

Repository `debatelab/argunauts-gallery`, served at
`debatelab.github.io/argunauts-gallery`. CAA repositories may live
anywhere on GitHub; the template's own showcases use `debatelab/caa-<topic>`.

```
argunauts-gallery/
├── gallery.yaml          # entries (§6.2)
├── scripts/fetch.ts      # download, unpack bundles
├── scripts/fake-bundles.ts  # fake bundles for development and tests
├── fixtures/             # the fake bundles
├── src/                  # Astro + Starlight site
└── .github/workflows/build.yml
```

Cost estimates (`prices.yaml`) come later, when needed.

### 6.2 `gallery.yaml`

```yaml
entries:
  - repo: debatelab/caa-vaccines
    release: showcase-1
  - repo: debatelab/caa-vaccines-deepseek
    release: showcase-1
```

`fixtures: true` builds the site from the fake bundles instead.

Topics, titles and stats come from the bundles; an entry holds only the
pointer and curation flags.

### 6.3 Build

| Step | Rule |
|---|---|
| Trigger | push to `main`, `repository_dispatch` from a CAA release workflow, weekly |
| Fetch | release asset per entry; cached by `repo@release` |
| Verify | `schema.json` of a supported version; eligibility (§6.4) |
| Parse | `reconstructions/main.argdown` with `@argdown/node` (resolves includes) at build time, not in the browser |
| Render | Astro, static output |
| Deploy | GitHub Pages |

The gallery supports every bundle schema version it has a renderer for;
an unsupported version fails the build for that entry only.

### 6.4 Eligibility

| Gate | Source |
|---|---|
| CAA repository is public | GitHub API at fetch |
| Every corpus file has a citation | `manifest.corpus` |
| Run stats present | `manifest.runs` |

Failing checks do not exclude an entry (§12 Q5):

- The tile shows a failing badge and the failed check groups.
- The index hides failing entries by default; a filter shows all.
- Variant comparison pages always show every entry of the group.

## 7. Site

### 7.1 Pages

| URL | Content |
|---|---|
| `/` | Tiles, filters |
| `/caa/<owner>-<repo>-<release>/` | Overview |
| `…/map/` | Interactive map |
| `…/arguments/<slug>/` | One reconstruction |
| `…/corpus/<doc>/` | Annotated spans, linked to the full text in the repository |
| `…/process/` | Spec settings, RFCs, runs |
| `/variants/<corpus-hash>/` | Side-by-side comparison of a variant group |

### 7.2 Tile

Two columns on wide screens, one on narrow.

| Element | Source |
|---|---|
| Title, topic tags | `manifest` |
| Corpus | number of texts, words |
| Map thumbnail | rendered by the gallery from the Argdown map |
| Arguments, claims, relations, formalized share | `manifest.stats` |
| Models | `manifest.runs` (default model; per role on hover) |
| Template version, date | `manifest.template`, `manifest.runs` |
| Checks badge | `manifest.checks.all_validate` |
| Variants | link if the variant group has more than one entry |

Filters: topic, model, template version, profile, language, checks
(passing only by default).

### 7.3 Detail page

| Section | Content |
|---|---|
| Overview | Summary, citations, authors, headline stats, checks, link to the repository at the release tag |
| Map | Argdown's own export (`export-dot`, `export-svg`, `export-web-component`) as an `<argdown-map>` web component, with map and source views and zoom; a small Argdown plugin colours nodes and edges from `checks/verdicts.json` (formalized and passing, failing or ungrounded, not reconstructed) |
| Arguments | Premise-conclusion structure, inference tree and formalization from the parsed Argdown; Z3 verdicts from `checks/verdicts.json` |
| Corpus | Annotated spans in source order, with links to map nodes and to the full text in the repository |
| Evaluate | Attributes A–E with check outcomes |
| RFCs | Project RFCs with decisions and principal approvals (`process/rfcs/`) |
| Runs | Sessions by role over time, tokens by model, human turns; estimated cost from `prices.yaml`, marked as estimate |

All map rendering (Argdown export, colours, thumbnail) is gallery code
(§12 Q4), built on Argdown's export and web component. Rendering changes apply to every past bundle.

## 8. Relation to other RFCs

| RFC | Relation |
|---|---|
| 0011 | Not assumed. Once it is implemented, an amendment covers: reading `work/` from the work repository, decisions and abandoned options, history, joining commits to runs |
| 0014 §3 | `runs/` and `showcase.yaml` are both principal-owned and denied to roles |
| 0014 §5 | Run stats, generated at export, fill the tile's process fields |
| 0014 Q3 | Cost computed in the gallery from `prices.yaml` |
| 0014 Q5 | Approvals shown from `process/rfcs/` |
| 0016 | Template paths under `harness/` (§9) |
| 0017 | Independent; meta nodes are not distinguished in the bundle |

## 9. Changes

Template:

| File | Change |
|---|---|
| `harness/toolkit/src/showcase/` | New: export (§4.1), verdicts (§4.5), bundle schema |
| `harness/toolkit/src/reconstruction.ts`, `alignment.ts`, `all.ts` | `checkFileRaw`, `groundingVerdicts`, exported `runAll` and report builders (§4.5); no change to command output |
| `harness/toolkit/src/modules.ts` | Registers `showcase` |
| `harness/toolkit/tests/showcase.test.ts`, `output-stable.test.ts` | Checks of §13; snapshots of recipe output |
| `justfile` | `showcase-export` |
| `harness/agents/manifest.yaml` | `showcase-export` under `principal` |
| `harness/adapters/manifest.ts`, `lint.ts` | `showcaseGrants`: fails if a role grants `showcase.yaml`, `showcase/`, `showcase.tar.gz` or `showcase-export` |
| `method/templates/showcase.yaml` | Template for §3; the export points to it if `showcase.yaml` is missing |
| `.gitignore` | `showcase/`, `showcase.tar.gz` |
| `method/guidelines/invariants.md` | `showcase.yaml`, `showcase/` off limits |
| `harness/adapters/opencode-v2/e2e.sh` | Runs `showcase-export`; keeps the bundle |
| `docs/recipes.md`, `docs/setup.md` | Export and release steps (§5) |

Gallery repository: new, as in §6.

## 10. Alternatives

| Alternative | Why not |
|---|---|
| Gallery checks out CAAs (submodules) and runs the toolkit | Needs every toolkit version; heavy CI; submodule friction for contributors |
| Each CAA publishes its own Pages site | Pages drift apart in look and features; no common filters or variants |
| Bundle committed as `showcase/` in the main repository | Generated copies of `work/` in the history; release assets are immutable |
| Citation in corpus front matter | Shifts corpus lines that annotations point to; `corpus/` is immutable |
| Corpus texts in the bundle, with a licence and text policy per file | The full text is already public in the CAA repository; licence handling stays with its owner |
| Gallery builds bundles on demand from a ref | Same as the first row |
| JSON export of map model and argument structures | Duplicates Argdown; Argdown's own tools already parse and map it |
| Per-argument verdicts in the `stats` of `formalization validate` | Printed in text output; longer recipe output for agents |

## 11. Risks

| Risk | Mitigation |
|---|---|
| Failing analysis taken at face value | Badge with failed check groups; hidden on the index by default |
| Copyrighted source texts published | No corpus files in the bundle; spans only, linked to the public repository, whose owner is responsible (§4.3) |
| Bundle schema drift | Versioned schema; gallery keeps a renderer per version |
| Gallery overlays disagree with the toolkit's checks | Overlays read verdicts from `checks/verdicts.json`, never recompute them; fixture bundles per schema version |
| Argdown version drift | `built` records the `@argdown/node` version; the gallery pins a compatible major version |
| Z3 timeout makes exports differ | One check pass per export; a timeout is recorded as `fail` with its message |
| Gallery map looks different from `just map-export` | Accepted; the gallery map is the public view |
| Large maps unreadable | Sections, filters by component, static thumbnail |
| Leaks from `work/` | Allow-list only (§4.2) |
| Stale prices | Cost marked as estimate; tokens are the primary measure |
| Deleted or private CAA repositories | Gallery caches fetched bundles; build fails only for that entry |

## 12. Open questions

1. ~~**Bundle delivery.**~~ Resolved: release asset (§5). Immutable;
   no generated copies in the repository.
2. ~~**Organization and URL.**~~ Resolved: start under `debatelab`.
   Gallery `debatelab/argunauts-gallery`
   (`debatelab.github.io/argunauts-gallery`); CAA repositories
   `debatelab/caa-<topic>`. A later move to an own organization or a
   custom domain keeps GitHub's redirects.
3. ~~**Excerpts.**~~ Resolved, superseded by Q7: spans only (§4.3).
4. ~~**Shared viewer.**~~ Resolved: gallery only. The gallery parses the
   bundle's Argdown and generates DOT, overlays and thumbnails from it and
   `checks/verdicts.json`; the template ships no rendering code. RFC 0006
   solves its rendering separately.
5. ~~**Failing CAAs.**~~ Resolved: listed with a failing badge; hidden
   on the index by default, always shown on variant pages (§6.4).
6. ~~**Release tag in `id`.**~~ Resolved: tag first. The export reads the
   `showcase-<n>` tag at `HEAD` and refuses without exactly one (§4.1, §5).
7. ~~**Licences.**~~ Resolved: no licence handling. The gallery lists
   public repositories only; bundles carry annotated spans, never corpus
   files, and link to the full text in the repository. Licence and
   copyright are the repository owner's responsibility (§4.3).

## 13. Checks

| Check | Pass |
|---|---|
| Export on `method/examples/censorship` | In a temporary git repository built from the example, with fixture `spec.md`, `runs/` and `showcase.yaml`: bundle validates against `schema.json` |
| Verdicts | `verdicts.json` of the example has a verdict for every argument; formalized arguments `pass` validity |
| Agent tools unchanged | Text output of `formalization-validate`, `alignment-validate`, `all-validate` on the example identical before and after |
| Plain Argdown | `@argdown/node` without harness plugins parses the bundle's `main.argdown` |
| Allow-list test | No file outside §4.2 in the bundle |
| Spans | No corpus file in the bundle; every span in `annotations/*.json` matches the corpus at its `lines` |
| Dirty tree | Export refuses uncommitted changes in `corpus/`, `work/`, `runs/`, `showcase.yaml` |
| Tag | Export refuses without exactly one `showcase-<n>` tag at `HEAD` |
| Determinism | Two exports of the same commit differ only in `built` |
| Gallery build | Fixture bundles of two schema versions render; entry of a private repository skipped with a message |
| e2e | `showcase.tar.gz` in `$E2E_DIR`; eligible once `showcase.yaml` is filled in |
