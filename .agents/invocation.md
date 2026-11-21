# Model-invoked vs user-invoked

Every `SKILL.md` in this repo is a skill. The one axis that splits them is **invocation**, who can reach it:

- **User-invoked**: reachable **only by the human typing its name**, as a `$<name>` token in a message. The `description` begins with the **marker**, this exact literal followed by one space:

  ```text
  User-invoked only: run this skill only when the user names it.
  ```

  The literal is `USER_INVOKED_MARKER` in `scripts/lib/skill-rules.mjs`. The frontmatter has no `triggers` key and does not set `always` to `true`, which keeps the skill out of every path Kiro Crew uses to load a skill on its own (always-on injection, the trigger matcher and the skill selector). After the marker, the `description` is **human-facing**: a one-line summary read by a person browsing the skill list. Strip trigger lists ("Use when the user says…"). Because the marker contains `: `, write the whole `description` as a double-quoted YAML string, with single quotes for any quotation inside it.
- **Model-invoked**: reachable by **model or user**. The default: no marker. The `description` is **model-facing** and keeps rich trigger phrasing in a "Use when" clause ("Use when the user wants…, mentions…, asks for…") so the agent picks the skill when a task fits. A description with a "Use when" clause also carries `triggers`: 1 to 10 comma-separated entries taken from that clause, each copied word for word, 1 to 60 characters long, unique ignoring case, and not starting with `!` or `=` (Kiro Crew gives both a special meaning). The test for whether a skill should stay model-invoked: _could the model usefully reach for this autonomously?_ (Reuse is the reason to extract a skill, not the test.)

The marker is a prose guard, not a mechanical block. Kiro Crew has no frontmatter key that stops automatic selection and still lets the human type `$<name>`: the one key that hides a skill from the agent, `repo_scope`, hides it from `$<name>` too. So a user-invoked skill still appears in the list of available skills Kiro Crew shows the agent, with the first 300 characters of its description, and the agent could read it from there. The marker sits at the very start of the description so it always falls inside those 300 characters and is the first thing the agent reads. The risk that an agent ignores it is accepted, because every mechanical alternative would also lock the human out.

Nothing but the human fires a user-invoked skill: no other skill loads it. A user-invoked skill may load model-invoked skills, but it never loads another user-invoked skill.

`npm run check-frontmatter` enforces both shapes. A description that begins with the marker fails if the file has a `triggers` key or sets `always` to `true`. A description without the marker that has a "Use when" clause fails if `triggers` is missing or breaks the rules above.

Bucket `README.md`s and the top-level `README.md` group entries into **User-invoked** (descriptions that begin with the marker) and **Model-invoked** (every other description).

## Dependencies between them

Dependencies are expressed as an explicit instruction to **load the named skill with Kiro Crew's `skill_search` tool** (`` Load the `grilling` skill with `skill_search(action='read', key='grilling')` ``), not deep `../other-skill/FILE.md` cross-references, and not a bare `$skill`-style mention left for the model to interpret. Naming the tool call is what gets the skill loaded: spelling out the call gets a higher hit rate than dropping a `$name` into prose and hoping it's read as a command. Shared reference docs live inside the skill that owns them; other skills reach that material by loading that skill, not by linking across folders.

This is about **operative** instructions: a skill's own steps telling the agent to go run another skill right now. Router prose that just names skills for a human to pick from (`ask-matt`, bucket `README.md`s) isn't invoking anything, so it keeps `$skill`-style names as plain labels.

`skill_search` reads one skill per call. A step that needs two skills is two calls, not one call with two names: say so (`` Load two skills: `grilling` with `skill_search(action='read', key='grilling')` and `domain-modeling` with `skill_search(action='read', key='domain-modeling')` ``), not "load X and Y," which reads as a single call taking both.

This whole convention only holds when the named skill is **model-invoked**. A user-invoked skill can never be reached this way, full stop: per the invariant above, no other skill loads it, including through `skill_search`. When a step's precondition is a user-invoked skill (e.g. `setup-matt-pocock-skills`), phrase it as an instruction for the human to act on: "tell the user to run `$setup-matt-pocock-skills`", never as a `skill_search` call.

## Passive vs active domain work

Merely _reading_ `GLOSSARY.md` for vocabulary is a one-line prose pointer, not the `domain-modeling` skill. Only the active build/sharpen discipline (challenge terms, edge-case scenarios, write ADRs, update `GLOSSARY.md` inline) is `domain-modeling`.
