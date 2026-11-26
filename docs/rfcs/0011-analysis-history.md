---
title: "RFC 0011: Analysis history and decision branches"
status: draft
owner: principal (template maintainer)
---

# RFC 0011: Analysis History and Decision Branches

## Status

**Draft.** Problem, aim and design (§1–§6); open questions in §9; nothing
implemented.

## Terms

| Term | Meaning |
|---|---|
| work repository | A git repository holding `work/` only: `GIT_DIR=.work-git`, `GIT_WORK_TREE=work` |
| main repository | The template checkout (toolkit, `method/`, agents, adapters) |
| decision | An open choice in the analysis with two or more options (slicing, reading of a passage, one argument or two, gap-filling premise) |
| option branch | A branch of the work repository that explores one option of a decision |
| return point | A commit or tag of the work repository the analysis can go back to |

## 1. Problem

- `work/` holds one current state. Earlier states exist only in the main
  repository's history, mixed with toolkit commits; no role can read them.
- `work/plan.md` is a task queue. Revision is possible (reopen tasks, R<n>
  milestones), alternatives are not: an option cannot be explored, set
  aside and resumed.
- Dead ends leave no trace. Agents remember nothing between sessions, so a
  rejected reading can be tried again.
- Backtracking exists only inside one reconstructor session
  (`agents/roles/reconstructor.md`).

## 2. Aim

1. Any earlier state of `work/` can be inspected, compared and restored.
2. Each decision is recorded with its options, their status and the reason
   an option was abandoned.
3. One option at a time is explored on its own branch; switching back to an
   earlier decision point is one step.
4. The sandbox stays intact: no role gains a way to run code, write files
   it does not own, or reach outside the project.

Not in scope: parallel exploration of several options at once, merging two
alternative maps.

## 3. Work repository

- `work/` gets its own git repository, `.work-git/`, created by setup
  (§6).
- The main repository ignores `work/` and `.work-git/`.
- History, branches and tags of the work repository concern the analysis
  only.

## 4. `just git`

### 4.1 Access

Only the project-manager may run `just git`. Specialists get earlier
versions through their assignment, or as a file in `work/tmp/` written from
`just git show <rev>:<path>`.

### 4.2 Wrapper

The recipe calls git with a fixed environment and fixed options:

| Setting | Value |
|---|---|
| `GIT_DIR`, `GIT_WORK_TREE` | `.work-git`, `work` |
| `GIT_CONFIG_GLOBAL`, `GIT_CONFIG_SYSTEM` | `/dev/null` |
| `core.hooksPath` | `/dev/null` |
| `core.pager` | `cat` |
| diff | `--no-ext-diff`, `--no-textconv` |

`.work-git/` is outside every role's read and write permissions.

### 4.3 Subcommands

| Subcommands | Rule |
|---|---|
| `log`, `diff`, `show`, `status`, `blame`, `branch` (list), `tag` (list) | allowed |
| `commit`, `tag <name>`, `branch <name>`, `switch`, `restore`, `merge` | allowed; `switch`, `restore`, `merge` only on a clean tree (§9 Q1) |
| `reset --hard`, `clean`, `branch -D`, `rebase`, `commit --amend`, `push`, `remote`, `config`, `filter-*`, `gc --prune` | refused |
| any subcommand | refused with `-c`, `--exec`, `--output`, `--upload-pack`, `--git-dir`, `--work-tree`, or a path outside `work/` |

Everything not listed is refused.

## 5. Decisions in the plan

### 5.1 Section "Open decisions"

New section in `method/templates/plan.md`:

```markdown
# Open Decisions

- **D2** B.1/B.2: one argument or two? (raised: mapper, 2026-11-12)
  - a) two arguments — chosen; branch `main`
  - b) one argument, example as illustration — abandoned; branch `d2-b`;
    reason: loses the precedent link used by C.4
```

| Field | Values |
|---|---|
| ID | `D<n>` |
| option status | `open`, `exploring`, `chosen`, `abandoned`, `paused` |
| branch | `d<n>-<letter>` for options off the main line |
| reason | one line, required for `abandoned` and `paused` |

### 5.2 Rules

- At most one option is `exploring` at a time; it is the checked-out
  branch.
- Before exploring an option: commit, tag the decision point
  `d<n>-start`, create and switch to the option branch.
- Switching options happens only between delegations, never while a
  specialist is working.
- An abandoned option keeps its branch. The plan records the reason.
- Choosing an option off the main line: merge it into `main`, or make it
  the new main line (§9 Q4).
- `plan.md` lives in `work/` and so in every branch; each branch's plan
  shows that branch's state. The decision section is carried across
  branches (§9 Q3).

### 5.3 Commits

The project-manager commits after each completed delegation. Message:
`<decision/option or milestone>: <task>`, e.g.
`D2/b: map ch. 2 as single argument`.

### 5.4 Milestones and checks

- Milestones measure the chosen line.
- On an option branch, checks may be red, as in an open R<n> milestone.
- Merging an option into `main` requires `just all-validate` green.

### 5.5 Raising decisions

Specialists and the review-lead propose decisions in their reports
(question, options, recommendation). The project-manager records them.

## 6. Changes

| File | Change |
|---|---|
| `justfile`, `toolkit/` | `git` recipe and wrapper (§4) |
| setup recipe | create `.work-git`, initial commit of `work/` |
| `.gitignore` | `work/`, `.work-git/` (§9 Q5) |
| `method/templates/plan.md` | section "Open decisions" (§5.1) |
| `method/guidelines/invariants.md` | `.work-git/` off limits; commit and switch rules |
| `agents/roles/project-manager.md` | git use, decision log, switch only between delegations |
| `agents/roles/*.md` | propose decisions in reports |
| `adapters/*` permissions | `just git` for project-manager only; `.work-git/` denied for all |
| `adapters/opencode-v2/e2e.sh` | commit into the work repository |
| `docs/recipes.md` | `just git` |

## 7. Alternatives

| Alternative | Why not |
|---|---|
| File-copy checkpoints in `work/checkpoints/` | Duplicates `work/`; reinvents diff and history |
| `just git` on the main repository, scoped by path | `commit`, `tag`, `switch`, `reset` act on the whole repository |
| `just git` for all roles | Writes through git bypass file ownership; shared working tree |
| Submodule for `work/` | Submodule friction for users and e2e |

## 8. Risks

| Risk | Mitigation |
|---|---|
| Wrapper misses an option that runs code | Allowlist of subcommands and options, not a denylist; tests |
| Project-manager forgets to commit | Commit after each delegation; status check at session start |
| Branches pile up | Archive abandoned branches as tags (§9 Q6) |
| Specialists lack history | Project-manager passes versions in `work/tmp/` |
| Decision section diverges across branches | §9 Q3 |

## 9. Open questions

1. **Uncommitted changes on `switch`/`restore`.** Refuse, or commit
   automatically first? Recommendation: commit automatically, message
   `auto: before switch to <branch>`.
2. **Approval for restoring old states.** Does `restore --source <old>`
   need the principal's approval, or is it routine once it only runs on a
   clean tree?
3. **Decision section across branches.** Each branch has its own
   `plan.md`, but the record of decisions should be one. Keep it in a
   separate file (`work/decisions.md`) that is copied to every branch on
   switch, or in the work repository's `main` only?
4. **Adopting an option.** Merge the option branch into `main`, or move
   `main` to it? Merge conflicts in Argdown files are likely.
5. **Shipped `work/` stubs.** The template ships `work/` stubs
   (`spec.md`, `rfcs/`, `tmp/`). If the main repository ignores `work/`,
   where do the stubs live: `method/templates/work/`, copied by setup?
6. **Archiving.** Keep abandoned branches, or turn them into tags
   (`abandoned/d2-b`) to keep `branch` output short?
7. **Specialists' read access.** Is `work/tmp/` hand-off enough, or do
   the review-lead and research-assistant need read-only `just git log`
   and `show`?
8. **Sharing and backup.** The work repository has no remote. Does the
   principal need an export recipe (bundle, archive) to share or back up
   an analysis?
9. **e2e.** Which commits does the e2e runner make, and does it inspect
   the work repository's history to evaluate a run?
