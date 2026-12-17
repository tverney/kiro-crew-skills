---
name: implement
description: "User-invoked only: run this skill only when the user names it. Implement a piece of work based on a spec or set of tickets."
---

Implement the work described by the user in the spec or tickets.

Before any step that touches tickets, read `docs/agents/issue-tracker.md` at the repo root and follow it for every ticket operation. If the file is missing or does not describe the operation you need, tell the user which entry is missing and that running `$setup-matt-pocock-skills` (or whichever setup skill wrote `docs/agents/`) records it, then stop that step without creating or changing anything. Never fall back to another tracker. If a recorded command is not installed or fails, tell the user which operation failed and which recorded system it targeted, and stop that step.

Before any step that builds the repo or runs its tests, read `docs/agents/toolchain.md` at the repo root and use its `Build command:` and `Test command:` lines:

- **A recorded value**: run it for that step.
- **`none`**: the repo records no such command. Tell the user so once, and skip that step.
- **A missing file or line**: tell the user which entry is missing and that running `$setup-matt-pocock-skills` (or whichever setup skill wrote `docs/agents/`) records it, then stop that step. Never substitute a command the file does not record.
- **A recorded command that is not installed or cannot run**: tell the user which operation failed and which recorded command it targeted, and stop that step. Compile errors and failing tests from a command that ran are part of the work: fix them.

If the user passes a ticket reference, fetch it (and its spec, if any) from the issue tracker and state its title before starting. If the reference is ambiguous, ask.

Load the `tdd` skill with `skill_search(action='read', key='tdd')` and use it where possible, at pre-agreed seams.

Run the recorded build command regularly to catch type and compile errors, run single test files regularly, and run the recorded test command once at the end for the full suite.

Once done, commit your work to the current branch.

Then load the `code-review` skill with `skill_search(action='read', key='code-review')` and run it to review all commits made in this session. Commit any fixes on top.
