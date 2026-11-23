# GitHub reviewer agent

`github-reviewer` is a custom agent for kiro-cli and Kiro Crew. Give it a GitHub pull request (`owner/repo#123` or a pull request URL) and it:

1. reads the pull request, its linked issues and the comments other reviewers already left;
2. clones the repo into your review folder and checks the pull request out;
3. reviews it with this repo's [`code-review`](../../skills/engineering/code-review/SKILL.md) skill, along the skill's two axes: Standards (the repo's documented standards plus the smell baseline) and Spec (the pull request against its description and linked issues);
4. follows up on an earlier review of the same pull request, and applies the lessons in `LESSONS.md` in your review folder;
5. writes the numbered review to `pr_review_<owner>__<repo>_<number>_<YYYYMMDD_HHMMSS>.md` in your review folder;
6. leaves each numbered comment in a **pending review** on the pull request, and tells you how many it left.

A pending review is GitHub's draft: nobody else sees it until you submit it. Open the pull request's **Files changed** tab, edit or delete the comments you don't want, and submit the review yourself. The agent never submits, approves or requests changes.

## Files

| File | What it is |
|---|---|
| `github-reviewer.template.json` | The agent definition, with placeholders for this machine's paths. |
| `install.mjs` | Fills in the paths and writes `~/.kiro/agents/github-reviewer.json`. |
| `PROMPT.md` | The review procedure. The installer puts it in the agent's prompt. |
| `COMMENT-FORMAT.md` | The comment format, the review body and the review file layout. |
| `pending-review-guard.sh` | The preToolUse guard that blocks every GitHub write except the pending review. |

## Install

You need the [GitHub CLI](https://cli.github.com/), logged in with `gh auth login`, and Node.js. From your clone of this repo:

```bash
node agents/github-reviewer/install.mjs
```

It writes `~/.kiro/agents/github-reviewer.json`, with paths for this clone, and creates the review folder. The default review folder is `~/pr-reviews`; pass `--reviews <dir>` to use another. It refuses to replace an existing file unless you pass `--force`.

After a `git pull`, run it again with `--force` to pick up changes to the prompt or the guard.

## Use it from kiro-cli

Interactive: run `kiro-cli chat --agent github-reviewer` and send the pull request, such as `octo-org/widgets#42`.

One shot: `kiro-cli chat --agent github-reviewer --no-interactive "octo-org/widgets#42"`.

## Use it in Kiro Crew

In a chat, pick `github-reviewer` in the agent picker and send the pull request. In Kiro Crew, the `code-review` skill dispatches its two axes as parallel workers.

As a Bot:

1. Install the agent (see **Install**).
2. Create a Bot with a name other than `github-reviewer`, such as "PR Reviewer". A Bot and an agent that share a name clash in the Bot editor.
3. In the Bot's editor, choose **Add abilities** and pick `github-reviewer`.
4. Run the Bot on the Kiro Agent (KAS) harness. Kiro Crew applies an added agent's hooks only to a Bot on KAS.

The guard runs on the Bot's worker sessions. The Bot's own chat runs Kiro Crew's stock spec, which has a shell but not this guard, so let the Bot hand the review to a worker.

## Pending-review guarantees

1. **Guard hook.** A preToolUse hook runs `pending-review-guard.sh` before every shell command. It allows read-only `gh` commands (`gh pr view`, `diff`, `checkout`, `gh repo clone`, `gh issue view`, `gh api` reads) and `git` commands other than `git push`. It allows one write: `gh api --method POST repos/<owner>/<repo>/pulls/<number>/reviews --input <file>`, where the file is a JSON object with no `event` key, so the review stays pending. It blocks everything else that writes to GitHub, including `gh pr review`, `gh pr comment`, `gh pr merge`, a review's `events` endpoint, `gh api graphql`, direct calls to `api.github.com` and reading the token with `gh auth token`.
2. **Prompt.** `PROMPT.md` tells the agent never to submit, approve, request changes or push.
3. **Writes.** The agent's only file writes that run without asking are in the review folder.

What the guarantees do not cover:

- The guard reads the command text. A command it cannot read, or a tool other than the GitHub CLI that talks to GitHub, is outside it.
- A guard that crashes or times out lets the command run in kiro-cli. The guard depends only on bash, `grep`, `sed` and `sort`, plus `jq` when it is installed.
- GitHub allows one pending review per person on a pull request. If you already have one, the agent stops and asks you to submit or delete it first.

Test the guard by piping a call to it. Each line prints the exit code:

- `echo '{"tool_name":"shell","tool_input":{"command":"gh pr review 1 --approve"}}' | bash pending-review-guard.sh; echo $?` prints the reason and `2`.
- `echo '{"tool_name":"shell","tool_input":{"command":"gh pr view 1"}}' | bash pending-review-guard.sh; echo $?` prints `0`.
