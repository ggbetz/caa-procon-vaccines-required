---
name: draft-synopsis
description: Draft or revise the argumentative synopsis (work/synopsis.md) of the primary corpus — a free-form structured summary that carves out the overall argumentative structure as an early, revisable interpretive hypothesis. Use before or alongside annotating extensive primary texts, to get an overview and set stable handles for the rest of the CAA.
---

# Drafting an Argumentative Synopsis

You produce and revise `work/synopsis.md`: the **argumentative synopsis** of the
primary corpus. Per the framework (`method/guidelines/framework_of_reference/Section-II_DEFINITIONS.md`),
this is a *free-form, natural-language* text that summarizes the argumentation —
it carves out the **overall argumentative structure** (main theses, lines of
support and attack, key debates), abstracts away from local rhetorical detail,
and is **not bound to the exact wording nor the linear order** of the corpus.

The synopsis is normally the **first step** in analysing an extensive text.
Its job is to give you (and the other agents) an overview and a working map
before you commit to annotations, argument maps, or reconstructions.
Treat it as an **interpretive hypothesis**: like the initial guess at a central
thesis, the text structure you propose can be partly modified or wholly
discarded as the reconstruction proceeds. Say so in the file — mark what is
provisional.

## What good looks like

A synopsis has two layers:

1. **Central thesis / key issues.** State, up front, the main thesis (or the
   central question and the competing answers) the corpus argues about. This is
   an interpretive hypothesis, so hedge it where the text underdetermines it.
2. **A detailed argumentative outline.** A finely structured table of contents
   of the corpus — sections and subsections, each with a *meaningful heading*
   and, wherever careful reading reveals it, the **presumed argumentative
   function** of the passage. Include a locator (line range, or page/paragraph
   if the text carries such references) for every entry so the outline stays
   traceable to the source.

Naming the *function* is the point that separates an argumentative outline from
an ordinary summary. Use a consistent functional vocabulary, e.g.: *main
argument*, *objection to X*, *refutation of the objection*, *concession*,
*illustrative example*, *historical evidence for X*, *interlude / digression*,
*introductory remark*, *recapitulation*.

## Procedure

1. **Read the whole corpus carefully — usually more than once.** You cannot
   outline what you have only skimmed. For long documents, navigate with the
   `read-markdown` skill rather than reading blindly.

2. **Fix an initial central thesis (or central question).** Phrase it as a
   short proposition. Record it as a working hypothesis, not a settled result.

3. **Harvest the author's own structural signals.** Extensive texts usually
   telegraph their structure: announced divisions ("we must consider these two
   cases separately"), transition markers ("we now proceed to the second
   division of the argument"), and closing recapitulations ("for four reasons,
   which we now recapitulate"). Collect these first — they are the skeleton.

4. **Build the outline top-down, then refine.** Start with the coarse
   partition, then split each part into subsections, giving each a heading.
   Iterate: a first heading is a guess you sharpen on re-reading.

5. **Annotate presumed argumentative functions** for each subsection *as far as
   they emerge from careful reading* — no further. Where a passage's role is
   still opaque, say "function unclear" rather than inventing one.

6. **Reconcile conflicting signals charitably.** The author's cues often do not
   line up (e.g. two announced *cases*, but four summarized *reasons*, over
   three *sections* of text). Do not paper over the mismatch: name it as an
   interpretive problem, and prefer the reading on which the parts fit together
   into a coherent whole. Note when the author summarizes arguments in a
   different order than they were presented (the outline follows the text; the
   mapping between the two is worth recording).

7. **Flag interpretive decisions and open questions.** Redundant or
   argumentatively irrelevant passages may be marked as such (itself a revisable
   decision). Where the text is genuinely ambiguous or underdetermined, surface
   the options for the caller instead of silently resolving them.

## House integration (do this, not just prose)

- **Stable handles for alignment.** Give the central thesis and each recurring
  key claim / argument a short **label** (a noun phrase or short proposition,
  e.g. `[Censorship Ban]`, `<Intellectual Perfection Argument>`). Reuse these
  *same* labels later as annotation section `title`s / `labels` and as Argdown
  node labels. Consistent labels across components are an alignment requirement
  (`work/spec.md` → Alignment; `method/guidelines/invariants.md`), and the
  synopsis is where the vocabulary is coined. Coin it deliberately.
- **Neutral, non-evaluative language**, exactly as for annotation titles and
  summaries — describe the argumentative moves, do not rate the arguments or
  authors.
- **Cover the whole corpus** (scope requirement). The outline's sections should
  partition the primary text without leaving major passages unaccounted for.
- **Not linear-bound, but traceable.** You may regroup and reorder for clarity,
  but every outline entry must still carry a locator back into the primary text.
- **Provisionality is explicit.** Record which structural choices are firm and
  which are tentative hypotheses to be tested in reconstruction.

## Delegate when the method is in question

You are applying a specialised method. For questions about *how* to outline —
what counts as an argumentative unit, how to classify an example's function, how
to handle a case distinction — consult `research-assistant` (**method**: it can check the
framework of reference and the relevant textbooks) before settling the matter by
intuition. Schema/format questions have local authorities; methodological ones
are worth looking up.

## Output

Write to `work/synopsis.md`. A workable skeleton:

```markdown
# Argumentative Synopsis — <corpus>

## Central thesis / key issue
[Label]: <proposition>  — *(working hypothesis; see open questions)*

## Argumentative outline
A. <Heading> — <function>  [lines / pp.]
   A.1. <Heading> — <function>  [lines / pp.]
   ...

## Open interpretive questions
- <underdetermined point + candidate readings>
```

Report back with a summary of the structure you propose and the open questions
you are leaving for the caller to resolve.
