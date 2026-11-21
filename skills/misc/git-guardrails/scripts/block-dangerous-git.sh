#!/bin/bash
# Kiro Crew PreToolUse hook: blocks dangerous git commands on the shell tool.
# Kiro Crew sends the event as JSON on stdin. Exit 2 blocks the call, and the
# agent sees stderr. Exit 0 lets the call run.

INPUT=$(cat)

# The command is tool_input.command. tool_name is the call's title and cwd is
# the Kiro Crew process's directory, so neither decides the verdict.
COMMAND=""
if command -v jq >/dev/null 2>&1; then
  COMMAND=$(printf '%s' "$INPUT" | jq -r '.tool_input.command // empty' 2>/dev/null)
fi

# Without jq, or when the event has no tool_input.command, check the raw event
# text instead. It holds the title and every input field, so this fallback can
# block more than needed but never less.
SHOWN=$COMMAND
if [ -z "$COMMAND" ]; then
  COMMAND=$INPUT
  SHOWN="this shell call"
fi

DANGEROUS_PATTERNS=(
  "git push"
  "git reset --hard"
  "git clean -fd"
  "git clean -f"
  "git branch -D"
  "git checkout \."
  "git restore \."
  "push --force"
  "reset --hard"
)

for pattern in "${DANGEROUS_PATTERNS[@]}"; do
  if printf '%s\n' "$COMMAND" | grep -qE "$pattern"; then
    echo "BLOCKED: '$SHOWN' matches dangerous pattern '$pattern'. The user has prevented you from doing this." >&2
    exit 2
  fi
done

exit 0
