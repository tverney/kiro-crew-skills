#!/usr/bin/env bash
# Print one line per skill under skills/: the folder name for promoted skills
# (the name Kiro Crew discovers), the repo-relative SKILL.md path otherwise.
set -euo pipefail
REPO="$(cd "$(dirname "$0")/.." && pwd)"
cd "$REPO"
[ -d skills ] || exit 0
find skills -type d -name node_modules -prune -o ! -type d -name SKILL.md -print |
  sed -E 's#^skills/(engineering|productivity)/([^/]+)/SKILL\.md$#\2#' |
  LC_ALL=C sort
