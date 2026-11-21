---
name: to-spec
description: "User-invoked only: run this skill only when the user names it. Turn the current conversation into a spec and publish it to the project issue tracker: no interview, just synthesis of what you've already discussed."
---

This skill takes the current conversation context and codebase understanding and produces a spec. Do NOT interview the user; just synthesize what you already know.

Before any step that touches tickets, read `docs/agents/issue-tracker.md` at the repo root and follow it for every ticket operation. If the file is missing or does not describe the operation you need, tell the user which entry is missing and that running `$setup-matt-pocock-skills` (or whichever setup skill wrote `docs/agents/`) records it, then stop that step without creating or changing anything. Never fall back to another tracker. If a recorded command is not installed or fails, tell the user which operation failed and which recorded system it targeted, and stop that step.

Before applying a triage label, read `docs/agents/triage-labels.md` at the repo root and apply only the label string it maps to the canonical role you need. If the file is missing or has no row for that role, tell the user which entry is missing and that running `$setup-matt-pocock-skills` (or whichever setup skill wrote `docs/agents/`) records it, then stop that step without creating or changing anything. Never use a label the file does not record.

Read both files before you publish, so a missing entry stops the step before any ticket exists.

## Process

1. Explore the repo to understand the current state of the codebase, if you haven't already. Use the project's domain glossary vocabulary throughout the spec, and respect any ADRs in the area you're touching.

2. Sketch out the seams at which you're going to test the feature. Existing seams should be preferred to new ones. Use the highest seam possible. If new seams are needed, propose them at the highest point you can. The fewer seams across the codebase, the better - the ideal number is one.

Check with the user that these seams match their expectations.

3. Write the spec using the template below, then publish it as the "publish to the issue tracker" section of `docs/agents/issue-tracker.md` describes. Apply the label `docs/agents/triage-labels.md` maps to the `ready-for-agent` role - no need for additional triage.

<spec-template>

## Problem Statement

The problem that the user is facing, from the user's perspective.

## Solution

The solution to the problem, from the user's perspective.

## User Stories

A LONG, numbered list of user stories. Each user story should be in the format of:

1. As an <actor>, I want a <feature>, so that <benefit>

<user-story-example>
1. As a mobile bank customer, I want to see balance on my accounts, so that I can make better informed decisions about my spending
</user-story-example>

This list of user stories should be extremely extensive and cover all aspects of the feature.

## Implementation Decisions

A list of implementation decisions that were made. This can include:

- The modules that will be built/modified
- The interfaces of those modules that will be modified
- Technical clarifications from the developer
- Architectural decisions
- Schema changes
- API contracts
- Specific interactions

Do NOT include specific file paths or code snippets. They may end up being outdated very quickly.

Exception: if a prototype produced a snippet that encodes a decision more precisely than prose can (state machine, reducer, schema, type shape), inline it within the relevant decision and note briefly that it came from a prototype. Trim to the decision-rich parts, not a working demo, just the important bits.

## Testing Decisions

A list of testing decisions that were made. Include:

- A description of what makes a good test (only test external behavior, not implementation details)
- Which modules will be tested
- Prior art for the tests (i.e. similar types of tests in the codebase)

## Out of Scope

A description of the things that are out of scope for this spec.

## Further Notes

Any further notes about the feature.

</spec-template>
