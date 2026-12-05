# GitHub improver agent

`github-improver` is a custom agent for kiro-cli and Kiro Crew. Give it a GitHub repository (`owner/repo` or its URL) and it:

1. clones the repository into your work folder, reads its contributing guide, glossary and ADRs, and finds its install, build and test commands;
2. runs the tests on the default branch as a baseline;
3. scans for **deepening opportunities** with this repo's [`improve-codebase-architecture`](../../skills/engineering/improve-codebase-architecture/SKILL.md) and [`codebase-design`](../../skills/engineering/codebase-design/SKILL.md) skills, and for **DRY opportunities** with [`DRY.md`](DRY.md): one rule, switch or definition written out in several places, backed by drift, co-change history or three or more copies;
4. writes every candidate to a report in your work folder, rated `Strong`, `Worth exploring` or `Speculative`, and ordered by **impact**: how many fewer files a change the history keeps making (such as adding an AWS operation) would touch, times how often it happened in the last year;
5. implements up to two `Strong` candidates, one branch each: tests at the seam first with [`tdd`](../../skills/engineering/tdd/SKILL.md), then the change, then a self-review with [`code-review`](../../skills/engineering/code-review/SKILL.md);
6. pushes each branch as `improve/<name>` and opens it as a **draft pull request**, with a body from the [`pr`](../../skills/engineering/pr/SKILL.md) skill.

You review each draft, mark it ready and merge it yourself. The agent never does.

Each pull request holds one candidate, or one slice of a larger candidate that stands on its own; once you merge a slice, the next run continues with the next one. Every pull request changes code: stale comments go in the report, never in a pull request of their own. It keeps the behaviour (the tests pass before and after), adds no dependency, and stays within about 150 lines of production code and 150 lines of tests. It may change an interface inside the repository when it updates every caller in the same pull request, but never what the repository publishes, such as a published package's API, CLI flags, endpoints or file formats. You never have more than three of its pull requests open in one repository.

## Files

| File | What it is |
|---|---|
| `github-improver.template.json` | The agent definition, with placeholders for this machine's paths. |
| `install.mjs` | Fills in the paths and writes `~/.kiro/agents/github-improver.json`. |
| `PROMPT.md` | The procedure. The installer puts it in the agent's prompt. |
| `DRY.md` | What counts as duplication, what doesn't, the evidence a candidate needs and how to fix it. |
| `REPORT-FORMAT.md` | The report layout, the candidate block and the pull request footer. |
| `draft-pr-guard.sh` | The preToolUse guard that limits GitHub writes to `improve/` branches and draft pull requests. `github-ux-designer` runs the same guard with the prefix `ux`. |

## Install

You need the [GitHub CLI](https://cli.github.com/), logged in with `gh auth login`, git with your name and email configured, and Node.js. From your clone of this repo:

```bash
node agents/github-improver/install.mjs
```

It writes `~/.kiro/agents/github-improver.json`, with paths for this clone, and creates the work folder. The default work folder is `~/codebase-improvements`; pass `--work <dir>` to use another. It refuses to replace an existing file unless you pass `--force`.

After a `git pull`, run it again with `--force` to pick up changes to the prompt or the guard.

## Use it

Send a repository, optionally with a direction or an option:

| Request | What it does |
|---|---|
| `octo-org/widgets` | Scan the hot spots, write the report, open up to two draft pull requests. |
| `octo-org/widgets, focus on src/billing` | The same, scanning only that area. |
| `octo-org/widgets report only` | Scan and write the report, open nothing. |
| `octo-org/widgets up to 1 pull request` | Open at most one (three at most). |
| `octo-org/widgets implement #4` | Implement the next slice of candidate 4 of the latest report, whatever its rating. |

From kiro-cli: `kiro-cli chat --agent github-improver`, then send the request. One shot: `kiro-cli chat --agent github-improver --no-interactive "octo-org/widgets"`.

To decline a pull request, close it with a comment that says why. On its next run the agent records the reason in `LESSONS.md` in the work folder and doesn't propose the change again. You can also tell it a convention or a mistake directly; it adds a lesson.

## Use it in Kiro Crew

In a chat, pick `github-improver` in the agent picker and send the request. In Kiro Crew, the scan and the self-review run as parallel workers.

As a Bot:

1. Install the agent (see **Install**).
2. Create a Bot with a name other than `github-improver`, such as "Codebase Improver". A Bot and an agent that share a name clash in the Bot editor.
3. In the Bot's editor, choose **Add abilities** and pick `github-improver`.
4. Run the Bot on the Kiro Agent (KAS) harness. Kiro Crew applies an added agent's hooks only to a Bot on KAS.
5. Optional: a weekly run, replacing `<bot>` with its id from `kirocrew agent list`:

   ```bash
   kirocrew cron add --cron "0 9 * * MON" --timezone America/Chicago --agent <bot> "Improve octo-org/widgets" "octo-org/widgets"
   ```

The guard runs on the Bot's worker sessions. The Bot's own chat runs Kiro Crew's stock spec, which has a shell but not this guard, so let the Bot hand the work to a worker.

Install, build and test commands are not on the agent's allowed list, so they ask for approval each time. If you trust a repository, allow its commands for the Bot.

## Guarantees

1. **Guard hook.** A preToolUse hook runs `draft-pr-guard.sh` before every shell command. It allows:
   - read-only `gh` commands: `gh pr view`, `diff`, `list`, `checks`, `gh repo view` and `clone`, `gh issue view`, `gh run view`, `gh api` reads;
   - `gh pr create` only with `--draft`, `--head improve/<name>` and `--body-file`, and no reviewers, labels or assignees;
   - `git`, except that a push must be `git push [-u] origin improve/<name>`.

   It blocks every other GitHub write, including `gh pr ready`, `merge`, `edit`, `comment` and `review`, `gh api` writes and `graphql`, force pushes, deleting a branch, pushing another branch or to another remote, `git config` writes, `git remote` changes, `git -c`, skipping hooks, reading the token, and direct calls to `api.github.com`. It also blocks a `git push` or `gh` call it cannot read as its own command, such as one inside a script string, and a server bound to every interface (`0.0.0.0`, `::`, a bare Vite `--host`).
2. **Prompt.** `PROMPT.md` forbids marking a pull request ready, merging it or touching anyone else's branch, and limits each run to two pull requests and each repository to three open ones.

After you change `PROMPT.md`, run the installer again with `--force`, then choose **Add abilities** and pick `github-improver` again in the Bot's editor: a Bot keeps its own copy of the agent's directions. `DRY.md`, `REPORT-FORMAT.md` and the skills are read from your clone at run time, so a `git pull` is enough for them.

If **Add abilities** says the agent's hooks "can't be kept exactly", the file was rewritten into kiro-cli's universal format (`kiro-cli agent upgrade`), which stores hooks as a list. Run the installer again with `--force`, and don't upgrade the file.
3. **Writes.** The agent's only file writes that run without asking are in the work folder.

What the guarantees do not cover:

- **The repository's own code.** Install, build and test commands run the repository's code on your machine, including any script that pushes or calls GitHub. Use the agent on repositories you trust, and read each command before you approve it.
- The guard reads the command text. A command it cannot parse, a script file the agent writes and then runs, or a tool other than `git` and the GitHub CLI that talks to GitHub is outside it.
- A guard that crashes or times out lets the command run in kiro-cli. The guard depends only on bash, `awk`, `grep`, `sed`, `tr` and `wc`, plus `jq` when it is installed.
- The guard blocks some harmless text: a title or message containing the words "git push", or "gh" followed by a gh command. The agent rewords it.
- Forks: the agent pushes to the repository itself, so it needs write access. Without it, the agent writes the report only.

Test the guard by piping a call to it. Each line prints the exit code:

- `echo '{"tool_name":"shell","tool_input":{"command":"gh pr ready 1"}}' | bash draft-pr-guard.sh; echo $?` prints the reason and `2`.
- `echo '{"tool_name":"shell","tool_input":{"command":"git push -u origin improve/x"}}' | bash draft-pr-guard.sh; echo $?` prints `0`.
