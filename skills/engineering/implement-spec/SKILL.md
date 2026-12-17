---
name: implement-spec
description: "User-invoked only: run this skill only when the user names it. Implement the result of $to-spec and $to-tickets in code."
---

You have been provided a spec. This spec should have tickets associated with it, describing how to implement the spec.

Before any step that touches tickets, read `docs/agents/issue-tracker.md` at the repo root and follow it for every ticket operation. Before any step that touches a change proposal, read `docs/agents/code-review.md` at the repo root and follow it for every change proposal operation. If a file is missing or does not describe the operation you need, tell the user which entry is missing and that running `$setup-matt-pocock-skills` (or whichever setup skill wrote `docs/agents/`) records it, then stop that step without creating or changing anything. Never fall back to another tracker or review system. If a recorded command is not installed or fails, tell the user which operation failed and which recorded system it targeted, and stop that step.

Before any step of this skill that builds the repo or runs its tests, read `docs/agents/toolchain.md` at the repo root and use its `Build command:` and `Test command:` lines:

- **A recorded value**: run it for that step.
- **`none`**: the repo records no such command. Tell the user so once, and skip that step.
- **A missing file or line**: tell the user which entry is missing and that running `$setup-matt-pocock-skills` (or whichever setup skill wrote `docs/agents/`) records it, then stop that step. Never substitute a command the file does not record.
- **A recorded command that is not installed or cannot run**: tell the user which operation failed and which recorded command it targeted, and stop that step. Compile errors and failing tests from a command that ran are part of the work: fix them.

The goal is the entire spec implemented on a single **integration branch**, with every ticket closed the way `docs/agents/issue-tracker.md` closes work.

The tickets are not a list of steps. They are a **task graph** with blocking relationships between them. This means there is always a **frontier** of tickets which are ready to be grabbed.

Delegate all hands-on work, including debugging, to workers, so your own context lasts the whole spec. Hand each piece of work below to a worker with Kiro Crew's `spawn_run` tool: `task` for one worker, or a `tasks` array to start a parallel wave. Each worker starts with a fresh context window and does not inherit this conversation, so its task text must name everything it needs, including the absolute path it works in. `spawn_run` returns immediately, and each worker's report arrives later as a completion event in this conversation.

Communication to and from workers should be sparse. Communicate primarily through **context pointers**: to the spec, tickets, research notes, and previous commits. Don't duplicate information already available via pointers. Set `include_memory: false` when the task text and its pointers fully specify the work.

Dispatch **implementer workers** for every ticket on the frontier at once, in one `tasks` wave, for maximum concurrency.

## Steps

1. Read the spec and tickets to understand the task graph.

2. (optional) Dispatch an **exploration worker** to conduct any exploration required by the tickets - relevant codebase files or external documentation. Ensure the exploration worker can save files - its task names a directory outside the repo where it saves its markdown notes, accessible by all later workers. This lets **implementer workers** focus on implementation rather than exploration.

3. Create the integration branch. If the close operation in `docs/agents/issue-tracker.md` goes through a change proposal, or the user asks for one, open a draft change proposal with the create operation in `docs/agents/code-review.md` after the first merge in step 5 (a branch with no commits ahead of main can't open one), with a description that names the spec and tickets it closes.

4. Dispatch a fresh **implementer worker** for each ticket, each in its own worktree on its own branch. Create each worktree and its branch from the integration branch before dispatch, and name the worktree's absolute path in the task. Also pass that path as `cwd` when it sits under one of the roots Kiro Crew allows as a worker directory; Kiro Crew refuses a `cwd` outside those roots, so leave it out in that case. Each implementer worker:
   - confirms its worktree is based on the integration branch before starting, and resets onto it if not;
   - loads the `tdd` skill with `skill_search(action='read', key='tdd')` and uses it to build the ticket;
   - merges the integration branch tip into its own branch before reporting done

5. When an **implementer worker**'s completion event arrives, dispatch a **merger worker** to merge its work to the integration branch.

6. If this changes the **frontier** of available tickets, kick off more **implementer workers** to work on the new tickets, in one `tasks` wave when there are several. This allows for maximum concurrency.

7. Once all tickets are complete, load the `code-review` skill with `skill_search(action='read', key='code-review')` and run it on the integration branch. Fix all issues raised by the code review in a single fresh **implementer worker**.

8. Build the integration branch with the recorded build command and run the full suite with the recorded test command. Then, if a draft change proposal exists, rewrite its description with the update operation in `docs/agents/code-review.md` (keeping the closing references), comment the code review's reports on it with the comment operation, and mark it ready for review with the mark-ready operation. Otherwise, close each ticket with the close operation in `docs/agents/issue-tracker.md`, and report the integration branch.

9. Clean up all **implementer worker** worktrees.
