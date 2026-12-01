# Report format

## The report file

The report is `<work>/improve_<slug>_<YYYYMMDD_HHMMSS>.md`, one per run. Use the domain language of the repository's `GLOSSARY.md` for the domain and the `codebase-design` terms (module, interface, depth, seam, adapter, leverage, locality) for the architecture.

```markdown
# Improvement report: <owner>/<repo>

- Commit scanned: <sha> (origin/<default>)
- Scope: <the user's direction, or "hot spots: <paths>">
- Install command: <command or none> (from <file>)
- Build command: <command or none> (from <file>)
- Test command: <command or none> (from <file>)
- Baseline: build <pass or fail>, tests <pass or fail> (<counts the runner printed>)
- Open improve/ pull requests before this run: <number>
- Declined before: <titles and numbers, or none>
- Mode: <pull requests, or report only: the reason>

## Candidates

### 1. <title>

<candidate block>

## Top recommendation

<which candidate to tackle first, and why, in two or three sentences>

## Not proposed

- <what was checked>: <why it was dropped: coincidental similarity, wrong abstraction, published interface, declined in #<n>, conflicts with <ADR>>

## Stale comments

- `<path>:<line>`: <what the comment states that the code no longer says>
```

Stale comments never become a pull request on their own. A slice that already changes code in the same file fixes them.

## The candidate block

The scan worker returns each candidate in this block, and the report holds one per candidate:

```markdown
- **Kind:** Deepening | DRY | Deepening and DRY
- **Files:** `<path>` (lines <a>-<b>), ...
- **Problem:** <why the current shape causes friction>
- **Solution:** <what would change, in plain words>
- **Benefits:** <locality and leverage, and what the tests gain>
- **Impact:** <the change this makes cheaper, such as "add an AWS operation">: <n> files today, <m> after; it happened <k> times in the last 12 months (<short hashes>). Score: (<n> - <m>) times <k> = <score>.
- **Evidence:** <the deletion test result; for DRY, each copy as path:line, plus the drift, the co-change commits or the count>
- **Seams to test:** <the interface of the module created or deepened, and the callers' entry points>
- **Interface change:** none | inside the repository: <the callers the change updates> | published: <what>, which makes it report only
- **Size estimate:** ~<n> production lines, ~<n> test lines
- **Slices:** one | <k> slices, each standing on its own:
  1. <what it changes>, ~<n> production lines, ~<n> test lines
  2. ...
- **Behaviour change:** none | <what would change, which makes it report only>
- **Recommendation:** Strong | Worth exploring | Speculative
- **ADR:** none | conflicts with <ADR>: <why it is worth reopening>
- **Status:** proposed | PR <url> (draft, slice <i> of <k>) | skipped: <reason> | abandoned: <reason>, local branch improve/<name> kept
```

**Impact** counts files, not lines: the files a developer edits for that one change, tests included. When the history shows no such change, the score is 0; say instead what the tests gain. The score orders the report, and the rating decides what gets implemented.

**Slices** split a candidate over the size limit into steps that each build, pass the tests and leave the code better even if no later step lands. A typical split: introduce the deep module with its tests and move one caller, then move the remaining callers, then delete what the module replaced.

Add a small before and after Mermaid diagram under the block when the change is graph-shaped, such as a call graph or a dependency between modules.

## The pull request footer

Every pull request body uses the `pr` skill's template, then ends with this footer:

```markdown
---

Opened as a draft by the `github-improver` agent, from candidate #<n>, slice <i> of <k>, of an improvement report. Tests at these seams: <seams>. To decline it, close it with a comment saying why; the agent reads that comment and won't propose this change again.
```
