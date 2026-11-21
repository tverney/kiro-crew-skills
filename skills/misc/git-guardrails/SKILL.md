---
name: git-guardrails
description: Set up a Kiro Crew hook to block dangerous git commands (push, reset --hard, clean, branch -D, etc.) before they execute. Use when user wants to prevent destructive git operations, add git safety hooks, or block git push/reset.
triggers: prevent destructive git operations, add git safety hooks, block git push/reset
---

# Setup Git Guardrails

Sets up a Kiro Crew `PreToolUse` hook that intercepts and blocks dangerous git commands before the agent runs them.

## What Gets Blocked

- `git push` (all variants including `--force`)
- `git reset --hard`
- `git clean -f` / `git clean -fd`
- `git branch -D`
- `git checkout .` / `git restore .`

When blocked, the agent sees the hook's stderr: a message telling it that it does not have authority to access these commands.

## Steps

### 1. Offer the simpler route

Kiro Crew can block these commands without a script. Describe both routes and ask the user which one they want:

- **Denied-command patterns (simpler).** In Kiro Crew, open Settings > Security and add your own patterns under Denied Commands. Each pattern is a Python-compatible regex that Kiro Crew's `PreToolUse` gate searches for in every command, ignoring case, alongside its built-in rules. Give the user these patterns, one per entry:

  ```text
  git\s+push
  git\s+reset\s+--hard
  git\s+clean\s+-f
  git\s+branch\s+-D
  git\s+checkout\s+\.
  git\s+restore\s+\.
  ```

  Because matching ignores case, `git\s+branch\s+-D` also blocks `git branch -d`. To keep `-d` allowed, enter it as `git\s+branch\s+(?-i:-D)`. Keep each command its own entry: Kiro Crew rejects a pattern with a top-level `|`. If the user picks this route, stop here.

- **Hook script.** Continue with step 2. The script keeps the blocked list in one file and can hold checks a single regex cannot express.

### 2. Copy the hook script

The bundled script is at: [scripts/block-dangerous-git.sh](scripts/block-dangerous-git.sh)

Copy it to `~/.kiro/crew/hooks/block-dangerous-git.sh`, creating the `hooks` folder if it does not exist. If the user runs Kiro Crew with `KIROCREW_HOME` set, use that folder in place of `~/.kiro/crew` here and in step 3.

Make it executable with `chmod +x`.

The script reads the hook event JSON on stdin and takes the command from `tool_input.command`. It parses with `jq` when `jq` is on the `PATH`; without `jq`, or when the event has no `tool_input.command`, it checks the raw event text, which can block more but never less. On a match it exits 2 with the reason on stderr.

### 3. Register the hook on the Hooks page

Kiro Crew keeps script hooks in `~/.kiro/crew/hooks.json`. Ask the user to add the hook through the Hooks page in the Kiro Crew dashboard rather than editing that file: choose **+ New Hook** and enter these values.

| Field | Value |
|---|---|
| Hook name | `block-dangerous-git` |
| Trigger | `PreToolUse` |
| Matcher | `shell` |
| Command | `~/.kiro/crew/hooks/block-dangerous-git.sh` |
| Timeout | the default, 30 seconds |

Every Kiro Crew backend matches `shell` to its shell tool, so the hook runs before each shell command and before no other tool. Hooks-page hooks apply to every session; there is no per-project scope.

A Hooks-page `PreToolUse` hook blocks the tool on any exit other than 0, including a missing script, a script that is not executable, or a timeout. Copy the script and run `chmod +x` before saving the hook. Tell the user to disable the hook before moving or deleting the script, or every shell command is blocked.

### 4. Ask about customization

Ask if user wants to add or remove any patterns from the blocked list. Edit `DANGEROUS_PATTERNS` in the copied script accordingly. The hook runs the script on every shell call, so an edit takes effect on the next one.

### 5. Verify

Run a quick test against the copied script. The hook and Kiro Crew's own denied rules both check the text of every shell command, so put the sample event in a file instead of on the command line. Write `/tmp/git-guardrails-event.json` with the file-writing tool:

```json
{"hook_event_name":"PreToolUse","cwd":"/","tool_name":"shell","tool_input":{"command":"git push origin main"}}
```

Then run:

```bash
~/.kiro/crew/hooks/block-dangerous-git.sh < /tmp/git-guardrails-event.json; echo "exit $?"
```

Should exit with code 2 and print a BLOCKED message to stderr. Change the command in the file to `git status` and run it again: it should exit 0. Delete the file afterwards.

Then ask the user to press **Test** on the hook on the Hooks page. A test sends no tool input, so it should report exit code 0, which confirms Kiro Crew can find and run the script.
