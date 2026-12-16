#!/bin/bash
# preToolUse guard for the tech-writer agent: shell commands are read-only, apart from
# devto.mjs, which only creates and updates private drafts. Every simple command must
# start with an allowed program; anything else is blocked. Reads the hook event JSON on
# stdin. Exit 2 blocks the command and shows stderr to the agent; exit 0 lets it run.
# Compatible with bash 3.2.

here=$(cd "$(dirname "$0")" && pwd)
payload=$(cat)

block() {
  printf 'Tech writer: %s Shell is read-only: write files with the file tool in the work folder, and leave publishing to the author.\n' "$1" >&2
  exit 2
}

cmd=""
if command -v jq >/dev/null 2>&1; then
  cmd=$(printf '%s' "$payload" | jq -r '
    (.tool_input | if type == "string" then (fromjson? // {command: .}) else . end)
    | if type == "object" then (.command // .cmd // empty) else empty end' 2>/dev/null)
fi
if [ -z "$cmd" ]; then
  cmd=$(printf '%s' "$payload" | sed -nE 's/.*"command"[[:space:]]*:[[:space:]]*"(([^"\\]|\\.)*)".*/\1/p' | head -n 1 |
    sed -E 's/\\"/"/g; s/\\\\/\\/g')
fi
[ -n "$cmd" ] || block "An unreadable command is blocked."

case "$cmd" in
  *'`'* | *'$('* | *'<('* | *'>('*) block "Command substitution is blocked." ;;
esac

# Output may go only to /dev/null or be merged into stdout.
rest=$(printf '%s' "$cmd" | sed -E 's/[0-9]*>&[0-9]+//g; s/[0-9&]*>>?[[:space:]]*\/dev\/null//g')
case "$rest" in *'>'*) block "Writing output to a file is blocked." ;; esac

# Credentials and API keys are never read or set through the shell.
if printf '%s' "$cmd" | grep -Eiq '\.ssh|\.aws|\.config/gh|\.netrc|\.gnupg|keychain|api[-_]?key|token|secret|password|devto_|node_options'; then
  block "Commands that name credentials, API keys or tokens are blocked."
fi

check_git() {
  while [ $# -gt 0 ]; do
    case "$1" in
      -C) shift; [ $# -gt 0 ] && shift ;;
      -c* | --exec-path* | --git-dir* | --work-tree*) block "git $1 is blocked." ;;
      -*) shift ;;
      *) break ;;
    esac
  done
  case "${1:-}" in
    log | show | shortlog | rev-list | ls-files | describe | rev-parse | blame | status | diff | tag | branch) ;;
    *) block "git ${1:-} is blocked: only reads such as git log and git show." ;;
  esac
  sub=$1
  shift
  for a in "$@"; do
    case "$a" in --output* | --ext-diff | --textconv | -o) block "git $a is blocked." ;; esac
    if [ "$sub" = tag ] || [ "$sub" = branch ]; then
      case "$a" in -l | --list | -a | --all | -r | --remotes | -v | -vv | --contains* | --sort* | --format* | --merged* | --points-at* | -n*) ;; *) block "git $sub $a is blocked: only listing." ;; esac
    fi
  done
}

check_gh() {
  case "${1:-} ${2:-}" in
    "repo view" | "repo list" | "release list" | "release view" | "pr list" | "pr view" | "issue list" | "issue view" | "auth status" | "search repos" | "search code") return 0 ;;
  esac
  [ "${1:-}" = api ] || block "gh ${1:-} ${2:-} is blocked: only reads."
  shift
  for a in "$@"; do
    case "$a" in
      graphql | /graphql) block "gh api graphql is blocked." ;;
      -X* | --method* | -f* | -F* | --field* | --raw-field* | --input*) block "gh api $a is blocked: only GET reads, with parameters in the URL." ;;
    esac
  done
}

check_find() {
  for a in "$@"; do
    case "$a" in -delete | -exec | -execdir | -ok | -okdir | -fprint* | -fls) block "find $a is blocked." ;; esac
  done
}

check_node() {
  case "${1:-}" in
    --version | -v) [ -z "${2:-}" ] && return 0 ;;
    "$here/devto.mjs") ;;
    *) block "node may run only $here/devto.mjs." ;;
  esac
  case "${2:-}" in
    list | create | update) ;;
    *) block "devto.mjs ${2:-} is not a command: use list, create or update." ;;
  esac
}

# One simple command per line. Quoted text containing ; & or | splits too, which
# only ever blocks more, never less.
segments=$(printf '%s\n' "$rest" | tr ';&|' '\n\n\n')
while IFS= read -r seg; do
  set -f
  # shellcheck disable=SC2086
  set -- $seg
  set +f
  while [ $# -gt 0 ]; do
    case "$1" in
      '(' | '{' | '!' | then | do | else) shift ;;
      *) break ;;
    esac
  done
  [ $# -gt 0 ] || continue
  prog=$(printf '%s' "$1" | tr -d "\"'")
  case "$prog" in
    [A-Za-z_]*=*) block "Setting environment variables in a command is blocked." ;;
  esac
  shift
  case "$prog" in
    ls | wc | head | tail | grep | egrep | fgrep | sort | uniq | cut | tr | date | pwd | file | stat | du | cat | basename | dirname | realpath | diff | echo | printf | true | test | '[' | ')' | '}' | fi | done) ;;
    git) check_git "$@" ;;
    gh) check_gh "$@" ;;
    find) check_find "$@" ;;
    node) check_node "$(printf '%s' "${1:-}" | tr -d "\"'")" "${2:-}" ;;
    cd)
      [ $# -le 1 ] || block "cd takes one directory."
      ;;
    *) block "$prog is not on the read-only list." ;;
  esac
done <<SEGMENTS
$segments
SEGMENTS
exit 0
