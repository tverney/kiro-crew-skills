#!/bin/bash
# preToolUse guard for the github-reviewer agent: comments stay in a pending review.
# Reads the hook event JSON on stdin and checks the shell command in it. Exit 2
# blocks the command and shows stderr to the agent; exit 0 lets it run.
# Compatible with bash 3.2.

payload=$(cat)

block() {
  printf 'GitHub reviewer: %s Leave comments only in one pending review; the user submits it on GitHub.\n' "$1" >&2
  exit 2
}

cmd=""
if command -v jq >/dev/null 2>&1; then
  cmd=$(printf '%s' "$payload" | jq -r '
    (.tool_input | if type == "string" then (fromjson? // {command: .}) else . end)
    | if type == "object" then (.command // .cmd // empty) else empty end' 2>/dev/null)
fi
[ -n "$cmd" ] || cmd=$payload

has() { printf '%s' "$cmd" | grep -Eq -- "$1"; }

# Direct API calls and token reads would go around every check below.
if has 'api\.github\.com|uploads\.github\.com|gh[[:space:]]+auth[[:space:]]+token|GH_TOKEN|GITHUB_TOKEN|GH_ENTERPRISE_TOKEN'; then
  block "Direct GitHub API calls and token reads are blocked."
fi

if has '(^|[^[:alnum:]_.-])git[[:space:]]([^;&|]*[[:space:]])?push([[:space:]";&|)]|$)'; then
  block "git push is blocked."
fi

# Every gh subcommand must be read-only. gh api is checked after this loop.
subs=$(printf '%s' "$cmd" |
  grep -oE '(^|[^[:alnum:]_./-])gh[[:space:]]+[a-z][a-z-]*([[:space:]]+[a-z][a-z-]*)?' |
  sed -E 's/^[^g]*gh[[:space:]]+//')
api_calls=0
while IFS= read -r sub; do
  [ -n "$sub" ] || continue
  set -- $sub
  case "$1" in
    api) api_calls=$((api_calls + 1)) ;;
    pr)
      case "${2:-}" in
        view | diff | checkout | list | status | checks) ;;
        *) block "gh pr ${2:-} is blocked." ;;
      esac
      ;;
    repo)
      case "${2:-}" in
        view | clone) ;;
        *) block "gh repo ${2:-} is blocked." ;;
      esac
      ;;
    issue)
      case "${2:-}" in
        view | list) ;;
        *) block "gh issue ${2:-} is blocked." ;;
      esac
      ;;
    auth)
      [ "${2:-}" = status ] || block "gh auth ${2:-} is blocked."
      ;;
    search | version | help) ;;
    *) block "gh $1 is blocked." ;;
  esac
done <<SUBS
$subs
SUBS

[ "$api_calls" -gt 0 ] || exit 0

if has '(^|[[:space:]/"])graphql([[:space:]"]|$)'; then
  block "gh api graphql is blocked."
fi

method=$(printf '%s' "$cmd" |
  grep -oE -- '(-X|--method)([[:space:]]+|=)[A-Za-z]+' |
  sed -E 's/^(-X|--method)([[:space:]]+|=)//' | tr '[:lower:]' '[:upper:]' | sort -u)
fields=no
has '(^|[[:space:]])(-f|-F|--field|--raw-field)([[:space:]=]|$)' && fields=yes
input_flag=no
has '(^|[[:space:]])--input([[:space:]=]|$)' && input_flag=yes

# Reads: no method and no body, or an explicit GET (gh sends GET fields as query).
if [ -z "$method" ] && [ "$fields" = no ] && [ "$input_flag" = no ]; then
  exit 0
fi
if [ "$method" = GET ] && [ "$input_flag" = no ]; then
  exit 0
fi

# The one write allowed: create a pending review from a payload file.
[ "$api_calls" -eq 1 ] || block "A gh api write must be the only gh api call in its command."
[ -z "$method" ] || [ "$method" = POST ] || block "gh api with method $method is blocked."
[ "$fields" = no ] || block "Pass the review as a payload file with --input, not as fields."
has 'repos/[^/[:space:]"]+/[^/[:space:]"]+/pulls/[0-9]+/reviews([[:space:]"]|$)' ||
  block "The only gh api write allowed is POST repos/<owner>/<repo>/pulls/<number>/reviews."
input=$(printf '%s' "$cmd" |
  grep -oE -- '--input([[:space:]]+|=)[^[:space:]"\\;&|]+' | head -n 1 |
  sed -E "s/^--input([[:space:]]+|=)//; s/^'//; s/'\$//")
case "$input" in
  /*) ;;
  *) block "Pass the payload file to --input as an absolute path." ;;
esac
[ -r "$input" ] || block "The payload file $input cannot be read."
if command -v jq >/dev/null 2>&1; then
  jq -e 'type == "object" and (has("event") | not)' "$input" >/dev/null 2>&1 ||
    block "The payload must be a JSON object with no event key: a review with an event is submitted at once."
elif grep -q '"event"' "$input"; then
  block "The payload must have no event key: a review with an event is submitted at once."
fi
exit 0
