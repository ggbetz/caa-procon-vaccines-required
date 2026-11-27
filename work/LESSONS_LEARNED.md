---
title: Lessons Learned Documentation
owner: project-manager
---

## Lessons

- 2026-11-26 · Comments inside Argdown gist/metadata blocks are silently absorbed as element data, and a `/* */` block comment mid-file silently truncates parsing — while `just map-lint`/`map-validate` still report "passed" (only `map-stats` reveals the truncated parse). Therefore, from now on keep all Argdown notes in the single header comment, as the reference example does, and check `map-stats` when suspicious.

## Tooling and method feedback

- 2026-11-26 · mapper · costly
  - situation: `//` comments inside a gist/metadata block were absorbed as element data, and a `/* */` block comment mid-file silently truncated parsing at that point; `just map-lint` and `just map-validate` still reported "passed" with only 4 of 14 arguments compiled (diagnosed via work/tmp/map.json).
  - workaround: moved all notes into the single header comment; used `just map-stats` (commentLines mismatch) as a hint.
  - suggestion: have lint/map-validate reject comments outside the header, or at least warn, since the failure mode is silent.
