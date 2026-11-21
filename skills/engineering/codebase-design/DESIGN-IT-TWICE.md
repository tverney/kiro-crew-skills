# Design It Twice

When the user wants to explore alternative interfaces for a chosen deepening candidate, use this pattern of parallel workers. Based on "Design It Twice" (Ousterhout): your first idea is unlikely to be the best.

Uses the vocabulary in [SKILL.md](SKILL.md): **module**, **interface**, **seam**, **adapter**, **leverage**.

## Process

### 1. Frame the problem space

Before dispatching the workers, write a user-facing explanation of the problem space for the chosen candidate:

- The constraints any new interface would need to satisfy
- The dependencies it would rely on, and which category they fall into (see [DEEPENING.md](DEEPENING.md))
- A rough illustrative code sketch to ground the constraints, not a proposal, just a way to make the constraints concrete

Show this to the user, then immediately proceed to Step 2. The user reads and thinks while the workers run in parallel.

### 2. Dispatch the workers

Dispatch 3+ workers in one wave: a single call to Kiro Crew's `spawn_run` tool with a `tasks` array, one entry per worker. Each worker starts with a fresh context window and does not inherit this conversation, so its task text must carry everything it needs. Set `include_memory: false`, because each brief fully specifies the work. Each must produce a **radically different** interface for the deepened module.

Give each worker a separate technical brief as its task text (the repo's absolute path, file paths, coupling details, dependency category from [DEEPENING.md](DEEPENING.md), what sits behind the seam). The brief is independent of the user-facing problem-space explanation in Step 1. Give each worker a different design constraint:

- Worker 1: "Minimize the interface: aim for 1–3 entry points max. Maximise leverage per entry point."
- Worker 2: "Maximise flexibility: support many use cases and extension."
- Worker 3: "Optimise for the most common caller: make the default case trivial."
- Worker 4 (if applicable): "Design around ports & adapters for cross-seam dependencies."

Include both [SKILL.md](SKILL.md) vocabulary and GLOSSARY.md vocabulary in the brief so each worker names things consistently with the architecture language and the project's domain language.

Each worker reports:

1. Interface (types, methods, params, plus invariants, ordering, error modes)
2. Usage example showing how callers use it
3. What the implementation hides behind the seam
4. Dependency strategy and adapters (see [DEEPENING.md](DEEPENING.md))
5. Trade-offs: where leverage is high, where it's thin

`spawn_run` returns immediately, and each worker's report arrives later as a completion event in this conversation. Wait for every completion event before Step 3.

### 3. Present and compare

Present designs sequentially so the user can absorb each one, then compare them in prose. Contrast by **depth** (leverage at the interface), **locality** (where change concentrates), and **seam placement**.

After comparing, give your own recommendation: which design you think is strongest and why. If elements from different designs would combine well, propose a hybrid. Be opinionated: the user wants a strong read, not a menu.
