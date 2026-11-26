---
name: read-argdown
description: Quickly navigate long Argdown files by searching and reading line ranges to locate sections, claim/argument definitions, usages, and reconstruction blocks. Use when structural navigation is needed instead of full sequential reading.
---

# Navigating Argdown Files

Assumes you understand Argdown syntax (claims `[Label]`, arguments `<Label>`, headings, reconstructions). Use your built-in tools: read a file (optionally a line range) and search a file for a regular expression, which returns matching lines with line numbers.

Shortcut: roles granted the map-inspect recipe get the map as Argdown, one block per argument or claim with all its relations (both directions), grouped by connected component and ordered breadth-first from the root claims, with isolated nodes last (given a title, quoted, only that node and its neighbours; `--depth N` widens it); and roles granted the reconstruction-inspect recipe get the premise-conclusion structure of one argument. Use them instead of the manual steps below where you have them.

## 1. Orientation

Check the file length and read the first ~15 lines (front matter, title, first heading) to see whether the file follows the standard skeleton.

## 2. Sections and subdebates

Search for headings (`^#{1,2} `) to build an outline of (line, level, text), and for `Central Claims`, `Argument Maps`, `Logical Reconstructions` to anchor the skeleton sections. Read ~20 lines around chosen anchors.

## 3. Claim definitions

Search `^[[][^]]+[]]:` for all `[Label]:` lines and record (label, line, text). For one claim, search `^[[]Claim1[]]:`: one hit is canonical; several hits are duplicate definitions, so surface all.

## 4. Argument definitions

Search `^<[^>]+>:` for all `<Label>:` definitions and record (label, line, gist).

## 5. Uses of a node

Search `\[Claim1]` or `<Arg1>`; tell definitions (`^[[]Label[]]:` / `^<Label>:`) from embedded references. Read a few lines around a hit for support/attack context.

## 6. Reconstruction block of an argument

Find the "Logical Reconstructions" section, then search `^<ArgLabel>` for hits at or after it. Read from that line far enough to cover premises, separator and conclusion; the block ends at the next blank line or next `<...>:` definition.
