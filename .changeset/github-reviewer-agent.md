---
"mattpocock-skills": minor
---

Add the `github-reviewer` agent for kiro-cli and Kiro Crew. It reviews a GitHub pull request with the `code-review` skill and leaves its numbered comments in a pending review, GitHub's draft, which you submit yourself. A guard hook blocks every GitHub write except that pending review. Install it with `node agents/github-reviewer/install.mjs`; `agents/github-reviewer/README.md` has the details.
