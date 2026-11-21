---
name: background-handoff
description: "User-invoked only: run this skill only when the user names it. Hand the current conversation off to a fresh background agent that picks up the work immediately."
---

Arguments: What will the next session be used for? Pass them after $background-handoff in the same message.

Write a handoff summary of the current conversation so a fresh agent can continue the work, then hand the summary to a background worker with Kiro Crew's `spawn_run` tool.

## Write the summary

Save the summary to the temporary directory of the user's OS (`$TMPDIR`, else `/tmp`; `%TEMP%` on Windows), not the current workspace. The file is the user's copy; the same text becomes the worker's task.

Name the absolute path of the working directory in the summary, since the worker may not start there.

Include a "suggested skills" section in the summary, naming each skill the worker should load with `skill_search(action='read', key='<skill-name>')`.

Do not duplicate content already captured in other artifacts (specs, plans, ADRs, issues, commits, diffs). Reference them by path or URL instead.

Redact any sensitive information, such as API keys, passwords, or personally identifiable information, since the summary becomes the worker's task.

If the user passed arguments, treat them as a description of what the next session will focus on and tailor the summary accordingly.

## Dispatch the worker

The worker starts with a fresh context window: it does not see this conversation, and the summary is the only account of the work it gets. Write the summary so the worker can act on it alone.

Call `spawn_run` once with:

- `task`: the full text of the summary.
- `label`: a descriptive name for the work, one line of at most 80 characters (for example `Fix login bug`). The dashboard's task box and the tool result show it in place of the task text.
- `keep`: `true`, so the run stays resumable for several hours.
- `include_memory`: `false`, because the summary fully specifies the work. If the worker needs a fact from memory, put that fact in the summary.
- `cwd`: the current working directory, only when it sits under one of the roots Kiro Crew allows as a worker directory (by default `~/workspace`, `~/workspaces`, `~/workplace` and `~/workplaces`, set in the `agent` section of the Kiro Crew config). Kiro Crew refuses a `cwd` outside those roots, so leave it out in that case. The worker then starts in its default sandbox and works from the path the summary names.

`spawn_run` returns immediately, and the result arrives later as a completion event in this conversation. If it reports `awaiting_approval`, the run has launched and is waiting for the user's approval; tell the user so.

## After dispatch

Do not continue the handed-off work in this conversation. Tell the user the run id and label, and that they can ask you, in this conversation, to use that run id with:

- `spawn_status` to see the run's live status and transcript, or `spawn_list` to list every run.
- `spawn_steer` to send a correction into the run while it is working.
- `spawn_continue` to give it a follow-up task after it finishes, with its context intact.
- `spawn_release` to end the kept conversation once the work is done.

Then end your turn.
