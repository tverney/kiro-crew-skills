Skills are organized into bucket folders under `skills/`:

- `engineering/`: daily code work
- `productivity/`: daily non-code workflow tools
- `misc/`: kept around but rarely used, not promoted
- `in-progress/`: beta: public on purpose, feedback wanted, not loaded by Kiro Crew
- `deprecated/`: no longer used

Kiro Crew loads this repo through exactly two `skills.extra_paths` entries in `~/.kiro/crew/config.json`: `<repo>/skills/engineering` and `<repo>/skills/productivity`. Those two **promoted** buckets are the whole loaded set, and no manifest lists skills one by one: moving a skill into or out of a promoted bucket ships or withdraws it. Kiro Crew names each skill by its folder path below the listed root, so every promoted skill sits directly inside its bucket, its folder name is unique across both buckets, and its `name` frontmatter equals its folder name. [ADR 0003](./.agents/adr/0003-load-through-kiro-crew-extra-paths.md) records why.

Every skill in `engineering/` or `productivity/` must have an entry in the top-level `README.md` and a docs page (see below). Skills in `misc/`, `in-progress/`, and `deprecated/` must have neither.

Load instructions are copied verbatim from [.agents/install-block.md](./.agents/install-block.md). To print the two extra path entries for a clone, run `scripts/print-extra-paths.sh`: it prints the absolute paths of that clone's `skills/engineering` and `skills/productivity` and writes nothing. A `git pull` is the whole update: Kiro Crew picks up added, changed, renamed and removed skills on its next scan, so nothing needs re-running after adding, removing, or renaming a skill.

Custom agents live in `agents/<name>/`, outside the skill buckets, so Kiro Crew never loads them as skills. Each one has a `README.md`, a `<name>.template.json` with path placeholders, and an `install.mjs` that writes `~/.kiro/agents/<name>.json` for the clone it runs from. Unlike a skill, an agent may target one code host. Each agent has an entry under **Agents** in the top-level `README.md`.

Frontmatter uses only the keys Kiro Crew reads: `name`, `description`, `triggers`, `inject_on_trigger`, `always`, `inclusion`, `repo_scope`, `kind` and `version` (`ALLOWED_KEYS` in `scripts/lib/skill-rules.mjs`). The skills here use `name`, `description` and `triggers`. Run `npm run check-frontmatter` after touching any `SKILL.md`; pass a directory (`npm run check-frontmatter -- <dir>`) to check the skills under it as one bucket. Run `npm test` after touching `scripts/`. CI runs both.

Each skill entry in the top-level `README.md` must link the skill name to its `SKILL.md`.

Each bucket folder has a `README.md` that lists every skill in the bucket with a one-line description, with the skill name linked to its `SKILL.md`. The promoted buckets' `README.md`s and the top-level `README.md` group entries into **User-invoked** and **Model-invoked**; non-promoted bucket `README.md`s (`misc/`, `in-progress/`) use a flat list.

Skills in `engineering/` and `productivity/` also have a human-facing docs page at `docs/<bucket>/<skill-name>.md` (the docs tree mirrors those two bucket folders under `skills/`). The published URL is `https://aihero.dev/skills-<skill-name>` regardless of bucket: the docs path is repo organisation only. When you add, rename, or change the behaviour of a skill in `engineering/` or `productivity/`, create or re-sync its docs page following [.agents/writing-docs.md](./.agents/writing-docs.md). A finished page carries four sections: **What it does**, **When to reach for it**, **Common questions**, and **It's working if**. `writing-docs.md` holds the template, the section order, and where to hunt for the questions. Skills in the non-promoted buckets (`misc/`, `in-progress/`, `deprecated/`) get **no** docs page. The one exception is a promoted skill removed outright: its page stays, marked archived (see `writing-docs.md`).

Every `SKILL.md` is either user-invoked or model-invoked, and the marker decides which. A user-invoked skill's `description` begins with the literal `User-invoked only: run this skill only when the user names it.` (`USER_INVOKED_MARKER` in `scripts/lib/skill-rules.mjs`), and its frontmatter has no `triggers` key and does not set `always: true`; only the human reaches it, by typing `$<name>`. A model-invoked skill's `description` does not begin with the marker, and a "Use when" clause in it is mirrored by a `triggers` value; the model or the user can reach it. See [.agents/invocation.md](./.agents/invocation.md).

[`ask-matt`](./skills/engineering/ask-matt/SKILL.md) is the router that maps every user-reachable skill and how they relate. The same trigger that re-syncs a docs page applies to it: whenever you add, rename, remove, or change how a user-reachable skill fits the flows, re-read `ask-matt`'s `SKILL.md` and update it so the map stays accurate: a new skill it never mentions, or a stale one it still routes to, is a router that lies.

No em-dashes anywhere in this repo's prose (`SKILL.md` files, docs, `README.md`, `CHANGELOG.md`, ADRs, changesets, code comments). Where a sentence reaches for one, rewrite it instead with a comma, colon, period, parentheses, or a conjunction, whichever the sentence actually wants; never do a blind character substitution.

Every skill that hands work to another session does it as a worker dispatch with Kiro Crew's `spawn_run` tool, and says, in the same file, that the worker starts with a fresh context window and does not inherit the current conversation. A worker receives only its task text, so the task must carry everything the worker needs, absolute paths included. Never word a dispatch as a fork of the current conversation.

## Agent skills

### Triage labels

Canonical names, unchanged. See `docs/agents/triage-labels.md`. Issues are judged against [`SCOPE.md`](./SCOPE.md).
