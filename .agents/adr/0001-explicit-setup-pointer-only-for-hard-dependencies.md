# Explicit `$setup-matt-pocock-skills` pointer only for hard dependencies

Engineering skills depend on per-repo config (issue tracker, code review system, build and test commands, triage label vocabulary, domain doc layout): the host config that `$setup-matt-pocock-skills` writes into `docs/agents/`. Some skills cannot meaningfully function without that config: they have to publish to a specific issue tracker, open a change proposal in a specific review system, or apply a specific label string. Others only use it to sharpen output (vocabulary, ADR awareness, a recorded test command) and degrade gracefully without it.

We split these into **hard-dependency** and **soft-dependency** skills:

- **Hard dependency** (`to-tickets`, `to-spec`, `triage`, and the other skills that create or change tickets or change proposals): read the `docs/agents/` file the step needs before running it. If the file or entry is missing, tell the user which entry is missing and that running `$setup-matt-pocock-skills` records it, then stop that step. Without the mapping, output is wrong, not just fuzzy.
- **Soft dependency** (`diagnosing-bugs`, `tdd`, `improve-codebase-architecture`): reference "the project's domain glossary" and "ADRs in the area you're touching" in vague prose only. If the docs aren't there, the skill still works; output is just less sharp. Where `tdd` or `diagnosing-bugs` finds no recorded build or test command, it uses the one the repo documents in its own files and continues.

The split keeps soft-dependency skills token-light and avoids cargo-culting the setup pointer into places where it isn't load-bearing.
