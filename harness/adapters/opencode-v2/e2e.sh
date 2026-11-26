#!/usr/bin/env bash
# End-to-end run (docs/contributing.md#end-to-end-run): clones the template,
# runs the project-manager unattended with a real model, collects the results.
#
#   SRC        git URL to clone, or "local" for this checkout (committed state;
#              git-ignored files in method/background/ are copied in either case)
#              default: https://github.com/debatelab/argunauts-starter.git
#   E2E_DIR    output folder, default: ../e2e-<timestamp> next to this checkout
#   PREPARE=1  stop after preparing the clone (no LLM requests)
#   SCREENING  screens (RFC 0012) in work/spec.md. Default: on if the model config names a `screening`
#              model and its server answers, else turned off (noted in summary.txt). 0: off. 1: on; stop if the server does not answer
#   CLEAN=1    delete the clone at the end (results are kept)
#   MAX_RUNS   runs (each a fresh project-manager session with its subagents) until all milestones are done, default 3
#   RESUME     absolute path of an earlier output folder: skip clone and prepare, continue its loop
#              in repo/ (after a stopped run or PREPARE=1); SRC, E2E_DIR, SCREENING are ignored
#
# Output in $E2E_DIR: repo/ (the clone), e2e.log, run.log, validate.txt,
# stats.txt, runs/ (run logs, RFC 0014), showcase.txt and showcase.tar.gz (RFC 0015), traces/,
# work/ (copy of repo/work), summary.txt (incl. silent stops).
set -uo pipefail

# The body runs as main() so bash parses the whole file before starting, and
# `exit` on the same line as the call stops bash from reading on: editing this
# script during a run (e.g. git pull) cannot break the run.
main() {
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
RESUME="${RESUME:-}"
SRC="${SRC:-https://github.com/debatelab/argunauts-starter.git}"
[ "$SRC" = local ] && SRC="$ROOT"
OUT="${RESUME:-${E2E_DIR:-$(dirname "$ROOT")/e2e-$(date +%Y%m%d-%H%M)}}"
REPO="$OUT/repo"
MAX_RUNS="${MAX_RUNS:-3}"
OPEN='^- \[[ ~]\] \*\*[MR][0-9][0-9]*\*\*'
PROMPT="Run the comprehensive argumentation analysis of the corpus without asking the user."
# Run logs written by the launcher when each run exits carry this label (RFC 0014 §4.1).
export CAA_RUN_LABEL=e2e

step() { printf '\n== %s  %s\n' "$(date +%H:%M:%S)" "$*"; }
die() { printf 'e2e: %s\n' "$*" >&2; exit 1; }
dbx() { (cd "$REPO" && devbox run -- "$@"); }

# screen_probe: sets screen_status to "ok (model)", "not configured: ...", "key rejected" or
# "server unreachable (...)": the toolkit's probe() (one request to the screening model of the
# model config in use, as the screens ask it).
screen_probe() {
  screen_status=$(dbx node --import ./harness/toolkit/node_modules/tsx/dist/loader.mjs --input-type=module \
    -e 'const { probe } = await import("./harness/toolkit/src/screen/client.ts"); console.log(await probe());' 2>&1 | tail -n 1)
  [ -n "$screen_status" ] || screen_status="server unreachable (probe printed nothing)"
}

if [ -n "$RESUME" ]; then
  case "$RESUME" in /*) ;; *) die "RESUME must be an absolute path" ;; esac
  [ -d "$REPO/.git" ] || die "$REPO is not a clone"
  [ "${PREPARE:-}" = 1 ] && die "RESUME and PREPARE=1 exclude each other"
else
  [ -e "$OUT" ] && die "$OUT exists"
  [ -f "$ROOT/.env" ] || die "$ROOT/.env missing"
fi
command -v devbox >/dev/null || die "devbox not found"
command -v sqlite3 >/dev/null || die "sqlite3 not found"

mkdir -p "$OUT/traces"
exec > >(tee -a "$OUT/e2e.log") 2>&1

stop_service() { [ -d "$REPO/.devbox" ] && dbx opencode service stop >/dev/null 2>&1; true; }
trap stop_service EXIT

if [ -n "$RESUME" ]; then
  step "resume $OUT"
  SRC=$(git -C "$REPO" remote get-url origin)
  commit=$(git -C "$REPO" log -1 --format=%h)
  # A run that was stopped leaves its output in run.segment; keep it in run.log.
  if [ -f "$OUT/run.segment" ]; then
    cat "$OUT/run.segment" >> "$OUT/run.log" && rm "$OUT/run.segment"
    echo "appended run.segment of the stopped run to run.log"
  fi
else
  step "clone $SRC -> $REPO"
  git clone --quiet "$SRC" "$REPO" || die "clone failed"
  cp "$ROOT/.env" "$REPO/.env"
  # The user's own model config (gitignored) replaces models.yaml in the clone too.
  if [ -f "$ROOT/models.local.yaml" ]; then cp "$ROOT/models.local.yaml" "$REPO/" && echo "copied models.local.yaml"; fi
  # Git-ignored files in method/background/ (local copies of textbooks, never committed) are copied like .env.
  copied=0
  while IFS= read -r -d '' f; do
    [ "$(basename "$f")" = .DS_Store ] && continue
    mkdir -p "$REPO/$(dirname "$f")" && cp "$ROOT/$f" "$REPO/$f" || die "could not copy $f"
    copied=$((copied + 1))
  done < <(git -C "$ROOT" ls-files -z --others --ignored --exclude-standard -- method/background)
  [ "$copied" -gt 0 ] && echo "copied $copied git-ignored files from method/background/"
  commit=$(git -C "$REPO" log -1 --format=%h)
  git -C "$REPO" log -1 --format='%h %s'

  step "prepare"
  dbx just env-doctor || die "env-doctor failed"
  dbx make -s -C harness/adapters models || die "models check failed (models.yaml vs. the provider's model list)"
  dbx just corpus-fix || die "corpus-fix failed"
  spec="$REPO/work/spec.md"
  # approve_breaking_changes ships false; set it anyway in case a clone's spec says true.
  sed -i.bak 's/^approve_breaking_changes: true/approve_breaking_changes: false/' "$spec" && rm "$spec.bak"
  grep -q '^approve_breaking_changes: false' "$spec" || die "could not set approve_breaking_changes: false in work/spec.md"
  screening_off() {
    sed -i.bak 's/^screening: {enabled: true}/screening: {enabled: false}/' "$spec" && rm "$spec.bak"
    grep -q '^screening: {enabled: false}' "$spec" || die "could not set screening: {enabled: false} in work/spec.md"
  }
  if [ "${SCREENING:-}" = 0 ]; then
    screening_off; echo "off (SCREENING=0)" > "$OUT/screening.txt"
  elif grep -q '^screening: {enabled: true}' "$spec"; then
    # A run with an unreachable server skips every screen and still passes: check before the run.
    screen_probe; echo "$screen_status" > "$OUT/screening.txt"
    case "$screen_status" in
      ok*|"not configured"*) ;;
      "key rejected"*) die "screening: API key rejected by the decision server" ;;
      *) [ "${SCREENING:-}" = 1 ] && die "screening: $screen_status (SCREENING=1)"
         screening_off; echo "off: $screen_status" > "$OUT/screening.txt" ;;
    esac
  fi
  step "screening: $(cat "$OUT/screening.txt" 2>/dev/null || echo off in spec)"
  dbx just spec-validate || die "spec-validate failed"

  if [ "${PREPARE:-}" = 1 ]; then
    step "PREPARE=1: stopping before the run; clone in $REPO"
    exit 0
  fi
fi

# pm_run LOG ARGS...: one opencode run, appended to LOG. Sets run_rc, and
# quota_reset to the provider's reset time if the run ended on a quota error.
pm_run() {
  local log=$1 seg="$OUT/run.segment"; shift
  dbx opencode run --format json "$@" > "$seg" 2>&1
  run_rc=$?
  quota_reset=$(grep '"provider.quota"' "$seg" | tail -1 | grep -o '"reset_at\\*":\\*"[^"\\]*' | head -1 | sed 's/.*"//')
  cat "$seg" >> "$log" && rm "$seg"
  [ -n "$quota_reset" ] && step "quota exceeded; resets $quota_reset"
  true
}

# wait_for "YYYY-MM-DD HH:MM UTC": sleep until a minute after that time (at most an hour).
wait_for() {
  local t=${1% UTC} now end
  end=$(date -u -d "$t" +%s 2>/dev/null || date -j -u -f '%Y-%m-%d %H:%M' "$t" +%s 2>/dev/null) || end=$(( $(date +%s) + 3600 ))
  now=$(date +%s)
  end=$(( end + 60 ))
  [ "$end" -gt $(( now + 3600 )) ] && end=$(( now + 3600 ))
  [ "$end" -gt "$now" ] || return 0
  step "waiting $(( (end - now) / 60 )) min for the quota"
  sleep $(( end - now ))
}

work_hash() { (cd "$REPO" && find work -type f -not -path 'work/tmp/*' -exec shasum {} + | sort | shasum); }

# all-validate green and no open milestone (M<n>, R<n>) in work/plan.md
done_yet() {
  dbx just all-validate > "$OUT/validate.txt" 2>&1; validate_rc=$?
  [ "$validate_rc" -eq 0 ] && ! grep -q "$OPEN" "$REPO/work/plan.md"
}

# The loop: a run can end early: the model ends a turn without a tool call, or
# the provider's quota is used up. Start a fresh run with the same PROMPT (the
# project-manager resumes from work/plan.md) until all milestones are done (after a quota stop, once the quota resets); stop if a
# run changed nothing in work/.
step "loop (project-manager; at most $MAX_RUNS runs)"
# Runs of earlier loops in this folder (RESUME) keep their numbers; session titles continue from them.
earlier=$(grep -cE '^== [0-9:]+  run [0-9]+/' "$OUT/e2e.log")
start=$(date +%s); runs=0
while [ "$runs" -lt "$MAX_RUNS" ]; do
  runs=$((runs + 1)); n=$((earlier + runs)); step "run $runs/$MAX_RUNS (e2e $n)"
  before=$(work_hash)
  pm_run "$OUT/run.log" --agent project-manager --title "e2e $n" "$PROMPT"
  done_yet && break
  if [ -n "$quota_reset" ]; then wait_for "$quota_reset"
  elif [ "$(work_hash)" = "$before" ]; then step "no change in work/; stopping"; break
  fi
done
minutes=$(( ($(date +%s) - start) / 60 ))
dbx just all-stats > "$OUT/stats.txt" 2>&1; stats_rc=$?
rm -rf "$OUT/work" && cp -R "$REPO/work" "$OUT/work"

step "traces"
db="$REPO/.devbox/opencode-home/data/opencode/opencode.db"
sqlite3 -separator $'\t' "$db" "select id, agent, title from session_v2" > "$OUT/traces/sessions.tsv"
# A session interrupted at the end of the loop can fail to export for a moment: retry once.
# Errors go to traces/export-errors.log; a failed export leaves no file behind.
: > "$OUT/traces/export-errors.log"
while IFS=$'\t' read -r id _; do
  for try in 1 2; do
    dbx opencode session export --standalone "$id" > "$OUT/traces/$id.json" 2>>"$OUT/traces/export-errors.log" \
      && [ -s "$OUT/traces/$id.json" ] && break
    rm -f "$OUT/traces/$id.json"
    [ "$try" = 1 ] && sleep 5 || echo "export failed: $id"
  done
done < "$OUT/traces/sessions.tsv"

# Turns that ended without a tool call and without a report (dropped tool call, waiting note).
silent=$(dbx harness/adapters/node_modules/.bin/tsx harness/adapters/opencode-v2/silent-stops.ts "$OUT/traces" 2>&1)

step "run logs"
# The launcher wrote a run log after each run; catch up on any it missed.
dbx just run-log || echo "run-log failed"
rm -rf "$OUT/runs" && { [ ! -d "$REPO/runs" ] || cp -R "$REPO/runs" "$OUT/runs"; }
# RFC 0014 §12: one run log per root session; token totals equal the sum over traces/.
runlog_check=$(dbx harness/adapters/node_modules/.bin/tsx harness/adapters/opencode-v2/runlog-check.ts "$OUT/runs" "$OUT/traces" 2>&1)

step "showcase"
# RFC 0015 §13: commit the state, tag it, export the bundle. showcase.yaml is a stub
# (one entry per corpus file); the bundle is eligible once it is filled in.
showcase_rc=1
if [ ! -f "$REPO/showcase.yaml" ]; then
  {
    printf 'title: e2e %s\nsummary: End-to-end run of the template.\ntopics: [e2e]\nlanguage: en\n' "$(date +%Y-%m-%d)"
    printf 'authors: [{ name: e2e, role: principal }]\ncorpus:\n'
    (cd "$REPO/corpus" && find . -name '*.md' | sed 's|^\./||' | sort) | while read -r f; do
      printf '  %s:\n    citation: %s\n' "$f" "$f"
    done
  } > "$REPO/showcase.yaml"
fi
origin=$(git -C "$REPO" remote get-url origin)
case "$origin" in *github.com*) ;; *) git -C "$REPO" remote set-url origin https://github.com/debatelab/argunauts-starter.git ;; esac
if git -C "$REPO" add work showcase.yaml && { [ ! -d "$REPO/runs" ] || git -C "$REPO" add runs; } \
  && git -C "$REPO" -c user.name=e2e -c user.email=e2e@localhost -c commit.gpgsign=false commit --quiet --allow-empty -m "e2e: showcase state" \
  && git -C "$REPO" tag -f showcase-1 >/dev/null; then
  dbx just showcase-export > "$OUT/showcase.txt" 2>&1; showcase_rc=$?
  [ -f "$REPO/showcase.tar.gz" ] && cp "$REPO/showcase.tar.gz" "$OUT/showcase.tar.gz"
else
  echo "showcase: commit failed" > "$OUT/showcase.txt"
fi
git -C "$REPO" remote set-url origin "$origin"

stop_service
if [ "${CLEAN:-}" = 1 ]; then
  step "clean: remove $REPO"
  rm -rf "$REPO"
fi

{
  echo "source:       $SRC ($commit)${RESUME:+, resumed}"
  echo "screening:    $(grep -m1 -o '^screening: {enabled: [a-z]*}' "$OUT/work/spec.md" | sed 's/.*: //;s/[{}]//g')$([ -f "$OUT/screening.txt" ] && printf ' (%s)' "$(cat "$OUT/screening.txt")")"
  echo "loop:         exit $run_rc, ${minutes} min, $runs runs ($n in all)"
  open=$(grep -o "$OPEN" "$OUT/work/plan.md" | grep -o '[MR][0-9][0-9]*' | tr '\n' ' ')
  echo "open:         ${open:-none}"
  echo "all-validate: exit $validate_rc"
  echo "all-stats:    exit $stats_rc"
  echo "showcase:     exit $showcase_rc$([ -f "$OUT/showcase.tar.gz" ] && echo ", showcase.tar.gz")"
  echo "sessions:     $(wc -l < "$OUT/traces/sessions.tsv" | tr -d ' ')"
  echo "silent-stops: $silent"
  printf '%s\n' "$runlog_check" | sed '1s/^/run logs:     /;2,$s/^/              /'
} > "$OUT/summary.txt"
step "done: $OUT"
cat "$OUT/summary.txt"
}

main "$@"; exit $?
