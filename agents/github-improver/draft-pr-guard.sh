#!/bin/bash
# preToolUse guard shared by the github-improver and github-ux-designer agents: GitHub
# writes are limited to pushing <prefix>/ branches to origin and opening draft pull
# requests from them, and a server may not bind to every interface. The branch prefix is
# the first argument (default: improve). Reads the hook
# event JSON on stdin and checks the shell command in it. Exit 2 blocks the command and
# shows stderr to the agent; exit 0 lets it run. Compatible with bash 3.2.

prefix=${1:-improve}
case "$prefix" in
  '' | -* | *[!a-z0-9-]*) printf 'Draft-PR guard: invalid branch prefix %s.\n' "$prefix" >&2; exit 2 ;;
esac
payload=$(cat)

block() {
  printf 'Draft-PR guard: %s Push only %s/<name> branches to origin and open only draft pull requests; the user marks them ready and merges.\n' "$1" "$prefix" >&2
  exit 2
}

# The first "command" string in the payload, unescaped, for when jq is missing.
json_command() {
  printf '%s' "$1" | awk '
    BEGIN { RS = "\001"; hex = "0123456789abcdef" }
    {
      if (!match($0, /"command"[ \t\r\n]*:[ \t\r\n]*"/)) exit
      s = substr($0, RSTART + RLENGTH); n = length(s); out = ""
      for (i = 1; i <= n; i++) {
        c = substr(s, i, 1)
        if (c == "\"") break
        if (c != "\\") { out = out c; continue }
        i++; d = substr(s, i, 1)
        if (d == "n") out = out "\n"
        else if (d == "t") out = out "\t"
        else if (d == "u") {
          h = tolower(substr(s, i + 1, 4)); i += 4
          v = 0
          for (j = 1; j <= 4; j++) v = v * 16 + index(hex, substr(h, j, 1)) - 1
          out = out (v > 31 && v < 127 ? sprintf("%c", v) : "?")
        }
        else if (d != "r") out = out d
      }
      printf "%s", out
    }'
}

cmd=""
if command -v jq >/dev/null 2>&1; then
  cmd=$(printf '%s' "$payload" | jq -r '
    (.tool_input | if type == "string" then (fromjson? // {command: .}) else . end)
    | if type == "object" then (.command // .cmd // empty) else empty end' 2>/dev/null)
fi
[ -n "$cmd" ] || cmd=$(json_command "$payload")
[ -n "$cmd" ] || cmd=$payload

has() { printf '%s' "$cmd" | grep -Eq -- "$1"; }
count() { printf '%s' "$cmd" | grep -oE -- "$1" | wc -l | tr -d '[:space:]'; }

# Token reads and direct API calls would go around every check below.
if has 'api\.github\.com|uploads\.github\.com|GH_TOKEN|GITHUB_TOKEN|GH_ENTERPRISE_TOKEN|gh/hosts\.yml|find-internet-password'; then
  block "Direct GitHub API calls and token reads are blocked."
fi
has '--no-verify' && block "--no-verify is blocked: fix what the hook reports instead."

# Dev servers bind to loopback only: 0.0.0.0, :: or a bare Vite --host would expose them.
if has '(^|[[:space:]])(HOST|HOSTNAME)=(0\.0\.0\.0|::|\[::\]|\*)([[:space:]]|$)' ||
  has '(--host(name)?|-H)([[:space:]]+|=)(0\.0\.0\.0|::|\[::\]|\*)([[:space:]]|$)' ||
  has '(^|[[:space:]])--host([[:space:]]*$|[[:space:]]+-)'; then
  block "Binding a server to every interface is blocked: use 127.0.0.1."
fi

# Splits the command into simple commands, one per line, with their words separated
# by \037 and shell quotes removed. The string after a -c flag or eval is split too.
segments() {
  printf '%s' "$1" | awk '
    BEGIN { SEP = "\037"; RS = "\001" }
    function flush() {
      if (tok != "" || quoted) {
        if (nest) q[++qn] = tok
        nest = (tok ~ /^-[A-Za-z]*c$/ || tok == "eval")
        line = (nt ? line SEP : "") tok
        nt++
      }
      tok = ""; quoted = 0
    }
    function endseg() {
      flush()
      if (nt) print line
      line = ""; nt = 0; nest = 0
    }
    function split_cmd(s,   i, n, c, quote) {
      tok = ""; quoted = 0; line = ""; nt = 0; nest = 0; quote = ""
      n = length(s)
      for (i = 1; i <= n; i++) {
        c = substr(s, i, 1)
        if (quote == "\047") { if (c == "\047") quote = ""; else tok = tok c; continue }
        if (quote == "\"") {
          if (c == "\\" && i < n) { i++; tok = tok substr(s, i, 1); continue }
          if (c == "\"") { quote = ""; continue }
          tok = tok c; continue
        }
        if (c == "\\" && i < n) { i++; c = substr(s, i, 1); if (c != "\n") tok = tok c; continue }
        if (c == "\047" || c == "\"") { quote = c; quoted = 1; continue }
        if (c == " " || c == "\t") { flush(); continue }
        if (c == ">" || c == "<") { if (!quoted && tok ~ /^[0-9]+$/) tok = ""; endseg(); continue }
        if (index(";|&()`\n", c)) { endseg(); continue }
        tok = tok c
      }
      endseg()
    }
    { q[1] = $0; qn = 1; for (qi = 1; qi <= qn && qi <= 20; qi++) split_cmd(q[qi]) }
  '
}

is_own_branch() { printf '%s' "$1" | grep -Eq "^$prefix/[A-Za-z0-9._/-]+\$" && ! printf '%s' "$1" | grep -q '\.\.'; }
upper() { printf '%s' "$1" | tr '[:lower:]' '[:upper:]'; }

pushes=0
gh_calls=0

check_push() {
  remote=""
  refs=0
  for a in "$@"; do
    case "$a" in
      -u | --set-upstream | -q | --quiet | -v | --verbose | --porcelain | --progress) ;;
      -*) block "git push $a is blocked." ;;
      *)
        if [ -z "$remote" ]; then
          [ "$a" = origin ] || block "git push to $a is blocked: push to origin."
          remote=$a
        else
          is_own_branch "$a" || block "Pushing $a is blocked."
          refs=$((refs + 1))
        fi
        ;;
    esac
  done
  [ "$refs" -gt 0 ] || block "Name the branch: git push -u origin $prefix/<name>."
  pushes=$((pushes + 1))
}

check_git() {
  while [ $# -gt 0 ]; do
    case "$1" in
      -C | --git-dir | --work-tree | --namespace) shift; [ $# -gt 0 ] && shift ;;
      -c*) block "git -c is blocked." ;;
      --version | --help | -h) return 0 ;;
      -*) shift ;;
      *) break ;;
    esac
  done
  [ $# -gt 0 ] || return 0
  sub=$1
  shift
  case "$sub" in
    push) check_push "$@" ;;
    config)
      case "${1:-}" in
        --get | --get-all | --get-regexp | --list | -l | get | list) ;;
        *) block "git config ${1:-} is blocked: only reads such as git config --get are allowed." ;;
      esac
      ;;
    remote)
      case "${1:-}" in
        "" | -v | --verbose | show | get-url) ;;
        *) block "git remote ${1} is blocked." ;;
      esac
      ;;
    commit)
      for a in "$@"; do
        case "$a" in
          --*) ;;
          -*n*) block "git commit $a is blocked: -n skips the hooks." ;;
        esac
      done
      ;;
    credential | credential-* | send-email | request-pull | http-push) block "git $sub is blocked." ;;
  esac
}

check_pr_create() {
  draft=no
  head=""
  body=no
  while [ $# -gt 0 ]; do
    case "$1" in
      -d | --draft) draft=yes ;;
      -H | --head) shift; head=${1:-} ;;
      --head=*) head=${1#--head=} ;;
      -F | --body-file) shift; [ -n "${1:-}" ] && body=yes ;;
      --body-file=*) body=yes ;;
      -B | --base | -t | --title | -R | --repo) shift ;;
      --base=* | --title=* | --repo=* | --dry-run) ;;
      *) block "gh pr create $1 is blocked: use only --repo, --draft, --base, --head, --title and --body-file." ;;
    esac
    [ $# -gt 0 ] && shift
  done
  [ "$draft" = yes ] || block "gh pr create needs --draft."
  is_own_branch "$head" || block "gh pr create needs --head $prefix/<name>."
  [ "$body" = yes ] || block "Pass the body with --body-file <file>."
}

check_api() {
  method=""
  fields=no
  input=no
  while [ $# -gt 0 ]; do
    case "$1" in
      graphql | /graphql) block "gh api graphql is blocked." ;;
      -X | --method) shift; method=$(upper "${1:-}") ;;
      --method=*) method=$(upper "${1#--method=}") ;;
      -X*) method=$(upper "${1#-X}") ;;
      --input) shift; input=yes ;;
      --input=*) input=yes ;;
      -f | -F | --field | --raw-field) shift; fields=yes ;;
      -f* | -F* | --field=* | --raw-field=*) fields=yes ;;
      -H | --header | -q | --jq | -t | --template | --hostname | --cache | -p | --preview) shift ;;
    esac
    [ $# -gt 0 ] && shift
  done
  [ -z "$method" ] && [ "$fields" = no ] && [ "$input" = no ] && return 0
  [ "$method" = GET ] && [ "$input" = no ] && return 0
  block "gh api writes are blocked."
}

GH_GROUPS=' pr repo issue api auth release secret variable workflow run gist label ruleset cache codespace project org extension alias config ssh-key gpg-key attestation browse status search co agent-task preview '

# check_gh <strict> <words after gh>. Not strict: gh is an argument of another command,
# so it is checked only when the next word is a gh command.
check_gh() {
  strict=$1
  shift
  if [ "$strict" = no ]; then
    case "$GH_GROUPS" in *" ${1:-none} "*) ;; *) return 0 ;; esac
  fi
  gh_calls=$((gh_calls + 1))
  [ $# -gt 0 ] || return 0
  group=$1
  shift
  case "$group" in
    --version | --help | -h | version | help | search | status) ;;
    pr)
      case "${1:-}" in
        view | diff | list | status | checks | checkout) ;;
        create) shift; check_pr_create "$@" ;;
        *) block "gh pr ${1:-} is blocked." ;;
      esac
      ;;
    repo)
      case "${1:-}" in
        view | clone) ;;
        *) block "gh repo ${1:-} is blocked." ;;
      esac
      ;;
    issue)
      case "${1:-}" in
        view | list | status) ;;
        *) block "gh issue ${1:-} is blocked." ;;
      esac
      ;;
    run)
      case "${1:-}" in
        view | list) ;;
        *) block "gh run ${1:-} is blocked." ;;
      esac
      ;;
    auth) [ "${1:-}" = status ] || block "gh auth ${1:-} is blocked." ;;
    api) check_api "$@" ;;
    *) block "gh $group is blocked." ;;
  esac
}

while IFS= read -r seg; do
  [ -n "$seg" ] || continue
  IFS=$'\037' read -r -a words <<<"$seg"
  i=0
  n=${#words[@]}
  prev=""
  while [ "$i" -lt "$n" ]; do
    # A word starts a command at the start, after a prefix command or after VAR=value.
    case "$i:$prev" in
      0:* | *:env | *:sudo | *:command | *:exec | *:xargs | *:time | *:nohup | *:nice | *:eval | *:builtin | *:then | *:do | *:else | *:if | *:while | *:until | *:! | *:*=*) strict=yes ;;
      *) strict=no ;;
    esac
    case "${words[$i]##*/}" in
      git) check_git "${words[@]:$((i + 1))}" ;;
      gh) check_gh "$strict" "${words[@]:$((i + 1))}" ;;
    esac
    prev=${words[$i]}
    i=$((i + 1))
  done
done <<SEGMENTS
$(segments "$cmd")
SEGMENTS

# A git push or gh call the parser did not see as a command, such as one inside a
# script string, is outside every check above.
raw_pushes=$(($(count '(^|[^[:alnum:]_.-])git[[:space:]]([^;&|]*[[:space:]])?push([[:space:]"'\'']|$)') - $(count 'stash[[:space:]]+push([[:space:]]|$)')))
[ "$raw_pushes" -le "$pushes" ] ||
  block "A git push that is not its own command is blocked, including the words git push in a title or message."
raw_gh=$(count "(^|[^[:alnum:]_.-])gh[[:space:]]+($(printf '%s' "$GH_GROUPS" | sed -E 's/^ +| +$//g; s/ +/|/g'))([[:space:]]|\$)")
[ "$raw_gh" -le "$gh_calls" ] ||
  block "A gh call that is not its own command is blocked, including the words gh plus a command in a title or message."
exit 0
