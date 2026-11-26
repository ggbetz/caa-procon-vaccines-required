// argdown.cue
//
// Generic CUE schema for Argdown JSON exports (method layer, read-only for
// agents). Project-specific tightenings live in work/constraints/argdown.specs.cue;
// both files share `package caa` (so argdown.specs.cue can use #PC, #Argument, ...)
// and are vetted together against the Argdown JSON export by `just map-validate`
// (`caa map validate`).
//
// The schemas below match the actual shape of `@argdown/cli json` output
// (verified against method/examples/censorship/reconstructions/):
//   - top level: `arguments`, `statements`, `relations`, `sections`, `tags`
//   - pcs roles: "premise" | "intermediary-conclusion" | "main-conclusion"
//   - relations carry `relationType` ("support" | "attack" | ...)
//   - node metadata lives in `data` (annotation_ids, formula, declarations)
//
// NOTE for maintainers: keep every constraint in this file *working* —
// `just map-validate --root method/examples/censorship` must stay green for
// the golden example.

package caa

import "list"

// ---------------------------------------------------------------------------
// 1. Node metadata (annotation cross-links, formalizations)
// ---------------------------------------------------------------------------

// Metadata attached to arguments, statements, premises and conclusions.
// All keys optional; shapes are enforced when present.
#Data: {
	// Cross-links to annotation files: path of work/annotations/<doc>.yml -> list of item IDs (C-…, A-…)
	annotation_ids?: [string]: [...string]

	// SMTLIB formalization (see [FORMAL-METADATA-PER-SENTENCE])
	formula?: string
	declarations?: [string]: string

	// Unexpressed premises of an argument: their numbers in the premise-conclusion structure
	implicit_premises?: [...int & >=1]

	// Argdown flags
	isInMap?: bool
	...
}

// ---------------------------------------------------------------------------
// 2. Schemas for Argdown JSON nodes
// ---------------------------------------------------------------------------

// Premise / conclusion entries in an argument's `pcs` list.
#PC: {
	type:   "statement"
	role:   "premise" | "intermediary-conclusion" | "main-conclusion"
	title?: string
	text?:  string
	data?:  #Data
	...
}

// Argument node. `pcs` defaults to [] for map-only arguments.
#Argument: {
	type:  "argument"
	title: string
	pcs: [...#PC] | *[]
	data?: #Data
	...

	// Structural soundness of reconstructions ([RECON-NUMBERED-PREMISES],
	// spec: arguments have identifiable premises and one main conclusion):
	// any argument that has a premise-conclusion structure must contain at
	// least one premise and exactly one main conclusion.
	_premises: [for pc in pcs if pc.role == "premise" {pc}]
	_mainConclusions: [for pc in pcs if pc.role == "main-conclusion" {pc}]
	if len(pcs) > 0 {
		_hasPremise:        true & (len(_premises) >= 1)
		_oneMainConclusion: true & (len(_mainConclusions) == 1)
	}

	// implicit_premises lists premises only (pcs are numbered from 1).
	_premiseNumbers: [for i, pc in pcs if pc.role == "premise" {i + 1}]
	if len(pcs) > 0 if data != _|_ if data.implicit_premises != _|_ {
		for n in data.implicit_premises {
			_implicitIsPremise: "\(n)": true & list.Contains(_premiseNumbers, n)
		}
	}
}

// Statement node (equivalence class of claim occurrences).
#Statement: {
	type:  "equivalence-class"
	title: string
	data?: #Data
	...
}

// Map-level relation edge.
#Relation: {
	type:         "relation"
	relationType: "support" | "attack" | "entails" | "contrary" | "contradictory" | "undercut"
	from:         string
	to:           string
	...
}

// ---------------------------------------------------------------------------
// 3. Bind schemas to the vetted JSON document
// ---------------------------------------------------------------------------
// These are regular top-level fields, so `cue vet` unifies them with the
// JSON data. (Do NOT hide them behind definitions — hidden fields are not
// applied to vetted data.)

arguments: [string]:   #Argument
statements?: [string]: #Statement
relations?: [...#Relation]

// ---------------------------------------------------------------------------
// 4. Global reporting and generic constraints
// ---------------------------------------------------------------------------
// Derived fields are computed by CUE (inspect with `cue eval` instead of
// `cue vet`); constraints on them fail the vet run when violated.

// The CAA contains at least one argument node
// (spec: "a single, connected argument map").
argumentCount: len(arguments) & >=1

// Reconstructed arguments = those with a premise-conclusion structure.
_reconstructions: {
	for id, a in arguments if len(a.pcs) > 0 {
		"\(id)": a
	}
}
reconstructionCount: len(_reconstructions)

// Support / attack counts over map relations.
supportCount: int | *0
attackCount:  int | *0
if relations != _|_ {
	supportCount: len([for r in relations if r.relationType == "support" {r}])
	attackCount: len([for r in relations if r.relationType == "attack" {r}])
}
