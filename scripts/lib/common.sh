#!/usr/bin/env bash
# scripts/lib/common.sh
#
# Shared helper library for the PipDoctor Developer Toolkit (PDT).
#
# Status: Introduced Engineering Session #17, superseding Session #15's
# "duplication first, abstraction second" decision now that the toolkit has
# grown from 3 scripts to 5 (start, verify, status, checkpoint, restore) and
# genuinely new shared concerns exist (locating the latest ADR/incident/
# checkpoint) that didn't exist when that decision was made. See
# SESSION_HISTORY.md Session #17 for the full reasoning, not just the "yes,
# extract it now" conclusion.
#
# This file is meant to be SOURCED, never executed directly:
#   source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/lib/common.sh"
# from a script living directly in scripts/. It intentionally does not set
# `set -e` itself — the sourcing script owns its own error-handling policy.

# ------------------------------------------------------------------
# Repository root
# ------------------------------------------------------------------

# Resolves PROJECT_ROOT from THIS FILE's location, not the caller's current
# directory, so every tool behaves identically no matter where it's invoked
# from once scripts/ is on PATH. This file lives at scripts/lib/common.sh,
# so the project root is two levels up.
pipdoctor_resolve_root() {
  local lib_dir
  lib_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
  PROJECT_ROOT="$(cd "$lib_dir/../.." && pwd)"
}
pipdoctor_resolve_root

# ------------------------------------------------------------------
# Output
# ------------------------------------------------------------------

# One formatted status line, matching the mark/label/detail convention the
# original Node status-pipdoctor/verify-pipdoctor established:
#   ✓ Label — detail
#   pipdoctor_line "✓" "Dependencies" "installed"
#
# Deliberately no ANSI color codes — nothing in this toolkit has used them
# before now, and plain marks (✓ / ✗ / !) already read clearly in every
# terminal without needing color support. Revisit if that stops being true.
pipdoctor_line() {
  local mark="$1" label="$2" detail="${3:-}"
  if [ -n "$detail" ]; then
    echo "$mark $label — $detail"
  else
    echo "$mark $label"
  fi
}

pipdoctor_banner() {
  local title="$1"
  echo "============================================================"
  echo "  $title"
  echo "============================================================"
}

# ------------------------------------------------------------------
# Environment checks
# ------------------------------------------------------------------

# Prints the running Node major version to stdout; caller decides whether
# it's a warning or not (18+ has been this project's stated minimum since
# docs/11-Installation-Guide.md — see that file for where the number comes
# from; not re-derived here).
pipdoctor_node_major_version() {
  node --version 2>/dev/null | sed 's/^v//' | cut -d. -f1
}

pipdoctor_deps_installed() {
  [ -d "$PROJECT_ROOT/node_modules" ]
}

pipdoctor_env_present() {
  [ -f "$PROJECT_ROOT/.env" ]
}

# ------------------------------------------------------------------
# Git state (all read-only — nothing in this library ever mutates git state)
# ------------------------------------------------------------------

pipdoctor_git_branch() {
  git -C "$PROJECT_ROOT" branch --show-current 2>/dev/null
}

pipdoctor_git_commit_short() {
  git -C "$PROJECT_ROOT" rev-parse --short HEAD 2>/dev/null
}

# Prints "clean" or "N uncommitted change(s)" — never fails even outside a
# git repo (prints "unknown" instead), since callers use this for display,
# not as a pass/fail gate.
pipdoctor_git_dirty_summary() {
  local status_output
  if ! status_output="$(git -C "$PROJECT_ROOT" status --porcelain 2>/dev/null)"; then
    echo "unknown (not a git repository?)"
    return
  fi
  if [ -z "$status_output" ]; then
    echo "clean"
  else
    echo "$(echo "$status_output" | wc -l | tr -d ' ') uncommitted change(s)"
  fi
}

# Same data as pipdoctor_git_dirty_summary but split for dashboards that
# want "modified" and "untracked" counted separately (the requested
# start-pipdoctor / engineering-console dashboards show both).
pipdoctor_git_modified_count() {
  git -C "$PROJECT_ROOT" status --porcelain 2>/dev/null | grep -c '^ M\|^M ' || true
}

pipdoctor_git_untracked_count() {
  git -C "$PROJECT_ROOT" status --porcelain 2>/dev/null | grep -c '^??' || true
}

# ------------------------------------------------------------------
# Engineering artifact discovery
# ------------------------------------------------------------------

# Prints the highest-numbered ADR filename's title line (or "none found").
# Sorts numerically on the ADR-NNN prefix, not lexically, so ADR-9 (if it
# ever existed without zero-padding) wouldn't sort before ADR-10.
pipdoctor_latest_adr() {
  local dir="$PROJECT_ROOT/engineering/architecture"
  [ -d "$dir" ] || { echo "none found"; return; }
  local latest
  latest="$(ls "$dir" 2>/dev/null | grep -E '^ADR-[0-9]+' | sed -E 's/^ADR-0*([0-9]+).*/\1 &/' | sort -n | tail -1 | cut -d' ' -f2-)"
  if [ -z "$latest" ]; then
    echo "none found"
  else
    echo "${latest%.md}"
  fi
}

# Same pattern for engineering/incidents/EI-NNN files.
pipdoctor_latest_incident() {
  local dir="$PROJECT_ROOT/engineering/incidents"
  [ -d "$dir" ] || { echo "none found"; return; }
  local latest
  latest="$(ls "$dir" 2>/dev/null | grep -E '^EI-[0-9]+' | sed -E 's/^EI-0*([0-9]+).*/\1 &/' | sort -n | tail -1 | cut -d' ' -f2-)"
  if [ -z "$latest" ]; then
    echo "none found"
  else
    echo "${latest%.md}"
  fi
}

# Checkpoints are folders named YYYY-MM-DD_<name> under PipDoctor-Checkpoints/,
# one level above the repo (see checkpoint-pipdoctor). Lexical sort is
# correct here because the date prefix is fixed-width and ISO-ordered.
pipdoctor_checkpoints_dir() {
  echo "$(dirname "$PROJECT_ROOT")/PipDoctor-Checkpoints"
}

pipdoctor_latest_checkpoint() {
  local dir
  dir="$(pipdoctor_checkpoints_dir)"
  [ -d "$dir" ] || { echo "none found"; return; }
  local latest
  latest="$(ls "$dir" 2>/dev/null | sort | tail -1)"
  if [ -z "$latest" ]; then
    echo "none found"
  else
    echo "$latest"
  fi
}

# ------------------------------------------------------------------
# Build
# ------------------------------------------------------------------

# Runs the production build. Returns bash's normal 0/non-zero exit status;
# callers decide whether to show output (verify-pipdoctor) or suppress it
# unless it fails (start-pipdoctor).
pipdoctor_run_build() {
  (cd "$PROJECT_ROOT" && npm run build)
}

# ------------------------------------------------------------------
# Misc
# ------------------------------------------------------------------

pipdoctor_today() {
  date +%Y-%m-%d
}
