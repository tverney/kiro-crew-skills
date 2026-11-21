# Verify/Check Mode for `setup-matt-pocock-skills`

This project will not add a dedicated verify/check mode (or a separate verify skill) for `setup-matt-pocock-skills`.

## Why this is out of scope

A second skill (or a `--verify` flag) for checking whether `docs/agents/*.md` files still match the seed templates and the host config format would duplicate work the existing setup skill already handles in conversation.

The intended workflow is: **run `$setup-matt-pocock-skills` again in the configured repo.** When `docs/agents/` already holds a host config, the skill reads each file, shows what it records and marks each choice as recorded, recorded but not offered here, or not recorded. Name no choice to change and it writes nothing. The skill is prompt-driven, so the maintainer can scope it to a stricter verification pass ("don't rewrite anything, just check my existing files against the current seed templates and report drift") without needing a separate code path. Adding a flag or a sibling skill would split the surface area of a feature that's already expressible through the natural-language entry point.

Keeping configuration management to a single skill also avoids the maintenance cost of two skills drifting from each other when seed templates evolve.

## Prior requests

- #106: Feature request: verify/check mode for setup-matt-pocock-skills
