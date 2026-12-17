---
name: setup-matt-pocock-skills
description: "User-invoked only: run this skill only when the user names it. Configure this repo for the engineering skills: set up its issue tracker, triage label vocabulary, and domain doc layout. Run once before first use of the other engineering skills."
---

# Setup Matt Pocock's Skills

Scaffold the per-repo host config that the engineering skills read:

- **Code review**: where change proposals live (GitHub pull requests or GitLab merge requests)
- **Issue tracker**: where tickets live (GitHub Issues, GitLab Issues, or local markdown files)
- **Toolchain**: the build and test commands, and how to check and start a deployment
- **Triage labels**: the strings used for the five canonical triage roles
- **Domain docs**: where `GLOSSARY.md` and ADRs live, and the consumer rules for reading them

Every file lands in `docs/agents/` in the shape [host-config-format.md](./host-config-format.md) defines (host config format version 1). Read that document before you start: it lists each file's heading, required fields and operations, and the other skills read only what it defines.

This is a prompt-driven skill, not a deterministic script. Explore, present what you found, ask, show a draft, then write. Nothing in the repo changes until the user confirms the draft: no file under `docs/agents/`, no `AGENTS.md` edit, no `git init`, no remote, no `git mv`, no labels.

## Process

### 1. Explore

Look at the current repo to understand its starting state. Read whatever exists; don't assume:

- `git remote -v` and `.git/config`: is this a git repo, and which host does each remote point at? Note whether a host is `github.com`, is `gitlab.com` or contains `gitlab`, or is neither.
- `AGENTS.md` at the repo root: does it exist? Is there already an `## Agent skills` section in it?
- `GLOSSARY.md` and `GLOSSARY-MAP.md` at the repo root, and the legacy `CONTEXT.md` / `CONTEXT-MAP.md`. If a legacy file exists and is a glossary of domain terms (not, say, an agent instructions file), offer to `git mv` it to its `GLOSSARY` name and rewrite those names in `docs/agents/domain.md`. The move happens in the write step, with everything else.
- `docs/adr/` and any `src/*/docs/adr/` directories
- `docs/agents/`: does this skill's prior output already exist? If `docs/agents/` already has host config files, follow the [re-run path](#re-run-path) below in place of step 2.
- `.scratch/`: a sign that a local-markdown issue tracker convention is already in use
- Build files at the repo root: `package.json` and its `scripts`, `Makefile`, `Cargo.toml`, `go.mod`, `pyproject.toml`, Gradle (`build.gradle`, `build.gradle.kts`), Maven (`pom.xml`). Section A3 proposes commands from them.
- Is the `triage` skill installed? (a `triage` skill folder alongside this one, or `triage` in your available skills.) This decides whether Section B runs at all.
- [Bounded contexts](https://martinfowler.com/bliki/BoundedContext.html), in the DDD sense. Almost every repo has just one.

### 2. Present findings and ask

Summarise what's present and what's missing. Then take the sections in order: A1, A2, A3, A4, B, C. Ask the user each question directly. One section, one answer, then the next.

Lead each section with the recommended answer so the user can accept it in a word. Give a one-line explainer only when the choice genuinely branches; skip a section entirely when exploration already settled it (Section B when `triage` isn't installed, Section C when there's only one bounded context).

**Section A1: Code review system.**

> Explainer: The "code review system" is where change proposals for this repo are opened and reviewed. Skills like `pr`, `code-review` and `implement-spec` create, read and update them there, and nowhere else.

Offer exactly these two:

- **GitHub pull requests**: uses the `gh` CLI. Seed: [code-review-github.md](./code-review-github.md).
- **GitLab merge requests**: uses the [`glab`](https://gitlab.com/gitlab-org/cli) CLI. Seed: [code-review-gitlab.md](./code-review-gitlab.md).

Recommend from the remotes found in step 1:

- A remote whose host is `github.com`: list GitHub pull requests first, as the recommended answer.
- A remote whose host is `gitlab.com` or contains `gitlab`: list GitLab merge requests first, as the recommended answer.
- Remotes on both: recommend the host `origin` points at. If `origin` points at neither, list both with no recommendation.
- No match: list both with no recommendation.

This is the only place any of these skills picks a host from git remotes. Every other skill reads the recorded choice from `docs/agents/`.

**Section A2: Issue tracker.** Ask this as its own question, after A1 is answered.

> Explainer: The "issue tracker" is where tickets live for this repo. Skills like `to-tickets`, `triage`, and `to-spec` read from and write to it. They need to know whether to open a GitHub issue, open a GitLab issue, or write a markdown file under `.scratch/`. Pick the place you actually track work for this repo.

Offer exactly these three:

- **GitHub Issues**: issues live in the repo's GitHub Issues (uses the `gh` CLI). Seed: [issue-tracker-github.md](./issue-tracker-github.md).
- **GitLab Issues**: issues live in the repo's GitLab Issues (uses the `glab` CLI). Seed: [issue-tracker-gitlab.md](./issue-tracker-gitlab.md).
- **Local markdown**: issues live as files under `.scratch/<feature>/` in this repo (good for solo projects or repos without a remote). Seed: [issue-tracker-local.md](./issue-tracker-local.md).

When a remote matched a host in A1, recommend the issue tracker on the same host as the code review system the user chose. When no remote matched, recommend local markdown.

The GitHub and GitLab seeds carry a "PRs as a request surface" flag ("MRs" on GitLab), defaulted **off**. Leave it off: a user who wants external PRs in the triage queue can flip the flag in the file later.

A user who tracks work somewhere else picks local markdown and rewrites `docs/agents/issue-tracker.md` by hand afterwards, or uses a setup skill that offers their tracker. Either way the file follows the [extension point](./host-config-format.md#extension-point) in the format document.

**Reachability check (read only).** Run it after A2, once for each of GitHub and GitLab that A1 or A2 chose. It changes nothing in the repo.

- When a remote already points at that host, run `gh repo view` (GitHub) or `glab repo view` (GitLab) from inside this directory.
- When no remote points at that host, or this isn't a git repo yet, ask the user for the repo URL and run `gh repo view <url>` or `glab repo view <url>`. Keep the URL: the write step adds it as a remote, after the user confirms the draft.

Done when the command prints the project. If it can't (CLI not installed, not logged in, wrong URL, no access), tell the user what's missing and stop. Nothing has been written, so stopping here leaves the repo as it was.

**Section A3: Build and test commands.**

> Explainer: Skills like `implement` and `implement-spec` run these to build the repo and run its tests, and `tdd` and `diagnosing-bugs` use them when they're recorded. `none` records that the repo has no such command.

For each command, propose the entry from the first build file in this order that has one:

| Build file | Build command | Test command |
|---|---|---|
| `package.json` | `npm run build` (when `scripts.build` exists) | `npm test` (when `scripts.test` exists) |
| `Makefile` | `make` | `make test` |
| `Cargo.toml` | `cargo build` | `cargo test` |
| `go.mod` | `go build ./...` | `go test ./...` |
| `pyproject.toml` | (no entry) | `pytest` |
| Gradle | `./gradlew build` | `./gradlew test` |
| Maven | `mvn package` | `mvn test` |

When no build file has an entry, propose `none`. Show both proposals in one question and let the user confirm each, edit it, or answer `none`.

**Section A4: Deployment.** Ask in one question how to check this repo's deployment status and how to start a deployment.

> Explainer: No skill reads these yet; they're recorded for skills that later need them. Answer `none` if this repo doesn't deploy.

Each answer is a command (written in backticks), a URL, a one-sentence written instruction, or `none`. Propose `none` for both and nothing else.

**Section B: Triage label vocabulary.** Skip this section entirely if the `triage` skill isn't installed (exploration told you), since an uninstalled skill needs no labels.

If it is installed, ask exactly one question:

> Do you want to keep the default triage labels? (recommended: **yes**)

The defaults are the five canonical roles, each label string equal to its name: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. On **yes**, write them as-is. Only if the user says no, usually because their tracker already uses other names (e.g. `bug:triage` for `needs-triage`), collect the overrides so `triage` applies existing labels instead of creating duplicates.

**Section C: Domain docs.** Default to **single-context** (one `GLOSSARY.md` + `docs/adr/` at the repo root). This fits almost every repo; write it without asking.

Offer **multi-context** (a root `GLOSSARY-MAP.md` pointing to per-context `GLOSSARY.md` files) only when exploration found several bounded contexts. Then confirm which layout they want.

### 3. Show the draft and confirm

When the user has answered every question, show a draft of everything the write step will do:

- Every `docs/agents/` file in full, built as in the table below.
- The `## Agent skills` block for `AGENTS.md` (see step 4). If `AGENTS.md` doesn't exist, ask the user whether to create it. If they say no, leave the block out.
- Any repo wiring: `git init` when this isn't a git repo, and one `git remote add <name> <url>` per URL kept from the reachability check. Use `origin` as the name when the repo has no `origin` remote; otherwise ask the user for a name.
- Any `git mv` of a legacy `CONTEXT` file the user accepted in step 1.
- The triage labels the write step will create on GitHub or GitLab (see step 4).

Build each file from its seed in this skill folder. Copy the seed's `#` heading to line 1, then a blank line, then the line `Host config format: 1`, then the rest of the seed. The seeds carry no version line; you add it.

| File | Seed | What you fill in |
|---|---|---|
| `docs/agents/code-review.md` | The A1 seed: [code-review-github.md](./code-review-github.md) or [code-review-gitlab.md](./code-review-gitlab.md) | Nothing; keep the seed's content. |
| `docs/agents/issue-tracker.md` | The A2 seed: [issue-tracker-github.md](./issue-tracker-github.md), [issue-tracker-gitlab.md](./issue-tracker-gitlab.md) or [issue-tracker-local.md](./issue-tracker-local.md) | Nothing; keep the seed's content, with the request-surface flag left at `no`. |
| `docs/agents/toolchain.md` | [toolchain.md](./toolchain.md) | The four lines from A3 and A4: each answer as given, and every `none` written out. |
| `docs/agents/triage-labels.md` | [triage-labels.md](./triage-labels.md) | The "Label in our tracker" column from Section B. Only when Section B ran. |
| `docs/agents/domain.md` | [domain.md](./domain.md) | The line `This repo is single-context.` or `This repo is multi-context.` from Section C, as the first line of the `## File structure` section. |

Let the user edit any part of the draft. Write only after the user confirms it. If the user stops instead, write nothing and change nothing: no file in `docs/agents/`, no `AGENTS.md` edit, no `git init`, no remote, no `git mv`, no labels.

### 4. Write

Run these in order, only after the user has confirmed the draft.

1. **Wire the repo**, if the draft lists it: `git init` when this isn't a git repo, then each `git remote add <name> <url>`. Done when `gh repo view` / `glab repo view` prints the project from inside this directory. If it doesn't, tell the user what's missing and stop before writing any file; `git remote remove <name>` undoes the remote.
2. **Move legacy files**: run each `git mv` the draft lists.
3. **Write the `docs/agents/` files** exactly as confirmed, creating the directory if needed.
4. **Edit `AGENTS.md`**, the only agent-instructions file this skill touches. Create it only if the user agreed to in step 3. If an `## Agent skills` block already exists, update its contents in place rather than appending a duplicate. Don't overwrite user edits to the surrounding sections.
5. **Create labels**: when Section B ran and the issue tracker is GitHub or GitLab, create each configured label the tracker lacks (`gh label create` / `glab label create`).

The block, in the shape the format document's [pointer block](./host-config-format.md#agent-skills-pointer-block) defines:

```markdown
## Agent skills

### Issue tracker

[one-line summary of where issues are tracked]. See `docs/agents/issue-tracker.md`.

### Code review

[one-line summary of where change proposals are reviewed]. See `docs/agents/code-review.md`.

### Toolchain

[one-line summary of the build and test commands]. See `docs/agents/toolchain.md`.

### Triage labels

[one-line summary of the label vocabulary]. See `docs/agents/triage-labels.md`.

### Domain docs

[one-line summary of layout: "single-context" or "multi-context"]. See `docs/agents/domain.md`.
```

On GitLab, end the `### Issue tracker` summary with: "Write merge request (MR) descriptions with the `pr` skill."

Include the `### Triage labels` sub-block, and write `docs/agents/triage-labels.md`, only when `triage` is installed and Section B ran. When it isn't, both are omitted.

### 5. Done

Tell the user the setup is complete and which engineering skills now read each file (the table in [host-config-format.md](./host-config-format.md#files)). Mention they can edit `docs/agents/*.md` directly later; re-running `$setup-matt-pocock-skills` is only necessary if they want to switch code review system or issue tracker, change the recorded commands, or restart from scratch.

## Re-run path

Used when step 1 finds a host config: at least one of `docs/agents/issue-tracker.md`, `code-review.md`, `toolchain.md`, `triage-labels.md` or `domain.md` exists. It replaces step 2. Steps 3 to 5 then run as described at the end of this section, limited to the choices the user names.

### Read what is recorded

Read each of the five files that exists, and note what it records for each choice:

| Choice | File | What to show | Question |
|---|---|---|---|
| Code review system | `code-review.md` | The system name in the heading `# Code review: <name>` | Section A1 |
| Issue tracker | `issue-tracker.md` | The system name in the heading `# Issue tracker: <name>`, and the request-surface flag when the file has one | Section A2 |
| Build and test commands | `toolchain.md` | The `Build command:` and `Test command:` values | Section A3 |
| Deployment | `toolchain.md` | The `Deployment status check:` and `Deployment start:` values | Section A4 |
| Triage labels | `triage-labels.md` | The role-to-label table | Section B |
| Domain docs | `domain.md` | Single-context or multi-context, as its `## File structure` section states (or that it doesn't say) | Section C |

Give each choice one status:

- **Recorded**: the file exists and holds the choice's fields. Show the values exactly as written.
- **Recorded, not offered here**: a `code-review.md` or `issue-tracker.md` whose heading names a system this skill doesn't offer, or doesn't follow the heading shape at all. This skill offers `GitHub` and `GitLab` for code review, and `GitHub`, `GitLab` and `Local Markdown` for the issue tracker. Show the heading as written. Another setup skill may have written the file through the [extension point](./host-config-format.md#extension-point).
- **Not recorded**: the file is missing. For build and test commands or deployment, also when `toolchain.md` exists but lacks that choice's lines.

Triage labels follow Section B's condition. When the `triage` skill isn't installed, a missing `triage-labels.md` is not a choice at all, and an existing one is shown as recorded and not offered for change.

A file with no `Host config format: 1` line was written before format version 1. Show its choices like any other; the missing version line alone doesn't make a choice not recorded.

### Ask which choices to change

Show every choice with its status, in the table's order. Then ask one question: which choices do you want to change?

- Recommend every choice marked **not recorded**. When none is, recommend changing nothing.
- The user may name any choice in the list, recorded or not, offered here or not, or none.

If the user names none, tell them the host config stays as it is and finish. Write nothing.

### Ask only the named questions

Ask the question for each named choice as step 2 describes it, in the order A1, A2, A3, A4, B, C. Skip every question the user didn't name. Differences from the first run:

- A named choice that isn't offered here is answered from this skill's options only: A1's two code review systems or A2's three issue trackers. If the user decides to keep the recorded system after all, drop the choice; its file stays as it is.
- When A1 isn't asked, A2 recommends the issue tracker on the same host as the recorded code review system when that is GitHub or GitLab, and local markdown otherwise.
- Run the reachability check only for a GitHub or GitLab choice made on this run.
- In A3 and A4, show the recorded value beside each proposal, so the user can keep it.
- When the user names domain docs, ask Section C's question even when exploration found one bounded context. Recommend single-context unless it found several.
- When `toolchain.md` is missing, naming either A3 or A4 asks both, because a new `toolchain.md` needs all four lines.

### Draft, confirm and write

Run [step 3](#3-show-the-draft-and-confirm), [step 4](#4-write) and [step 5](#5-done) with these limits:

- **Only changed files.** The draft shows in full only the files that change, one for each named choice, and lists every other file by name as unchanged.
- **Rebuilt files.** A changed `code-review.md`, `issue-tracker.md`, `triage-labels.md` or `domain.md` is built from its seed as in step 3's table, with the version line under the heading. It replaces the whole file, so the draft says what the old file had that the new one drops, such as a request-surface flag set to `yes` or extra sections.
- **Edited `toolchain.md`.** When `toolchain.md` exists, replace only the named choice's lines (or add them where they're missing). Keep every other line and any extra section as written, and add the version line under the heading if the file lacks it. A missing `toolchain.md` is built from its seed as in step 3.
- **Unchanged files.** Leave every file the user didn't name byte for byte as it is: no version line added, no reformatting, no fields filled in. This covers a file for a system this skill doesn't offer and a file written before format version 1. The one exception is a legacy `CONTEXT` move the user accepted in step 1: the draft shows its name rewrite in `domain.md`.
- **`AGENTS.md`.** Update the existing `## Agent skills` block in place: rewrite the sub-blocks for changed files, add sub-blocks for files written for the first time, and keep every other sub-block's text. When there's no block, the draft adds one with a sub-block for every file `docs/agents/` will hold after the write. Ask before creating `AGENTS.md`, as in step 3.
- **Labels.** Step 4's label creation runs when Section B ran, or when the issue tracker changed to GitHub or GitLab and `triage-labels.md` records labels.

If the user stops before confirming the draft, write nothing: every existing file in `docs/agents/` stays as it was, and none of step 3's other changes happen.
