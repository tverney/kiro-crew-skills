# The canonical install block

One install story, one wording. Wherever `README.md`, `.changeset/*` or a page under `docs/` tells a reader how to load these skills, it copies the block below verbatim and says nothing else. Change it here first, then propagate.

<canonical-block name="kiro-crew">

Add the two promoted bucket folders of your clone to `skills.extra_paths` in `~/.kiro/crew/config.json`. Merge this snippet with the keys already in that file instead of replacing them:

```json
{
  "skills": {
    "extra_paths": [
      "<repo>/skills/engineering",
      "<repo>/skills/productivity"
    ]
  }
}
```

`<repo>` is a placeholder for the absolute path to your local clone of this repository. `scripts/print-extra-paths.sh` prints both absolute paths for the clone it runs from.

List the two bucket folders, not the repo root. A repo root entry loads every skill, including the ones in `misc/`, `in-progress/` and `deprecated/`, under path-prefixed names such as `skills/misc/<folder name>`.

Kiro Crew checks `~/.kiro/crew/skills` before any extra path. A skill there with the same name as one of these skills takes precedence, and this repo's skill does not load.

To update, run `git pull` in your clone. Kiro Crew picks up added, changed, renamed and removed skills on its next scan, with no other command.

</canonical-block>
