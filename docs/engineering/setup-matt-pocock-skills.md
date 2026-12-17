## What it does

`setup-matt-pocock-skills` answers a short set of questions about one repo: where change proposals are reviewed, where tickets live, which commands build and test it, how it deploys, what the triage labels are called, and where the domain docs sit. It records the answers as the repo's **host config**: markdown files under `docs/agents/`, in the shape [host-config-format.md](../../skills/engineering/setup-matt-pocock-skills/host-config-format.md) defines (format version 1).

Those files are the only thing that varies between repos. The skills themselves are identical everywhere. They read `docs/agents/` at run time and do what it says, so you never edit a skill file to point it at another host. When an entry a skill needs is missing, the skill names the entry and stops that step instead of guessing.

It is a prompt-driven skill, not a deterministic script. It reads your `git remote`, `AGENTS.md`, `GLOSSARY.md` and build files, asks its questions, then shows you a draft of everything it will write. Nothing in the repo changes until you confirm that draft.

## When to reach for it

You invoke this by typing `$setup-matt-pocock-skills` in your message, and the [agent](https://www.aihero.dev/ai-coding-dictionary/agent) won't reach for it on its own. Its `description` opens with the user-invoked marker, so no other skill loads it for you.

Reach for it once per repo, after the skills are loaded ([Load into Kiro Crew](../../README.md#load-into-kiro-crew)) and before the first use of any other engineering skill. Run it again to switch code review system or issue tracker, or to change the recorded commands. If [triage](https://aihero.dev/skills-triage), [to-spec](https://aihero.dev/skills-to-spec), [to-tickets](https://aihero.dev/skills-to-tickets) or [wayfinder](https://aihero.dev/skills-wayfinder) tell you a `docs/agents/` entry is missing, this repo has not been set up yet. You can run it in a repo halfway through a project. The skill reads what is already there, so no earlier work is lost.

## Prerequisites

It writes into the repo you run it in:

| It writes | Where |
| --- | --- |
| `code-review.md` | `docs/agents/` |
| `issue-tracker.md` | `docs/agents/` |
| `toolchain.md` | `docs/agents/` |
| `triage-labels.md` | `docs/agents/`, only when the `triage` skill is loaded |
| `domain.md` | `docs/agents/` |
| An `## Agent skills` block | `AGENTS.md` at the repo root, the only instruction file it edits; it asks before creating one |

When the draft lists them, it also runs `git init`, adds a remote, moves a legacy `CONTEXT.md` to `GLOSSARY.md`, and creates missing triage labels on GitHub or GitLab. For a GitHub or GitLab choice it runs a read-only reachability check first, so the `gh` or `glab` command-line tool has to be installed and logged in.

You commit the files as markdown. There is no user-level or global mode. The config lives in the repo, so every repo gets its own copy.

## The questions

It asks one section at a time, leads each with the recommended answer, and skips any question its exploration already answered.

| Section | Question | What it proposes | When it asks |
| --- | --- | --- | --- |
| **A1** | Code review system | GitHub pull requests or GitLab merge requests, matching your `git remote` | always |
| **A2** | Issue tracker | GitHub Issues, GitLab Issues or local markdown, on the same host as A1 | always, as its own question |
| **A3** | Build and test commands | the commands from the first build file it finds (`package.json`, `Makefile`, `Cargo.toml` and so on), or `none` | always |
| **A4** | Deployment | how to check deployment status and how to start one; it proposes `none`, and no skill reads these yet | always |
| **B** | Triage labels | keep the five canonical names (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`) | only if the `triage` skill is loaded |
| **C** | Domain docs | single-context: one `GLOSSARY.md` plus `docs/adr/` at the root | only if it finds several bounded contexts, and then it offers a multi-context `GLOSSARY-MAP.md` |

The tracker options:

| Option | Where issues live | Needs |
| --- | --- | --- |
| **GitHub Issues** | the repo's GitHub Issues | the `gh` command-line tool |
| **GitLab Issues** | the repo's GitLab Issues | the `glab` command-line tool |
| **Local markdown** | files under `.scratch/<feature>/` in this repo | nothing, not even a remote |

All three ship as seed files in the skill and work out of the box. Local markdown is a full option, not a fallback. The skill supports a solo project with no remote. One caveat: don't use local markdown if you use GitHub. They are alternatives, so pick one.

## Draft, then write

Once every question is answered, the skill shows a draft: each `docs/agents/` file in full, the `## Agent skills` block for `AGENTS.md`, and any `git init`, remote, `git mv` or label it will create. You can edit any part of it. It writes only after you confirm, and if you stop instead, nothing in the repo changes.

On a **re-run**, it reads what `docs/agents/` already records and shows each choice as recorded, recorded by another setup skill, or not recorded. It then asks which choices you want to change, recommends the ones not recorded, and asks only those questions. Files you did not name stay byte for byte as they were.

## The format document

[host-config-format.md](../../skills/engineering/setup-matt-pocock-skills/host-config-format.md) is the contract between this skill and every skill that reads its output. For each file it lists the heading, the `Host config format: 1` version line, the required fields and the operations a reader may ask for. Skills read only what it defines, never which setup skill wrote the file.

Its **extension point** is how a code review system or issue tracker that this skill does not offer gets recorded. Another setup skill, or you by hand, writes the same file name and heading shape, the version line, and a description of every listed operation in that system's own commands or tools. Where the system cannot perform an operation, the file says so and names the fallback. The downstream skills then follow that file like any other, and a re-run of this skill leaves it alone unless you name it for change.

## Common questions

**Do I have to use GitHub?**

No. GitHub, GitLab and local markdown under `.scratch/` all ship as ready-made seeds, and anything else goes through the format document's extension point. This is the most-repeated question, in roughly these words: *"hard locked to github"*, *"can I use GitLab / Jira"*, *"what about Azure DevOps"*. The answer is always the same: the host config chooses the tracker, not the skill.

**Do I need to re-run it after updating the skills?**

Only when something changed. The skill's own closing message tells you to re-run to switch code review system or issue tracker, change the recorded commands, or start over. The seeds do change between versions, so a `docs/agents/` file from an older release can go out of date against the skills that now read it; a file with no `Host config format: 1` line predates format version 1. If a downstream skill reports a missing entry or does something different from what the docs describe, re-run setup and name that choice. It is cheap, and it leaves every other file as it was.

**Which instruction file does it edit?**

Only `AGENTS.md` at the repo root. If an `## Agent skills` block is already there, it updates the block in place rather than adding a second one. If `AGENTS.md` does not exist, it asks whether to create it, and leaves the block out if you say no. The block is a set of pointers, not part of the host config: the skills read `docs/agents/` directly.

**Does it create my triage labels?**

On GitHub and GitLab, yes: when the triage section ran, the write step creates each configured label the tracker lacks, after you confirm the draft. `docs/agents/triage-labels.md` itself is a *mapping*: it tells `$triage` which strings in your tracker correspond to the five canonical roles. Two consequences:

- If your tracker already uses the canonical names, the mapping is an identity table and there is nothing to configure. That is the intended common case, not a missing step.
- This skill does not create [wayfinder](https://aihero.dev/skills-wayfinder)'s `wayfinder:map` and `wayfinder:<type>` labels, and creating an issue with a missing label fails on GitHub instead of creating the label. Create them by hand before the first wayfinder run on a GitHub repo.

**Can I configure the other skills' behaviour here ([grilling](https://www.aihero.dev/ai-coding-dictionary/grilling) cadence, question format, tone)?**

No. It records host settings only: code review system, tracker, commands, deployment, labels, doc layout. Users have asked to make it the place for per-user preferences. The answer is that skills stay opinionated and take no per-user config. Preferences belong in your `AGENTS.md` as plain instructions, which every skill already reads.

**Can I keep the config in my home directory instead of committing it to every repo?**

Not today. A user who runs the skills across many repos has an open request for this, but no user-level mode exists. Every repo carries its own `docs/agents/`.

**Isn't it strange to have a skill that configures the other skills?**

One long-standing complaint says yes, in these words: *"having a skill to set up the other skill does not feel right to me: that means the LLM is configuring its own skills."* The trade-off is real. Without a setup step, every skill that touches tickets or change proposals would need its own copy of the host instructions. The output is markdown you can read and edit, and that limits the risk. You can read every file it wrote and change it by hand. Make day-to-day changes that way, not with another run.

## It's working if

- `docs/agents/` holds `code-review.md`, `issue-tracker.md`, `toolchain.md` and `domain.md`, plus `triage-labels.md` if `triage` is loaded, each with `Host config format: 1` under its heading.
- An `## Agent skills` section appears in `AGENTS.md`, with a one-line summary pointing at each of those files.
- Nothing in the repo changed until you confirmed the draft.
- The code review system and tracker it proposed match the remote you use, and the label strings match labels that exist in your tracker.
- Afterwards, `$to-tickets` publishes without asking you where issues live, and `$triage` applies labels rather than inventing them.
- Nothing in the skill files themselves changed. If setup edited a `SKILL.md`, something went wrong.

## Where it fits

`setup-matt-pocock-skills` is the **run-once setup** for the engineering flow, the precondition everything else assumes rather than a step in the chain. Its neighbours are its readers: [triage](https://aihero.dev/skills-triage), which applies the label vocabulary written here; [pr](https://aihero.dev/skills-pr) and [code-review](https://aihero.dev/skills-code-review), which use the code review system named here; [implement](https://aihero.dev/skills-implement) and [implement-spec](https://aihero.dev/skills-implement-spec), which also run the recorded build and test commands; [to-spec](https://aihero.dev/skills-to-spec) and [to-tickets](https://aihero.dev/skills-to-tickets), which publish into the tracker named here; and [wayfinder](https://aihero.dev/skills-wayfinder), which reads the "Wayfinding operations" section of the same tracker file to learn how to store maps and child [tickets](https://www.aihero.dev/ai-coding-dictionary/ticket). [domain-modeling](https://aihero.dev/skills-domain-modeling) later fills in the domain-doc layout that setup records. It creates `GLOSSARY.md` and ADRs only when you resolve a term or decision, so a repo with no domain docs after setup is normal. For which skill to reach for next, [ask-matt](https://aihero.dev/skills-ask-matt) routes the whole set.
