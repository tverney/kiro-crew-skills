# Skill mechanics

The skill-specific branch of [`writing-for-agents`](SKILL.md): what changes when the document is a skill (frontmatter, the invocation choice, and router skills). Everything else about writing it is the universal reference in `SKILL.md`.

## Invocation

Two choices, trading the two loads:

- A **model-invoked** skill keeps a `description`, so the agent can fire it autonomously, and other skills can reach it. You can still type its name: model-invocation always _includes_ user reach; a description only ever adds agent discovery, never removes the human's. The description is the skill's top-level context pointer, forced to stay loaded at all times: permanent context load in exchange for discoverability. A model-invoked skill whose content is all reference is also one home for shared reference: another skill can invoke it, so reference needed by several skills lives in one place. Mechanics: write a model-facing description whose "Use when" clause carries the trigger branches (the pointer-writing rules in `SKILL.md` apply in full), and set `triggers` to 1 to 10 comma-separated phrases copied from that clause.
- A **user-invoked** skill stays out of the agent's automatic reach: only the human typing its name can invoke it, and no other skill may load it. Almost no context load, but it spends cognitive load: you are the index that must remember it exists. Mechanics: start the `description` with the marker `User-invoked only: run this skill only when the user names it.`, follow it with a human-facing one-line summary (trigger lists stripped), and set no `triggers` and no `always: true`. Wrap the whole description in double quotes, because the marker contains `: `. Kiro Crew still lists the skill and the start of its description in its skill directory, so the marker is a prose guard: it tells the agent not to run the skill on its own.

Pick model-invocation only when the agent must reach the skill on its own, or another skill must. If it only ever fires by hand, make it user-invoked and pay no context load.

Shared reference that two user-invoked skills both need can live in neither: the marker forbids either one from loading the other. Push it to a plain file outside the skill system: external reference any skill can point at.

## Splitting by invocation

The invocation cut of splitting (the sequence cut lives in `SKILL.md`): split off a model-invoked skill when you have a distinct leading word that should trigger it on its own (a trigger word you actually use in your prompts), or another skill must reach it. You pay context load for the new always-loaded description, so that independent reach has to be worth it.

## Router skills

When user-invoked skills multiply past what you can remember, that piled-up cognitive load is cured by a **router skill**: one user-invoked skill that names the others and when to reach for each, so the human has one skill to remember instead of many. It can only hint, never fire them: user-invoked skills carry the marker, so nothing but the human may run them.
