# Matt Pocock Skills

A collection of agent skills loaded by Kiro Crew. Skills are organized into buckets; Kiro Crew loads the two **Promoted buckets** through **Extra path entries**, and the skills read the per-repo **Host config** that `$setup-matt-pocock-skills` writes.

## Language

**Promoted bucket**:
`skills/engineering/` or `skills/productivity/`. Kiro Crew loads only the skills directly inside these two folders, each under its folder name. `misc/`, `in-progress/` and `deprecated/` are not promoted.

**Extra path entry**:
One string in the `skills.extra_paths` array of `~/.kiro/crew/config.json`, naming a folder Kiro Crew scans for skills. This repo is loaded through exactly two: `<repo>/skills/engineering` and `<repo>/skills/productivity`.
_Avoid_: install, link

**User-invoked skill**:
A skill only the human runs, by typing `$<name>` in a message. Its `description` begins with the **Invocation marker**, and its frontmatter has no `triggers` key and does not set `always: true`.

**Model-invoked skill**:
A skill the agent may reach for on its own when a task fits, or the human may run with `$<name>`. Its `description` does not begin with the **Invocation marker**; a "Use when" clause in it is mirrored by a `triggers` value.

**Invocation marker**:
The literal `User-invoked only: run this skill only when the user names it.` at the start of a **User-invoked skill**'s `description` (`USER_INVOKED_MARKER` in `scripts/lib/skill-rules.mjs`). A prose guard: Kiro Crew has no frontmatter key that blocks automatic selection while keeping `$<name>` working.

**Worker dispatch**:
Handing work to a separate Kiro Crew worker session with the `spawn_run` tool. The worker starts with a fresh context window and receives only its task text.
_Avoid_: subagent, fork

**Host config**:
The files a setup skill writes into a repo's `docs/agents/` directory, following the [host config format](./skills/engineering/setup-matt-pocock-skills/host-config-format.md): the **Issue tracker**, the **Code review system**, the build and test commands, the triage labels and the domain doc layout. Skills perform host operations the way it records them.

**Code review system**:
The system a repo uses to propose and review changes, recorded in `docs/agents/code-review.md`: GitHub pull requests, GitLab merge requests, or another system a setup skill records in the same format. Skills like `pr`, `code-review` and `implement-spec` work with its **Change proposals**.

**Change proposal**:
A single proposed change under review in the **Code review system**: a pull request, a merge request, or the equivalent.

**Issue tracker**:
The tool that hosts a repo's issues, recorded in `docs/agents/issue-tracker.md`: GitHub Issues, GitLab Issues, local markdown files under `.scratch/`, or another tracker a setup skill records in the same format. Skills like `to-tickets`, `to-spec`, and `triage` read from and write to it.
_Avoid_: backlog manager, backlog backend, issue host

**Issue**:
A single tracked unit of work inside an **Issue tracker**: a bug, task, spec, or slice produced by `to-tickets`.
_Avoid_: ticket (use only when quoting external systems that call them tickets, or for a **Decision ticket**, see below)

**Decision ticket**:
A `wayfinder` unit: a child **Issue** of a `wayfinder:map` holding a *question* whose resolution is a decision, not a slice of a build to execute. The **decision** qualifier is what keeps it distinct from an implementation ticket; `wayfinder` introduces the term, then uses "ticket".

**Triage role**:
A canonical state-machine label applied to an **Issue** during triage (e.g. `needs-triage`, `ready-for-afk`). Each role maps to a real label string in the **Issue tracker** via `docs/agents/triage-labels.md`.

## Relationships

- Each **Promoted bucket** is listed as one **Extra path entry**
- Every skill is either a **User-invoked skill** or a **Model-invoked skill**, and the **Invocation marker** decides which
- The **Host config** records one **Issue tracker** and one **Code review system**
- An **Issue tracker** holds many **Issues**
- An **Issue** carries one **Triage role** at a time
- A **Decision ticket** is an **Issue** (a child of a `wayfinder:map`)
- A **Code review system** holds many **Change proposals**

## Flagged ambiguities

- "backlog" was previously used to mean both the *tool* hosting issues and the *body of work* inside it. Resolved: the tool is the **Issue tracker**; "backlog" is no longer used as a domain term.
- "backlog backend" / "backlog manager". Resolved: collapsed into **Issue tracker**.
- "subagent" / "forking a side task". Resolved: work handed to another session is a **Worker dispatch**, and the worker never inherits the current conversation.
