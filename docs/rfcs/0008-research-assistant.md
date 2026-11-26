---
title: "RFC 0008: Research assistant"
status: implemented
owner: principal (template maintainer)
---

# RFC 0008: Research Assistant

## Status

**Implemented (2026-11-13).** Decisions in §7 and §8; all changes of §7 in
place. Follow-up: vector or hybrid search (§8, 5).

## Terms

| Term | Meaning |
|---|---|
| caller | The role that delegates a research request (annotator, mapper, reconstructor, review-lead, …) |
| request type | What the caller asks for (§3) |
| source | Where an answer can come from (§4) |
| outside knowledge | Anything not in `corpus/`, `work/` or `method/`: docs servers, web, model memory |

## 1. Problem

`agents/roles/research-assistant.md` describes working habits (search before
reading, report sources, stop early). It does not say:

| Missing | Effect |
|---|---|
| Which source answers which request | The assistant chooses ad hoc, often web or memory before `method/` |
| How to search local sources | Search is `grep`/glob over files; no ranked or semantic search |
| How to weigh conflicting sources | `invariants.md` §0 orders reference docs < spec < machine checks only; corpus, docs servers, web and memory are unranked |
| What a finding must carry | Callers get prose; source and kind of evidence are not always clear |

Local sources are uneven: `corpus/` is 16K in the demo project but grows per
project; `method/` is about 1 MB, of which 716K is one textbook
(Bowell & Kemp; the full text was later removed for copyright, see
`background/critical_thinking/index.md`). Neither is searchable beyond
string matching.

## 2. Aim

1. **Search tools for every local source**, next to the existing MCP docs
   servers.
2. **Routing:** each request type has a first source and a fallback.
3. **Reconciliation:** one rule for conflicting sources, consistent with
   `invariants.md` §0.
4. **Typed findings:** each finding states source, kind of evidence and
   confidence.

## 3. Request types

Taken from the delegation lines in the roles and skills today.

| Request type | Typical caller (skill) |
|---|---|
| **Corpus survey:** where and how the text says X | annotator, mapper (partition-into-sections, wire-relations, check-premise-plausibility) |
| **Project state:** what the analysis already has | project-manager, review-lead |
| **Method:** how the method treats X (units, relations, framework of reference, rationality standard) | annotator, mapper, reconstructor (wire-relations, differentiate-theses, refine-inference-tree, refine-node-wording) |
| **Tool syntax:** Argdown, SMT-LIB / Z3, CUE | mapper, reconstructor, governance-steward (formalize-smtlib, encode-constraints) |
| **Background:** domain facts, logical theory, literature | reconstructor (check-premise-plausibility, formalize-smtlib) |
| **Critic pass:** fresh-context critique of the CAA (RFC 0009) | review-lead (critique-caa) |

## 4. Sources and routing

| Source | Tool | First for | Fallback for |
|---|---|---|---|
| `corpus/` | `just search-corpus` | corpus survey | — |
| `work/` | `just *-inspect`, `*-stats`; `just search-work` | project state | corpus survey (existing annotations) |
| `method/guidelines/`, `method/examples/` | `just search-method` | method | tool syntax (project conventions) |
| `method/background/` | `just search-method` | background | method |
| MCP docs servers (`argdown-docs`, `z3-docs`, `smtlib-docs`, `cue-lang-docs`, `context7`) | MCP | tool syntax | — |
| Web | web tools | — | background, tool syntax |
| Model memory | — | — | last resort; always flagged |

Rules:

- Local before outside: a method question goes to `method/` first, even when
  the web or memory has an answer.
- Search, then read: a qmd hit is followed by a targeted read of the passage,
  not the whole file.
- Examples are evidence of practice, not rules: `method/examples/` shows how
  a rule was applied; the guideline states the rule.

## 5. Reconciliation

Each source is authoritative in its own domain only:

| Question | Authority | Below it |
|---|---|---|
| What the text says | `corpus/` | `work/` annotations and synopsis, then anything else |
| How to analyse it | `invariants.md` §0: reference docs < `work/spec.md` < machine checks | `method/background/`, then outside knowledge |
| How a tool behaves | the tool (a `just *-validate` run is reported by the caller) | docs servers, then web, then memory |
| What is true outside the text | `method/background/`, then cited web sources | model memory |

- A conflict across domains is not resolved by the assistant: report both
  sides and the domain each belongs to.
- Outside knowledge never overrides the corpus on what the text says.
- Whether outside knowledge may inform a reconstruction (e.g. premise
  plausibility) is decided by the spec's rationality standard, not by the
  assistant; it reports, the caller decides.

## 6. Findings

Each finding in the report:

| Field | Values |
|---|---|
| claim | One sentence |
| source | `path:line`, MCP server + page, or URL |
| kind | `direct` (quoted or read) · `inferred` (from direct evidence) · `outside` (web, memory) |
| confidence | high · medium · low |

The report keeps its current frame: findings, open questions for the caller,
**Tooling feedback**.

## 7. Tooling: qmd

[qmd](https://github.com/tobi/qmd) indexes Markdown and text locally, with
keyword, vector and hybrid search. It is pinned in `toolkit/package.json`
and wrapped by the toolkit; agents reach it through recipes only.

| Recipe | Collection | Path | Refresh |
|---|---|---|---|
| `search-corpus <query>` | `corpus` | `corpus/` (`*.md`, `*.txt`, `*.argdown`) | incremental, before each query |
| `search-method <query>` | `method` | `method/` (same) | incremental, before each query |
| `search-work <query>` | `work` | `work/` (same, plus `*.yml`; without `tmp/`) | incremental, before each query |
| `search-index` | all | — | full rebuild (principal) |

- Index: one SQLite file per collection in `.cache/qmd/` (gitignored).
  With `--root DIR`: corpus is DIR's corpus, work is DIR itself, index in
  `DIR/.cache/qmd/`.
- Keyword search (BM25) only; no model download. Options: `--mode keyword`
  (the only mode in v1), `--limit N`.
- Query: terms ANDed and stemmed (qmd's FTS5 syntax); a multi-word
  argument is a phrase.
- Hits are report rows: `file`, `line`, the matching line; up to 5 lines
  per file, then a count. A file that matches with no single matching line
  gets a row without `line`. `--json` as for every recipe.
- Granted to the research-assistant only.

Changes:

| File | Change |
|---|---|
| `agents/roles/research-assistant.md` | Request types (§3), routing (§4), reconciliation (§5), findings (§6) |
| delegation lines in `agents/roles/`, `skills/` | Name the request type (§3) |
| `agents/manifest.yaml` | `search-corpus`, `search-method`, `search-work` for research-assistant; `search-index` for the principal |
| `toolkit/` | `search` module, qmd dependency, `env-doctor` check, tests |
| `justfile` | `search-*` recipes |
| `.gitignore` | `.cache/qmd/` |
| `docs/recipes.md`, `docs/environment.md` | New recipes, qmd |

## 8. Decisions

| Question | Decision |
|---|---|
| 1. MCP server or recipes? | Recipes (option B): same shell rule, lint and probe as every other tool; grants per collection |
| 2. Index `work/`? | Yes; `search-work` refreshes the collection before each query, so hits are never stale |
| 3. Search for other roles? | No; research-assistant only for now |
| 4. Measure benefit? | No |
| 5. Embedding model? | None in v1: keyword search only. Follow-up: `--mode vector\|hybrid` with `search-index --embed` |
| 6. Caller names the request type? | Yes: each delegation line names its type, e.g. "consult `research-assistant` (**method**: …)"; an untyped request is classified by the assistant, which states the type in its report |
