---
name: read-markdown
description: Navigate long markdown primary documents by searching and reading line ranges to locate sections and concept occurrences. Use when structural navigation or distant reading of markdown files is needed instead of full sequential reading.
---

# Navigating Markdown Documents

Assumes you understand markdown. Use your built-in tools: read a file (optionally a line range) and search a file for a regular expression, which returns matching lines with line numbers.

Shortcut: roles granted the corpus-inspect recipe get the heading outline of corpus files directly; otherwise build the outline by searching for headings.

## 1. Orientation

Check the file length and read the first ~20 lines: optional YAML front matter, main title (`^# `), author/date/abstract, and whether the text opens with an introduction or jumps into the body. Decide how much navigation is needed.

## 2. Outline via headings

Search `^#{1,3} ` to collect headings up to depth 3 as (line, level, text). Note top-level sections and anchors such as Introduction, Conclusion, Background, References. Read ~20 lines from a heading to capture a section's opening.

## 3. Sampling key sections

Select framing sections (Introduction, Background, Summary) and sections matching the topic of interest; read 40-80 lines from each start (first paragraphs, early lists, blockquotes) to get a high-level understanding without reading everything.

## 4. Keyword-focused navigation

For a term or name (e.g. "harm principle"), search for all occurrences; for important hits (near headings, dense paragraphs, lists) read a few lines around them. Combine with the outline to see where and how the concept is discussed (definitions, arguments, examples).
