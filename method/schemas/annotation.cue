// annotation.cue
//
// CUE schema for the resolved annotation model (RFC 0007, §7 step 2). The
// toolkit resolves an annotation file (work/annotations/<doc>.yml) against its
// primary text into a flat model keyed by item ID and vets it with this file
// (and work/constraints/annotation.specs.cue, same package, if present):
//
//   source: "corpus/<doc>.md"
//   items: "<ID>": {kind, parent?, prev?, start, end, line, ...}
//
// `parent` is the enclosing item, `prev` the preceding sibling in the file,
// `start`/`end` the span's offsets in the primary text, `line` its start line.
// Every check is a lookup in `items`, with no recursion. The toolkit maps an
// error path items."<ID>" or _checks."<ID>" to the item's line in the
// annotation file.
//
// Canonical definition of annotation IDs (RFC 0007, §6);
// method/schemas/annotation.xsd describes the rendering.

package caa

import (
	"list"
	"strings"
)

// ---------------------------------------------------------------------------
// 1. Item schema (fields per kind, RFC 0007, §4)
// ---------------------------------------------------------------------------

#NonEmpty: strings.MinRunes(1)

// Argdown label: non-empty, no brackets (they delimit labels in Argdown).
#Label: #NonEmpty & !~"[\\[\\]]"

#Item: {
	kind:    "section" | "argument" | "claim"
	parent?: string
	prev?:   string
	start:   int & >=0
	end:     int & >start
	line:    int & >=1

	if kind == "section" {
		title:   #NonEmpty
		summary: #NonEmpty
	}
	if kind != "section" {
		supports?: [...string]
		attacks?: [...string]
		labels?: [...#Label]
	}
}

// ID prefix per kind, and the kinds each kind may be nested in.
_prefix: {section: "S", argument: "A", claim: "C"}
_parentKinds: {section: ["section"], argument: ["section"], claim: ["section", "argument"]}

// Kinds that `supports` and `attacks` may point to.
_relationKinds: ["argument", "claim"]

// ---------------------------------------------------------------------------
// 2. Bind to the vetted model
// ---------------------------------------------------------------------------

source: string

// Field types per kind; ID form (prefix and slug, at most 40 characters).
items: [ID=string]: #Item & {
	_id: ID & =~"^[SAC]-[a-z0-9]+(-[a-z0-9]+)*$" & strings.MaxRunes(40)
}

// ---------------------------------------------------------------------------
// 3. Checks across items
// ---------------------------------------------------------------------------
// They live outside `items`: an error inside `items` would make every lookup
// in it fail, and checks that test for absence would then fire wrongly. They
// run once the field types in `items` are valid.

_checks: {for id, it in items {(id): {
	if !strings.HasPrefix(id, _prefix[it.kind]+"-") {
		prefix: error("\(it.kind) ID must start with \(_prefix[it.kind])-")
	}

	// Nesting: top-level items are sections; others sit in an allowed kind.
	if it.parent == _|_ && it.kind != "section" {
		nesting: error("\(it.kind) must be nested in a section")
	}
	if it.parent != _|_ {
		let p = items[it.parent]
		if !list.Contains(_parentKinds[it.kind], p.kind) {
			nesting: error("\(it.kind) cannot be nested in \(p.kind) \(it.parent)")
		}
		if it.start < p.start || it.end > p.end {
			span: error("span is not within the span of parent \(it.parent)")
		}
	}

	// Text order without overlap.
	if it.prev != _|_ if it.start < items[it.prev].end {
		if items[it.prev].kind != "section" || it.kind == "section" {
			order: error("span starts before the end of preceding \(it.prev)")
		}
		if items[it.prev].kind == "section" && it.kind != "section" {
			order: error("span starts before the end of preceding \(it.prev); items after a child section belong inside it")
		}
	}

	// Section titles are unique.
	if it.kind == "section" if len(_sectionTitles[it.title]) > 1 {
		title: error("section title \"\(it.title)\" is used more than once")
	}

	// Relation targets exist and are arguments or claims.
	for rel in ["supports", "attacks"] if it[rel] != _|_ {
		(rel): [for t in it[rel] if !list.Contains(_relationKinds, *items[t].kind | "none") {
			error("\(rel) \(t): no argument or claim with this ID")
		}]
	}
}}}

// Section title -> IDs of the sections that carry it.
_sectionTitles: {for id, it in items if it.kind == "section" {(it.title): (id): true}}
