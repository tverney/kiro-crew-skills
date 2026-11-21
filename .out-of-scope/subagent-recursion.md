# Guards against dispatched workers recursing into skills

Skills do not add guards against dispatched workers recursively invoking skills or dispatching nested workers (a `code-review` worker loading `code-review` again, a `research` worker dispatching another worker). Requests to add leaf-worker instructions, depth limits or "do not invoke this skill" lines are out of scope.

## Why this is out of scope

Kiro Crew, as the harness, should be responsible for stopping infinite worker loops, not skills. It decides which tools and skills a dispatched worker can reach and how deep nesting can go, so a limit set there holds for every skill at once. A guard written into one skill's prose covers only that skill, costs tokens on every run, and still depends on the model choosing to obey it.

If a worker recurses or fans out without bound, report it to Kiro Crew.

## Prior requests

- #530: "research skill: spawned background agent can recursively re-spawn another agent (uncontrolled nesting)"
- #573: "code-review sub-agents recursively invoke /code-review and fan out" (PR #1186, "code-review: make the Standards and Spec sub-agents leaf reviewers", closed)
