# Load the skills through Kiro Crew `skills.extra_paths`, one entry per promoted bucket

Kiro Crew finds skills through the `skills.extra_paths` array in `~/.kiro/crew/config.json`. It walks each listed root recursively, and every folder that holds a `SKILL.md` becomes a skill named by its path relative to that root, with `/` between segments. Skills in this repo live in bucket folders under `skills/`: `engineering/` and `productivity/` are **promoted**; `misc/`, `in-progress/` and `deprecated/` are **not**. Only the promoted set should load.

## Decision

Users list exactly two `skills.extra_paths` entries, `<repo>/skills/engineering` and `<repo>/skills/productivity`, where `<repo>` is the absolute path of their local clone. No other path from this repo goes in `skills.extra_paths`. The install wording lives in [.agents/install-block.md](../install-block.md).

## Why the buckets and not the repo root

A single repo root entry would be shorter, but the walk has no notion of which buckets are promoted. Listing `<repo>` loads every skill under a path-prefixed name: the non-promoted ones arrive as `skills/misc/<name>`, `skills/in-progress/<name>` and `skills/deprecated/<name>`, and even the promoted ones arrive as `skills/engineering/<name>` instead of `<name>`. Listing `<repo>/skills` has the same problem with a shorter prefix.

Listing the two promoted buckets gives each skill a flat name equal to its folder name, and keeps retired, draft and rarely used skills out of Kiro Crew entirely.

## Invariants this creates

- Every promoted skill folder sits directly inside its bucket. The walk also descends into skill folders, so a `SKILL.md` nested one level deeper would load as `parent/child`.
- Promoted skill folder names are unique across both buckets, and each skill's `name` frontmatter equals its folder name.
- Shipping or withdrawing a skill means moving it into or out of a promoted bucket. No manifest lists skills one by one.
- A skill in `~/.kiro/crew/skills` wins a name collision. Kiro Crew reads that folder before any extra path, so a local skill with the same name as a promoted skill hides it.
- Updates need only `git pull`. The next scan picks up added, changed, renamed and removed skills, and Kiro Crew watches `skills.extra_paths`, so editing the config reloads the roots without a restart.

## Replaces ADR 0002

ADR 0002, "Ship the skill set as a native Claude Code plugin; defer a native Codex plugin", decided to distribute the promoted set as a native plugin whose manifest listed each promoted skill. This ADR replaces that decision. The plugin manifests and ADR 0002 are deleted, and the bucket folders themselves now decide what loads. The invariants ADR 0002 created (a manifest entry for every promoted skill, and a manifest version kept equal to the `package.json` version) no longer apply.
