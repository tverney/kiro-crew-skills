---
"mattpocock-skills": minor
---
Add the `github-improver` agent for kiro-cli and Kiro Crew. It scans a GitHub repository for deepening opportunities with the `improve-codebase-architecture` and `codebase-design` skills and for DRY opportunities with its own DRY brief, writes every candidate to a report ordered by how much work it saves, and opens the strongest as draft pull requests from `improve/` branches, one slice of code change each (never comment-only), built test-first with `tdd` and self-reviewed with `code-review`. A guard hook limits its GitHub writes to pushing those branches and opening draft pull requests. Install it with `node agents/github-improver/install.mjs`; `agents/github-improver/README.md` has the details.
