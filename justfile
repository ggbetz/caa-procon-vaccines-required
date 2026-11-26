# CAA project tooling (RFC 0004 §9). Every recipe is `<scope>-<function>`:
# scope is an artifact (corpus, synopsis, annotation, map, reconstruction,
# formalization, alignment, spec, plan, lessons, rfc), `all` (every artifact),
# `env` (toolchain), `file` (delete in work/; grep and glob in the paths a role reads), `search` (keyword index of
# corpus/, method/, work/; its function names the collection), `run` (run logs in runs/, RFC 0014) or `showcase` (showcase bundle, RFC 0015). Every `caa` recipe forwards its arguments to the toolkit CLI `caa` as "$@" (never
# interpolated into shell), so they all accept:
#   --root DIR   project root (default: work; e.g. method/examples/censorship)
#   --json       diagnostics report as JSON
# Exit codes: 0 pass, 1 validation failure, 2 usage or environment error.

set positional-arguments
set quiet

caa := quote(justfile_directory() / "harness/toolkit/bin/caa")

# List recipes
default:
    just --list --unsorted

# --- env ----------------------------------------------------------------------

# Install toolkit dependencies (npm ci)
env-setup:
    npm ci --prefix harness/toolkit --no-audit --no-fund

# Show the template version and check that the toolchain is complete
env-doctor *args:
    {{ caa }} env doctor "$@"

# --- corpus -------------------------------------------------------------------

# Check corpus encoding with ftfy [FILE...]
corpus-lint *args:
    {{ caa }} corpus lint "$@"

# Normalize corpus encoding with ftfy (principal only) [FILE...]
corpus-fix *args:
    {{ caa }} corpus fix "$@"

# Count files, lines and words [FILE...]
corpus-stats *args:
    {{ caa }} corpus stats "$@"

# Outline of markdown headings [FILE...]
corpus-inspect *args:
    {{ caa }} corpus inspect "$@"

# --- synopsis -----------------------------------------------------------------

# Check the synopsis for its skeleton sections
synopsis-lint *args:
    {{ caa }} synopsis lint "$@"

# --- annotation ---------------------------------------------------------------

# Check file correspondence, YAML syntax and front matter of annotation files
annotation-lint *args:
    {{ caa }} annotation lint "$@"

# Resolve spans and check them (CUE); list spans; report missing, stale or orphaned renderings
annotation-validate *args:
    {{ caa }} annotation validate "$@"

# If annotation-validate's checks pass, write renderings to annotated/ and remove orphaned ones
annotation-render *args:
    {{ caa }} annotation render "$@"

# Count sections, spans, relations, empty sections and corpus coverage
annotation-stats *args:
    {{ caa }} annotation stats "$@"

# --- map ----------------------------------------------------------------------

# Check the @include graph and Argdown syntax of main.argdown and the map
map-lint *args:
    {{ caa }} map lint "$@"

# Check the Argdown model against the CUE schema and project constraints; keeps the vetted JSON in tmp/map.json
map-validate *args:
    {{ caa }} map validate "$@"

# Render the map, or only sections (subdebates), to work/tmp/map[-SECTION].png [SECTION...]
map-export *args:
    {{ caa }} map export "$@"

# Count arguments, claims, reconstructions, relations, connected components and isolated nodes
map-stats *args:
    {{ caa }} map stats "$@"

# Outline the map as Argdown: each argument and claim with all its relations, by connected component, root claims first;
# with a title ('Title' or '[Title]'), only that node and its neighbours within --depth N relations (default 1)
map-inspect *args:
    {{ caa }} map inspect "$@"

# Screen support and attack edges of the map on the decision server
map-screen *args:
    {{ caa }} map screen "$@"

# --- reconstruction -----------------------------------------------------------

# Check Argdown syntax of each argument file, of the given files, or of the files of ARG (ARG: argument title or file name) [FILE...|ARG]
reconstruction-lint *args:
    {{ caa }} reconstruction lint "$@"

# Check inference trees; without ARG also coherence of declared relations and inferences (Z3) (ARG: argument title or file name) [ARG]
reconstruction-validate *args:
    {{ caa }} reconstruction validate "$@"

# Show an argument's premise-conclusion structure (ARG: argument title, or file name of a file reconstructing one argument) ARG
reconstruction-inspect +args:
    {{ caa }} reconstruction inspect "$@"

# Screen formalizations and relations with unformalized sides on the decision server (ARG: argument title or file name) [ARG]
reconstruction-screen *args:
    {{ caa }} reconstruction screen "$@"

# --- formalization ------------------------------------------------------------

# Check SMTLIB syntax and declarations (ARG: argument title or file name) [ARG]
formalization-lint *args:
    {{ caa }} formalization lint "$@"

# Check validity, relevance and declared relations between formalized statements (Z3) (ARG: argument title or file name) [ARG]
formalization-validate *args:
    {{ caa }} formalization validate "$@"

# --- alignment ----------------------------------------------------------------

# Check cross-links between annotations, map and reconstructions, map edges against annotated relations, and grounding of map edges (Z3)
alignment-validate *args:
    {{ caa }} alignment validate "$@"

# Share of nodes and spans that are cross-linked
alignment-stats *args:
    {{ caa }} alignment stats "$@"

# --- all (every artifact) -----------------------------------------------------

# Run every lint check (well-formedness)
all-lint *args:
    {{ caa }} all lint "$@"

# Run every lint and validate check (formalization coverage per spec)
all-validate *args:
    {{ caa }} all validate "$@"

# Merged statistics of all artifacts
all-stats *args:
    {{ caa }} all stats "$@"

# Attribute view A–E: check outcomes, stats and open judgment questions (answered by review)
all-evaluate *args:
    {{ caa }} all evaluate "$@"

# Run the screens enabled in the spec
all-screen *args:
    {{ caa }} all screen "$@"

# --- spec ---------------------------------------------------------------------

# Check CUE syntax and formatting of the project constraints
spec-lint *args:
    {{ caa }} spec lint "$@"

# Format the project constraints (cue fmt)
spec-fix *args:
    {{ caa }} spec fix "$@"

# Check the spec's front matter against method/schemas/spec.cue
spec-validate *args:
    {{ caa }} spec validate "$@"

# --- search -------------------------------------------------------------------

# Rebuild the keyword indexes of corpus/, method/ and work/ (.cache/qmd/)
search-index *args:
    {{ caa }} search index "$@"

# Keyword search in corpus/ (terms ANDed, prefix, stemmed; quoted argument = phrase) [--limit N] QUERY...
search-corpus +args:
    {{ caa }} search corpus "$@"

# Keyword search in method/ (terms ANDed, prefix, stemmed; quoted argument = phrase) [--limit N] QUERY...
search-method +args:
    {{ caa }} search method "$@"

# Keyword search in work/ (terms ANDed, prefix, stemmed; quoted argument = phrase) [--limit N] QUERY...
search-work +args:
    {{ caa }} search work "$@"

# --- file -------------------------------------------------------------------

# Delete one file inside work/ (for agents whose edit tools cannot delete) PATH
file-delete +args:
    {{ caa }} file delete "$@"

# Lines matching a JavaScript regex (/REGEX/i ignores case) in a file or below a directory; PATH comes first; quote the pattern, or the shell expands it (just file-grep work 'claim.*true'); the shell refuses < > ; & and backticks even quoted: write < as \x3C and > as \x3E (just file-grep work '\x3C-|\+\x3E') PATH PATTERN [--limit N]
file-grep +args:
    {{ caa }} file grep "$@"

# Files below a directory matching a glob (*, **, ?, {a,b}; without / it matches the file name at any depth); PATH comes first; quote the pattern, or the shell expands it (just file-glob corpus '*.md') PATH PATTERN [--limit N]
file-glob +args:
    {{ caa }} file glob "$@"

# --- templates ----------------------------------------------------------------

# Create the next numbered RFC in rfcs/ TITLE
rfc-new +args:
    {{ caa }} rfc new "$@"

# Create plan.md from the template [--force]
plan-init *args:
    {{ caa }} plan init "$@"

# Create LESSONS_LEARNED.md from the template [--force]
lessons-init *args:
    {{ caa }} lessons init "$@"

# --- run (RFC 0014) -----------------------------------------------------------

# Write the run logs of new or updated sessions to runs/, and runs/stats.json (opencode runs it on exit)
run-log:
    {{ quote(justfile_directory() / "harness/adapters/node_modules/.bin/tsx") }} {{ quote(justfile_directory() / "harness/adapters/opencode-v2/run-log.ts") }}

# --- showcase (RFC 0015) ------------------------------------------------------

# Write the showcase bundle of the tagged HEAD to showcase/ and showcase.tar.gz
showcase-export *args:
    {{ caa }} showcase export "$@"
