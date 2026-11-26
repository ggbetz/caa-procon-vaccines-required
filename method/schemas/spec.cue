// Machine-readable fields of the project spec: the YAML front matter of
// work/spec.md (`caa spec validate`). Closed: unknown fields are errors.
// Add a field only when a check consumes it.

#Spec

#Spec: {
	title:     string
	subtitle?: string
	owner:     string

	// Profile the spec was compiled from (method/profiles/; onboarding).
	profile?: "systematic" | "exegetic" | "constructive"

	// Rationality standard: which reconstructed arguments must be formalized.
	//   selected — formalization is a per-argument judgment (spec prose);
	//              arguments without any formula are skipped by the
	//              formalization checks; an argument with one formula is
	//              formalized and needs one on every statement, even a
	//              statement left unformalized in another argument.
	//   all      — every reconstructed argument must be fully formalized.
	formalize: *"selected" | "all"

	// Governance: do breaking spec changes (RFC route) wait for explicit
	// principal approval? false (default) — the governance-steward records the
	// RFC as accepted without approval and the run continues. Set by the principal
	// (onboarding or by hand) only.
	approve_breaking_changes: *false | bool

	// Screens on the decision server: `just all-screen` runs them
	// only when enabled. Set in onboarding when the server is available.
	screening?: {
		enabled: *false | bool
		screens: *["formalization", "relation", "edge"] | [...("formalization" | "relation" | "edge")]
		threshold: *0.9 | (number & >0.5 & <=1)
		tolerance: *0.15 | (number & >=0 & <1)
	}
}
