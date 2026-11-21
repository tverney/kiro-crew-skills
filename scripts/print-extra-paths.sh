#!/usr/bin/env bash
set -euo pipefail

# Prints the two directories Kiro Crew loads from this repo. Add both paths to
# `skills.extra_paths` in `~/.kiro/crew/config.json`. Writes nothing.

ROOT="$(cd "$(dirname "$0")/.." && pwd -P)"

printf '%s\n' "$ROOT/skills/engineering" "$ROOT/skills/productivity"
