# Renaming skills to dodge harness built-in commands

Skill names are not changed because Kiro Crew, or another skill source, ships a built-in command or skill with the same name (`prototype`, `research`, `code-review`, and so on). Requests to rename a skill, or add an alias, to avoid a collision are out of scope.

## Why this is out of scope

Built-ins are added all the time, and each source picks its own names. Renaming every time one of them lands on a name we already use would mean chasing a moving target, and breaking every user's muscle memory and every cross-reference between skills each time.

How Kiro Crew resolves two skills with the same name is Kiro Crew's behaviour, not the skill's. The skill text is correct either way.

In Kiro Crew, a `$name` token in your message loads a skill, so slash commands such as `/new` and `/compact` never collide with one. Two skills with the same name do collide. Kiro Crew checks `~/.kiro/crew/skills` before any extra path, and a skill there with the same name takes precedence over ours.

Kiro Crew loads these skills under their bare folder names, so the way through is a rename on your side. Copy our skill's folder into `~/.kiro/crew/skills` under a new folder name and set its `name:` field to match. The copy is yours to edit, and `git pull` no longer updates it.

If Kiro Crew gives you no way to reach a renamed skill at all, report that to Kiro Crew.

## Prior requests

- #423: `/code-review` shadows another harness's own review skill
- #483: `/code-review` name clash with another harness's built-in
- #857: Rename the research skill to avoid conflict with another harness's built-in `/research` command
- #1019: Shorthand `/prototype` conflicts with another harness's hidden new built-in skill `/prototype`
- #1037: "Skill name overlap with devin cli inbuilt commands"
