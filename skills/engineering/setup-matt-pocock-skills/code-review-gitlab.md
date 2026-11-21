# Code review: GitLab

Change proposals for this repo are GitLab merge requests. Use the [`glab`](https://gitlab.com/gitlab-org/cli) CLI for all operations.

## Conventions

- **Create a change proposal**: push the branch with `git push -u origin <branch>`, then `glab mr create --draft --source-branch <branch> --target-branch <base> --title "..." --description "..." --yes`. Use a heredoc for multi-line descriptions. `--yes` skips the confirmation prompt.
- **Read a change proposal**: `glab mr view <number>` for the description, `glab mr view <number> --comments` for the description with its comments and activity, and `glab mr diff <number>` for the diff. Use `-F json` for machine-readable output.
- **Update the description**: `glab mr update <number> --description "..."`. This replaces the whole description, so read the current one first and edit it.
- **Publish a new revision**: commit on the merge request's source branch, then `git push`. The merge request picks up the new commits; there is no separate revision command.
- **Comment on a change proposal**: `glab mr note <number> --message "..."`. GitLab calls comments "notes". Recent `glab` releases mark `--message` on `glab mr note` as deprecated; there, use `glab mr note create <number> --message "..."`.
- **Mark ready for review**: `glab mr update <number> --ready`. `glab mr update <number> --draft` turns it back into a draft.

Infer the repo from `git remote -v`; `glab` does this automatically when run inside a clone.
