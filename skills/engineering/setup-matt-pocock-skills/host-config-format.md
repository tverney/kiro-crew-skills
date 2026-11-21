# Host config format

Host config format version: 1

The host config is the set of files a setup skill writes into a target repo's `docs/agents/` directory. It records how that repo does each host operation: tickets, change proposals, labels, builds and deployments. This document is the contract between the setup skill that writes those files and the skills that read them. A host config that follows it drives every skill in this repo, whichever setup skill wrote it.

## Rules for every file

- The file lives in `docs/agents/` at the target repo root.
- Line 1 is the file's `#` heading, as listed below. The first line of text after the heading is `Host config format: 1`.
- Skills do not check the version line. It tells setup skills and humans which version of this contract the file follows.
- The seed files in this folder carry no version line. The writer inserts it under the heading when it writes each file.
- Required fields come first. Extra sections, if any, follow them (see [Extra sections](#extra-sections)).
- Skills read only the files, fields and operations this document defines. They never depend on which setup skill wrote the file.

## Files

| File | Heading | Read by |
|---|---|---|
| `issue-tracker.md` | `# Issue tracker: <system name>` | to-spec, to-tickets, triage, wayfinder, implement, implement-spec, code-review, chief-of-staff |
| `code-review.md` | `# Code review: <system name>` | pr, code-review, implement-spec |
| `toolchain.md` | `# Toolchain` | implement, implement-spec, tdd, diagnosing-bugs |
| `triage-labels.md` | `# Triage Labels` | triage, to-spec, to-tickets |
| `domain.md` | `# Domain Docs` | domain-modeling, grill-with-docs, improve-codebase-architecture, and the other skills that read domain docs |

### `issue-tracker.md`

Required fields:

- The heading and the version line.
- A description of how to perform each operation below in the recorded system.
- The sections `## When a skill says "publish to the issue tracker"`, `## When a skill says "fetch the relevant ticket"` and `## Wayfinding operations`. The last one covers the map, a child ticket, blocking, the frontier query, claim and resolve.

Operations:

- Create a ticket.
- Read a ticket.
- List tickets, filtered by state and by label.
- Update a ticket: comment on it, apply and remove a label, assign it (claim), and close it with an explanation.
- Make a ticket a child of a parent.
- Record a blocker, and count a ticket's open blockers.

Optional field: the line `**PRs as a request surface: yes.**` or `**PRs as a request surface: no.**`. A GitLab file may write `MRs` in place of `PRs`. When the line is absent, `triage` treats it as `no`.

### `code-review.md`

Required fields: the heading, the version line, and a description of how to perform each operation below in the recorded system.

Operations:

- Create a change proposal, as a draft where the system supports drafts.
- Read a change proposal's description, diff and comments.
- Update its description.
- Publish a new revision.
- Comment on it.
- Mark it ready for review.

### `toolchain.md`

Required fields: the heading, the version line, and these four lines, each exactly once:

```markdown
Build command: <value or none>
Test command: <value or none>
Deployment status check: <value or none>
Deployment start: <value or none>
```

Operations: build the repo, run its tests, check deployment status, and start a deployment. No skill reads the two deployment lines yet; they are recorded for skills that later need them.

A value is one of:

- a command in backticks, such as `` `npm test` ``;
- a URL;
- a one-sentence written instruction.

`none` and a missing line mean different things:

- **`none`** is a recorded answer: the repo has no such operation. A skill says so and skips that step.
- **A missing line** (or a missing file) means the entry is not recorded. A skill tells the user which entry is missing and that a setup skill records it, then stops that step.
- `tdd` and `diagnosing-bugs` are the exception. For a missing file, a missing line or `none`, they use the build or test command the repo documents in its own files and continue.

### `triage-labels.md`

Required fields: the heading, the version line, and the role-to-label table with one row per canonical role: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`.

Operation: map a canonical role to the label string to apply.

The file exists only when the `triage` skill is available. For a skill that needs labels, a missing file means the labels are not recorded.

### `domain.md`

Required fields: the heading, the version line, and a `## File structure` section stating whether the repo is single-context or multi-context.

Operation: locate `GLOSSARY.md`, `GLOSSARY-MAP.md` and the ADRs.

## Agent skills pointer block

A writer also adds or updates the `## Agent skills` block in the target repo's `AGENTS.md`. The block holds one `###` sub-block per file written, each with a one-line summary. Update an existing block in place; never append a second one.

```markdown
## Agent skills

### Issue tracker

<one-line summary>. See `docs/agents/issue-tracker.md`.

### Code review

<one-line summary>. See `docs/agents/code-review.md`.

### Toolchain

<one-line summary>. See `docs/agents/toolchain.md`.

### Triage labels

<one-line summary>. See `docs/agents/triage-labels.md`.

### Domain docs

<single-context or multi-context>. See `docs/agents/domain.md`.
```

The block is not part of the host config. Skills read `docs/agents/` directly.

## Systems this setup skill offers

`$setup-matt-pocock-skills` offers:

- Code review: GitHub pull requests ([code-review-github.md](./code-review-github.md)) and GitLab merge requests ([code-review-gitlab.md](./code-review-gitlab.md)).
- Issue tracker: GitHub Issues ([issue-tracker-github.md](./issue-tracker-github.md)), GitLab Issues ([issue-tracker-gitlab.md](./issue-tracker-gitlab.md)) and local files ([issue-tracker-local.md](./issue-tracker-local.md)).

It seeds `toolchain.md`, `triage-labels.md` and `domain.md` from [toolchain.md](./toolchain.md), [triage-labels.md](./triage-labels.md) and [domain.md](./domain.md).

## Extension point

A setup skill outside this repo can record a code review system or issue tracker that this skill does not offer. It writes:

- the same file name, `code-review.md` or `issue-tracker.md`;
- the same heading shape, `# Code review: <name>` or `# Issue tracker: <name>`;
- the version line;
- a description of every operation this document lists for that file, in that system's own commands or tools.

Where the system cannot perform an operation, the file says so and names the fallback, for example a `Blocked by:` line in the ticket body.

When `$setup-matt-pocock-skills` re-runs over such a file, it shows the choice as recorded and leaves the file unchanged unless the user names it for change.

## Extra sections

Any file may carry sections after its required fields. The skills in this repo ignore every section they do not use. Writers keep the required fields above any extra section, so a reader never has to skip unfamiliar content to find them.
