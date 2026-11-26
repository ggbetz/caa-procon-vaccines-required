# System overview

| Part | Figures |
|---|---|
| [The system](#the-system) | [Artifacts and owners](#1-artifacts-and-owners), [Agents](#2-agents), [A run](#3-a-run), [Milestones](#4-milestones) |
| [The method](#the-method) | [Concepts](#5-concepts), [Framework of reference](#6-framework-of-reference), [Quality control](#7-quality-control) |
| [Configuring a project](#configuring-a-project) | [Spec and plan](#8-spec-and-plan), [Changing the spec](#9-changing-the-spec) |
| [Internals](#internals) | [Skills](#10-skills), [How the agents are built](#11-how-the-agents-are-built) |

## The system

### 1. Artifacts and owners

One lane per owner. Each file in `work/` has exactly one agent that writes it ([invariants.md §1](../method/guidelines/invariants.md)).

```mermaid
---
config:
  theme: redux-color
  look: neo
  flowchart:
    nodeSpacing: 20
    rankSpacing: 20
---
swimlane-beta TB
  subgraph pm [project-manager]
    plan["plan.md"]
    lessons["LESSONS_LEARNED.md"]
  end
  subgraph gs [governance-steward]
    rfcs["rfcs/"]
    spec["spec.md"]
    constraints["constraints/*.cue"]
  end
  subgraph you [principal]
    method(["method/"])
    corpus(["corpus/*.md"])
  end
  subgraph ann [annotator]
    synopsis["synopsis.md"]
    annotations["annotations/*.yml"]
    annotated["annotated/*.xml"]
  end
  subgraph mp [mapper]
    mapfile["map.argdown"]
  end
  subgraph rec [reconstructor]
    main["main.argdown"]
    args["arguments/*.argdown"]
  end

  method -->|profile| spec
  rfcs -->|changes| spec
  spec -->|goals| plan
  corpus --> synopsis
  corpus --> annotations
  annotations -->|render| annotated
  annotations ---|labels, annotation_ids| mapfile
  mapfile ---|labels, grounding| args
  main -.->|include| mapfile
  main -.->|include| args
```

| Path | Owner | Contents |
|---|---|---|
| `corpus/`, `method/` | principal | Source texts; guidelines, schemas, profiles, templates, examples |
| `work/spec.md`, `work/rfcs/`, `work/constraints/` | governance-steward | What the analysis must achieve; decisions on it; project CUE constraints |
| `work/plan.md`, `work/LESSONS_LEARNED.md` | project-manager | Tasks and milestones; problems and tooling feedback |
| `work/synopsis.md`, `work/annotations/`, `work/annotated/` | annotator | Synopsis; annotations; renderings |
| `work/reconstructions/map.argdown` | mapper | Argument map |
| `work/reconstructions/main.argdown`, `arguments/` | reconstructor | Entry point; reconstructions and formalizations |
| `work/tmp/` | shared | Scratch files |

Annotations, map and reconstructions are the three components of the CAA. They share labels and are cross-linked: map and reconstructions carry `annotation_ids`, and map edges are grounded in the reconstructions. `just alignment-validate` checks the links. The review-lead and the research-assistant own nothing.

### 2. Agents

```mermaid
---
config:
  theme: redux-color
  look: neo
---
agentflow-beta LR
  run["opencode run"]@{ shape: input }
  tab["Shift+Tab in opencode"]@{ shape: input }
  global
    spec["work/spec.md"]@{ shape: refdoc }
    plan["work/plan.md"]@{ shape: refdoc }
    method["method/"]@{ shape: refdoc }
  end
  connector docs["Docs MCP: Argdown, Z3, SMT-LIB, CUE, Context7"]
  connector web["Web"]

  flow onb["onboarding"]
    t_onb["Tailor the spec with you"]@{ shape: task }
  end
  flow pm["project-manager"]
    t_pm["Plan, delegate, integrate"]@{ shape: task }
  end
  flow gs["governance-steward"]
    t_gs["Spec, RFCs, constraints"]@{ shape: task }
  end
  flow ann["annotator"]
    t_ann["Synopsis, annotations"]@{ shape: task }
  end
  flow mp["mapper"]
    t_mp["Argument map"]@{ shape: task }
  end
  flow rec["reconstructor"]
    t_rec["Reconstructions, formalizations"]@{ shape: task }
  end
  flow rl["review-lead"]
    t_rl["Checks, review"]@{ shape: task }
  end
  flow ra["research-assistant"]
    t_ra["Look-ups, critic pass"]@{ shape: task }
  end
  onb@{ view: "collapsed" }
  pm@{ view: "collapsed" }
  gs@{ view: "collapsed" }
  ann@{ view: "collapsed" }
  mp@{ view: "collapsed" }
  rec@{ view: "collapsed" }
  rl@{ view: "collapsed" }
  ra@{ view: "collapsed" }

  tab --> t_onb
  run --> t_pm
  t_pm --> t_gs & t_ann & t_mp & t_rec & t_rl & t_ra
  t_onb --> t_ra
  t_gs --> t_ra
  t_rl --> t_ra
  t_onb -.- method
  t_pm -.- plan
  t_rl -.- spec
  t_mp -.- docs
  t_rec -.- docs
  t_ra -.- docs
  t_ra -.- web
```

| Agent | Mode | Does | Delegates to |
|---|---|---|---|
| project-manager | primary | Plans, delegates, integrates; never edits artifacts | all subagents |
| onboarding | primary, optional | Interviews you, writes spec and charter | research-assistant |
| governance-steward | subagent | Spec, RFCs, project constraints | research-assistant |
| annotator | subagent | Synopsis, annotations | annotator, research-assistant |
| mapper | subagent | Argument map | research-assistant |
| reconstructor | subagent | Reconstructions, formalizations | reconstructor, research-assistant |
| review-lead | subagent | Runs the checks, reviews; writes nothing | annotator, mapper, reconstructor, research-assistant |
| research-assistant | subagent | Searches corpus, method, work, docs and web; critic pass | research-assistant |

Each agent reads, writes and runs only what [harness/agents/manifest.yaml](../harness/agents/manifest.yaml) grants it. Recipes per agent: [recipes.md](recipes.md#all-recipes).

### 3. A run

A run is one project-manager session: step 1 once, then steps 2–5 in cycles until the analysis is complete. A session that ends early is followed by a new run, which resumes from `work/plan.md` ([README](../README.md#6-run-the-analysis)).

```mermaid
---
config:
  theme: redux-color
  look: neo
---
agentflow-beta TB
  cmd["opencode run"]@{ shape: input }
  flow session["project-manager session"]
    assess["1 Assess: spec, plan, RFCs, CI snapshot"]@{ shape: task }
    select["2 Select 1 to 3 tasks"]@{ shape: task }
    delegate["3 Delegate, mark in progress"]@{ shape: task }
    flow subagents["subagents"]
      work["Edit own files, run own checks, report"]@{ shape: task }
    end
    integrate["4 Integrate: tick or reopen"]@{ shape: task }
    update["5 Record state: plan, lessons"]@{ shape: task }
  end
  subagents@{ view: "collapsed" }
  done{"all-validate green and no open milestone?"}
  complete["Analysis complete"]@{ shape: task }

  cmd --> assess --> select --> delegate --> work --> integrate --> update
  update -- next cycle --> select
  update -- session ends --> done
  done -- no, next run --> assess
  done -- yes --> complete
```

| Step | Detail |
|---|---|
| Assess | Reads `work/spec.md`, `work/plan.md`, RFCs, the charter; gets a check snapshot from the review-lead; ticks or resets in-progress tasks |
| Delegate | Names the skills the task needs; after a cut-off report or red checks the task stays in progress and goes out again, split smaller |
| Integrate | A task is done only on green checks or the review-lead's confirmation |
| Update | Records decisions, review follow-ups and tooling feedback |

### 4. Milestones

The milestones of the shipped plan template ([method/templates/plan.md](../method/templates/plan.md)). The project-manager may reword, split, merge or add milestones; a project may start from its own plan ([§8](#8-spec-and-plan)).

```mermaid
---
config:
  theme: redux-color
  look: neo
---
stateDiagram-v2
  direction TB
  state "M0 Initialized" as M0
  state "M1 Corpus surveyed" as M1
  state "M2 First aligned slice" as M2
  state "M3 First end-to-end slice" as M3
  state "M4 Key arguments formalized" as M4
  state "M5 Whole corpus covered" as M5
  state "M6 Baseline quality" as M6
  state "M7 Spec fully met" as M7
  state "R Restructuring" as R
  [*] --> M0
  M0 --> M1
  M1 --> M2
  M2 --> M3
  M3 --> M4
  M4 --> M5
  M5 --> M6
  M6 --> M7
  M7 --> [*]
  M6 --> R : major finding accepted
  M7 --> R : major finding accepted
  R --> M6 : all-validate green, finding resolved
```

| Milestone | Reached when |
|---|---|
| M0 | `corpus-lint` green; working files in place |
| M1 | Coarse synopsis |
| M2 | Annotations and map for a first slice; `annotation-*`, `map-*`, `alignment-validate` green |
| M3 | 1–3 reconstructions, not formalized; plus `reconstruction-lint`, `reconstruction-validate` |
| M4 | Formalizations as the spec requires; plus `formalization-lint`, `formalization-validate` |
| M5 | `all-validate` green for the whole corpus |
| M6 | As M5, and the review report answers every judgment question at baseline quality |
| M7 | As M6, against the full spec |
| R&lt;n&gt; | Opened by an accepted major review finding; closes when `all-validate` is green and the review-lead confirms the finding resolved |

Reaching M3 or M4 may reopen synopsis, annotations or map: that is new tasks, not a milestone going back.

## The method

### 5. Concepts

```mermaid
---
config:
  theme: redux-color
  look: neo
  flowchart:
    nodeSpacing: 20
    rankSpacing: 20
---
swimlane-beta TB
  subgraph ann [annotations]
    cfile(["Corpus file"])
    section["Section S-…<br>span, title, summary"]
    aitem["Argument A-…<br>span, labels"]
    citem["Claim C-…<br>span, labels"]
  end
  subgraph mp [map]
    group["Group: subdebate"]
    anode["Argument &lt;…&gt;<br>gist, annotation_ids"]
    claim["Claim […]<br>proposition, annotation_ids"]
  end
  subgraph rec [reconstructions]
    argument["Argument &lt;…&gt;"]
    statement["Statement (n)<br>title, text"]
    formal["Formalization<br>SMT-LIB"]
    inference["Inference"]
    role["Role: premise,<br>intermediate or<br>final conclusion"]
  end

  cfile -->|annotated in| section
  section --> aitem
  section --> citem
  aitem <-->|supports, attacks| citem
  group -->|contains| anode
  anode <-->|supports, attacks| claim
  aitem ---|label, annotation_ids| anode
  citem ---|label, annotation_ids| claim
  anode -->|same title| argument
  argument -->|numbered| statement
  statement -->|formalized as| formal
  formal -->|"checked by Z3"| inference
  statement -->|"premise or conclusion of"| inference
  inference -->|gives| role
  claim -.-|"same title"| statement
```

Support and attack run between any two arguments or claims, in either direction: argument–argument, argument–claim, claim–argument, claim–claim. A statement with the same title as a map claim is that claim. Logical relations declared between statements in the argument files (`+>`, `><`, `->`) ground the map edges, checked by `just alignment-validate` ([argdown-reconstruction.md](../method/guidelines/argdown-reconstruction.md)).

| Component | File | Unit | Guideline |
|---|---|---|---|
| Synopsis | `work/synopsis.md` | Summary of the corpus's argumentation | skill [draft-synopsis](../harness/skills/draft-synopsis/SKILL.md) |
| Annotations | `work/annotations/<doc>.yml` | Section `S-`, argument `A-`, claim `C-`: a regex span with supports and attacks | [annotation.md](../method/guidelines/annotation.md) |
| Map | `work/reconstructions/map.argdown` | Claim `[…]`, argument `<…>`, support `+>`, attack `->`, groups | [argdown-mapping.md](../method/guidelines/argdown-mapping.md) |
| Reconstructions | `work/reconstructions/arguments/*.argdown` | Numbered premises and conclusions, inferences, SMT-LIB formalizations | [argdown-reconstruction.md](../method/guidelines/argdown-reconstruction.md) |

### 6. Framework of reference

[method/guidelines/framework_of_reference/](../method/guidelines/framework_of_reference/): the vocabulary in which a spec states its targets and a review judges an analysis.

```mermaid
---
config:
  theme: redux-color
  look: neo
---
mindmap
  root((CAA framework))
    Definitions
      Primary corpus
      Argumentative synopsis
      Annotation
      Argument map
      Logical reconstruction
      CAA
    Standard of rationality
      Reasoning types in focus
      Criterion of correct inference
      Target level of assessment
      Defeasibility and context
    Attributes
      A Scope, how much is charted
      B Scale, how fine the units are
      C Exactness, how precisely units are stated
      D Accuracy, how well it matches the corpus
      E Alignment, how well the components agree
```

Each attribute applies to synopsis, annotations, map and reconstructions. The spec sets a target per attribute and component; [attributes.yaml](../method/attributes.yaml) maps each attribute to checks and judgment questions.

### 7. Quality control

Which checks serve which attribute. Mechanical checks come from the recipes; judgment questions are answered by the review.

```mermaid
---
config:
  theme: redux-color
  look: neo
---
requirementDiagram
  requirement wellformed {
    id: W
    text: "Well-formedness, precondition"
  }
  requirement scope {
    id: A
    text: "How much of the corpus is covered"
  }
  requirement scale {
    id: B
    text: "How fine the units are"
  }
  requirement exactness {
    id: C
    text: "How precisely units are stated"
  }
  requirement accuracy {
    id: D
    text: "How well it matches the corpus"
  }
  requirement alignment {
    id: E
    text: "How well the components agree"
  }
  element lint {
    type: "all-lint"
  }
  element validate {
    type: "all-validate"
  }
  element stats {
    type: "all-stats"
  }
  element screens {
    type: "all-screen"
  }
  element review {
    type: "review-lead and critic pass"
  }
  lint - verifies -> wellformed
  stats - verifies -> scope
  review - verifies -> scope
  review - verifies -> scale
  validate - verifies -> exactness
  review - verifies -> exactness
  validate - verifies -> accuracy
  screens - verifies -> accuracy
  review - verifies -> accuracy
  validate - verifies -> alignment
  stats - verifies -> alignment
  review - verifies -> alignment
```

`just all-evaluate` lists, per attribute, the check outcomes, the stats and the open judgment questions. Screens run only if the spec enables `screening`; a flag is a reason to read the item, not a finding.

Review procedure ([review.md](../method/guidelines/review.md)):

| Step | Who | Output |
|---|---|---|
| 1. Checks | review-lead | `all-validate`, `all-evaluate`, `all-stats`, `all-screen` |
| 2. Critic pass | research-assistant | Expected CAA from spec and corpus; critique with evidence |
| 3. Judgment questions | review-lead | One answer per question, with evidence |
| 4. Flaw checklist | review-lead | Found or not found, per flaw |
| 5. Report | review-lead | Minor and major findings to the project-manager |

When sources disagree, the later one wins:

```mermaid
---
config:
  theme: redux-color
  look: neo
---
flowchart LR
  docs["Reference docs: method/guidelines/"] -->|overridden by| spec["work/spec.md"] -->|overridden by| checks["Machine checks: schemas, CLI, CUE, sandbox"]
```

## Configuring a project

### 8. Spec and plan

`work/spec.md` sets what the analysis must achieve. `work/plan.md` sets how and in what order.

```mermaid
---
config:
  theme: redux-color
  look: neo
---
flowchart LR
  subgraph what ["What: work/spec.md"]
    profiles@{ shape: docs, label: "method/profiles/: systematic, exegetic, constructive" }
    sources@{ shape: docs, label: "Textbooks in method/background/, your examples" }
    interview(["onboarding interview, optional"])
    hand(["edit by hand"])
    spec@{ shape: doc, label: "work/spec.md" }
    charter@{ shape: doc, label: "work/rfcs/0000-project-charter.md" }
    profiles -->|systematic is shipped| spec
    profiles --> interview
    sources -->|compile-method-source| interview
    interview --> spec
    interview --> charter
    hand --> spec
  end
  subgraph how ["How: work/plan.md"]
    template@{ shape: doc, label: "method/templates/plan.md" }
    own(["your own plan"])
    plan@{ shape: doc, label: "work/plan.md" }
    template -->|plan-init| plan
    own --> plan
  end
  charter -->|Follow-ups for the Plan| plan
  constraints@{ shape: doc, label: "work/constraints/*.cue" }
  models@{ shape: doc, label: "models.yaml" }
  run(["the run"])
  spec --> run
  plan --> run
  constraints -->|map-validate, annotation-validate| run
  models -->|model per role| run
```

| File | Sets | Set by | During the run |
|---|---|---|---|
| `work/spec.md` | Goals, attribute targets, rationality standard; front matter `profile`, `formalize`, `approve_breaking_changes`, `screening` | shipped (systematic), onboarding, or you | governance-steward, through RFCs ([§9](#9-changing-the-spec)) |
| `work/plan.md` | Milestones, tasks, order, first slice | template via `plan-init`, your own plan, charter follow-ups | project-manager, freely; milestones must track the spec |
| `work/constraints/*.cue` | Project-specific checks on map and annotations | governance-steward | governance-steward |
| `models.yaml` (or `models.local.yaml`) | Providers, models, model per role | you | — ([environment.md](environment.md#models)) |

### 9. Changing the spec

```mermaid
---
config:
  theme: redux-color
  look: neo
---
sequenceDiagram
  autonumber
  actor P as principal
  participant O as onboarding
  participant A as any agent
  participant PM as project-manager
  participant GS as governance-steward
  participant S as work/spec.md
  opt before content work
    P->>O: interview
    O->>S: write spec and charter
  end
  A->>PM: report a spec problem
  PM->>GS: governance task
  alt clarifying
    GS->>S: edit
  else breaking
    GS->>GS: write RFC in work/rfcs/
    opt approve_breaking_changes is true
      GS-->>PM: approval needed
      PM-->>P: ask
      P-->>PM: approve
      PM-->>GS: approved
    end
    GS->>S: apply RFC
  end
  GS-->>PM: report
  PM->>PM: re-plan affected work
```

| Change | Example | Route |
|---|---|---|
| Clarifying | Sharper wording, examples, explicit assumptions | governance-steward edits the spec |
| Breaking | New goals, attribute targets or rationality standard | RFC; your approval only if `approve_breaking_changes: true` |

After content work has started, onboarding decisions change through the RFC route, not by running onboarding again ([invariants.md §4](../method/guidelines/invariants.md)).

## Internals

### 10. Skills

Production and review skills, by agent and stage. Not shown: `read-annotation`, `read-argdown`, `read-markdown` (navigation, most agents) and `validate-annotations`, `validate-argdown`, `validate-inferences`, `validate-alignment` (checks, producers and review-lead).

```mermaid
---
config:
  theme: redux-color
  look: neo
  flowchart:
    nodeSpacing: 20
    rankSpacing: 20
---
swimlane-beta TB
  subgraph onb [onboarding]
    onboard[onboard-project]
  end
  subgraph gs [governance-steward]
    compile[compile-method-source]
    encode[encode-constraints]
  end
  subgraph ann [annotator]
    synopsis[draft-synopsis]
    partition[partition-into-sections]
    mark[mark-argumentation]
    wire[wire-relations]
    aann[align-annotations]
  end
  subgraph mp [mapper]
    sketch[sketch-argument-map]
    splitn[split-merge-argument-nodes]
    theses[differentiate-theses]
    group[group-subdebates]
    wording[refine-node-wording]
    reconcile[reconcile-relations]
    amap[align-map]
  end
  subgraph rec [reconstructor]
    pcs[reconstruct-first-pcs]
    tree[refine-inference-tree]
    valid[revise-validity-relevance]
    splita[split-merge-arguments]
    formal[formalize-smtlib]
    plaus[check-premise-plausibility]
    dial[check-dialectical-function]
    arec[align-reconstruction]
  end
  subgraph ra [research-assistant]
    critique[critique-caa]
  end
  subgraph rl [review-lead]
    screens[read-screens]
  end

  onboard -->|loads| compile
  synopsis --> partition --> mark --> wire
  wire --> sketch
  sketch --> splitn --> theses --> group --> wording
  sketch --> pcs
  pcs --> tree --> valid --> splita --> formal
  wording --> reconcile
  valid --> plaus --> dial
  dial --> reconcile
  reconcile --> amap
  amap --- aann
  amap --- arec
  formal --> critique
  dial --> critique
  critique --> screens
```

`encode-constraints` runs when a convention is stable enough to check: the governance-steward writes it as CUE in `work/constraints/`. Skills live in [harness/skills/](../harness/skills/); which agent may load which is set in [harness/agents/manifest.yaml](../harness/agents/manifest.yaml).

### 11. How the agents are built

```mermaid
---
config:
  theme: redux-color
  look: neo
---
flowchart LR
  subgraph src ["Sources"]
    manifest@{ shape: doc, label: "harness/agents/manifest.yaml" }
    roles@{ shape: docs, label: "harness/agents/roles/*.md" }
    skills@{ shape: docs, label: "harness/skills/*/SKILL.md" }
    models@{ shape: doc, label: "models.yaml" }
  end
  adapter[["harness/adapters/opencode-v2"]]
  subgraph gen ["Generated, gitignored"]
    config@{ shape: doc, label: "opencode.jsonc" }
    agents@{ shape: docs, label: ".opencode/agents/*.md" }
    dcp@{ shape: doc, label: ".opencode/dcp.jsonc" }
  end
  opencode(["opencode"])
  subgraph tools ["Toolchain"]
    just[["justfile recipes"]]
    caa[["toolkit: caa CLI"]]
    ext["Argdown, Z3, CUE, xmllint, ftfy, qmd"]
  end
  server["Decision server for screens"]
  mcp["Docs MCP servers"]
  src -->|make generate| adapter --> gen --> opencode
  opencode -->|just recipe| just --> caa --> ext
  caa -.->|all-screen| server
  opencode -.-> mcp
```

| Part | Contents | Docs |
|---|---|---|
| Sources | Roles with their files, recipes, skills, delegation; prompts; skills; models | [adapters.md](adapters.md) |
| Adapter | Generates the opencode config and its permission rules | [adapters.md](adapters.md#permissions-in-opencode-v2) |
| Toolchain | Recipes wrap the `caa` CLI, which runs the checks | [recipes.md](recipes.md), [harness/toolkit/README.md](../harness/toolkit/README.md) |
