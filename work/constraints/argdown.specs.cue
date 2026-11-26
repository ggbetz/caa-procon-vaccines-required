// argdown.specs.cue
//
// Project-specific CUE constraints for this CAA, vetted together with the
// generic schema method/schemas/argdown.cue (same package; it defines #PC,
// #Argument, #Statement, #Relation and the derived counts used below).
//
// This file collects a selected, evolving subset of machine-checkable
// constraints. It encodes parts of the Reconstruction Requirements
// Specification (`work/spec.md`) — especially structural and alignment
// aspects — and may carry temporary, sprint-specific checks. It is NOT a
// complete encoding of the spec. Stable constraints should reference the
// spec section they implement. Keep it green for the golden example.

package caa

// ---------------------------------------------------------------------------
// Project-specific constraints (tighten below; keep fixture-green)
// ---------------------------------------------------------------------------
// Example (uncomment and adapt):
//
//   reconstructionCount: >=3
