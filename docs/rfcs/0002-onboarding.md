# RFC 0002: Onboarding as a separate, optional workflow

Decided 2026-07-15. Supersedes the earlier relay design (project-manager
interview → declarative input file → governance-steward compile).

- Onboarding and project work are two separate, independent, consecutive
  workflows. A dedicated, user-facing **onboarding agent** owns onboarding
  end to end: interview (question tool) + compilation, in one merged
  `onboard-project` skill. `onboard-compile` and the declarative input
  file (`work/tmp/onboarding-input.yml`) are gone; the cross-agent
  question-relay protocol with them.
- The boilerplate `work/spec.md` ships as a **complete, valid
  systematic-profile spec** (no `ONBOARDING:` markers). Onboarding is
  optional; skipping it means accepting the shipped defaults.
- **No onboarding gate**: the project-manager runs fully autonomously with
  whatever repo state it finds (no question tool, no spec-write
  carve-outs). The only remaining guard lives on the onboarding side: the
  onboarding agent refuses on a non-virgin workspace (non-empty
  `work/annotations/` or `work/reconstructions/arguments/`).
- The charter `work/rfcs/0000-project-charter.md` is the sole audit trail
  of the interview (answers recorded verbatim); an **absent charter means
  shipped defaults are in effect**. After onboarding, the
  governance-steward owns spec and charter; all later changes go through
  the RFC route (the steward keeps `compile-method-source` for compiling
  sources during spec revisions).
