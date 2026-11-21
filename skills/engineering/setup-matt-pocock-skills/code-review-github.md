# Code review: GitHub

Change proposals for this repo are GitHub pull requests. Use the `gh` CLI for all operations.

## Conventions

- **Create a change proposal**: push the branch with `git push -u origin <branch>`, then `gh pr create --draft --base <base> --title "..." --body "..."`. Use `--body-file -` with a heredoc for multi-line bodies. If GitHub rejects `--draft` (draft pull requests in private repos need a paid plan), ask the user before creating it without `--draft`, since it then opens ready for review.
- **Read a change proposal**: `gh pr view <number> --json number,title,body,state,isDraft,baseRefName,headRefName,url` for the description, `gh pr view <number> --comments` for the comments (off a TTY, `--comments` prints only the comments, not the body), and `gh pr diff <number>` for the diff.
- **Update the description**: `gh pr edit <number> --body "..."`, or `--body-file -` with a heredoc. This replaces the whole body, so read the current body first and edit it.
- **Publish a new revision**: commit on the pull request's head branch, then `git push`. The pull request picks up the new commits; there is no separate revision command.
- **Comment on a change proposal**: `gh pr comment <number> --body "..."`
- **Mark ready for review**: `gh pr ready <number>`. `gh pr ready <number> --undo` turns it back into a draft.

Infer the repo from `git remote -v`; `gh` does this automatically when run inside a clone.

In a fork, `gh pr create` can default to the upstream parent as the base repo, so before the first `gh pr create` of a session, check the target with `gh repo view --json nameWithOwner` and confirm with the user which repo the pull request opens against.
