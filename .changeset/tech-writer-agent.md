---
"mattpocock-skills": minor
---
Add the `tech-writer` agent for Kiro Crew and kiro-cli. It turns a learning case into a technical post in the author's voice for AWS Builder Center, dev.to and other platforms: it gathers sources, interviews the author with the `grilling` skill, drafts by post type, checks every claim against its source, has an editor worker review the draft, and prepares each platform's copy with a canonical URL. It never publishes; `devto.mjs` creates private dev.to drafts only. The author's voice, rules and drafts live in a work folder outside the repo. Install it with `node agents/tech-writer/install.mjs`; `agents/tech-writer/README.md` has the details.
