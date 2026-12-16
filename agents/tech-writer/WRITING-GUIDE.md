# Writing guide

How `tech-writer` turns a learning case into a post. The author's own voice and rules are in the work folder (`<voice>` and `<author>`) and win over the defaults here.

## 1. What makes a learnings post worth reading

A reader comes for one of three things: a problem they have, a tool they could use, or a decision they face. A good post gives them:

- **A real problem**, stated in the reader's terms, with a concrete moment ("close the terminal, open it tomorrow, and the context is gone").
- **What was tried and why it failed**, so the reader skips the dead ends.
- **What worked, with the mechanism**: why it works, not only that it does.
- **Evidence**: numbers you measured, logs, a bill, a benchmark, a diagram of the real architecture.
- **The gotchas**, in the order they hit, each with symptom, cause and fix.
- **Honest limits** and a fair word on alternatives.
- **Something to do next**: a command to run, a repo to clone, a question to answer.

## 2. Post types

Pick the type that fits the learning case, then use its outline. Headings are plain and say what is inside.

| Type | Use when | Outline |
|---|---|---|
| **Learnings log** | You built or ran something and hit several problems | Why I tried it; Architecture; The first problem: X; The second problem: Y; ...; Real numbers; What I'd do differently; Try it yourself |
| **Tool launch** | You released a tool | The problem; The solution (one command); What you get; Options; Quick start; What's next; Links |
| **Pattern or guide** | You found a way to combine services or tools | Why this pattern; Architecture; Step by step (commands, config, permissions); Observability; Costs; Alternatives; Summary and next steps |
| **Deep dive** | The interesting part is how something works inside | Overview; Architecture; Each mechanism with code; Guardrails and failure modes; Testing; Getting started |
| **Argument** | You want to change how readers think about a problem | The claim; The evidence; Why the usual fixes fall short; A different approach; Results; Counterpoints; The question to ask |

A learnings post that is also a tool launch leads with the learnings: readers share stories, not feature lists.

## 3. The brief (learning case)

Write `brief.md` before any draft. Every field holds facts with a source, or `[ASK: <question>]`.

```markdown
# Brief: <working title>

- Type: <from section 2>
- Reader: <who, what they already know, what they want>
- One-sentence point: <what the reader should take away>
- The problem: <in the reader's terms, with one concrete moment>
- What was tried and failed: <each attempt and why>
- What worked and why: <the mechanism>
- Gotchas, in order: <symptom, cause, fix for each>
- Numbers: <each with its source: bill, log, benchmark, commit>
- What I'd do differently: <...>
- Call to action: <command, repo, question>
- Sources: <repo at commit, files, URLs, notes, "stated by the author on <date>">
- Out of bounds: <anything the author rules exclude for this topic>
```

## 4. Evidence rules

- **Claims.** Every factual claim traces to a source in the brief. A claim with no source is cut or marked `[SOURCE NEEDED: <what>]`.
- **Numbers.** Copy them exactly as the source states them. Use `~` only when the source is approximate. Never round up, combine or extrapolate. A projection says it is one.
- **Code and commands.** Copy from the repository at a named commit, or from its README. A snippet you wrote for the post is marked as untested in `checks.md` until the author confirms it runs. Use placeholder account ids (`123456789012`), example names and `you` in paths.
- **Links.** Each link points to the page that supports the sentence. Check each one opens.
- **Other people's work.** Name it, link it, and describe it fairly. Quote at most a sentence or two, with attribution.
- **Comparisons.** Say what the alternative is good at before saying why you chose differently. Check its facts against its own docs.

## 5. Platforms

The home platform holds the original; every other copy points to it with a canonical URL, so search engines credit one page.

| Platform | How the agent delivers | Format notes |
|---|---|---|
| **AWS Builder Center** (builder.aws.com) | `home.md` to paste into the editor | Title, a one-sentence description, tags, then the body. Headings, code blocks and tables are used in published posts. |
| **dev.to** | A private draft through `devto.mjs`, or `devto.md` to paste | Front matter: title, description, up to 4 tags (lowercase letters and digits), `canonical_url`, optional series and cover image. Liquid embeds such as `{% github owner/repo %}` and `{% embed <url> %}`. No Mermaid: use an image or an ASCII diagram. |
| **Medium** | `medium.md`, or use Medium's "Import a story" with the published URL, which sets the canonical link | No tables: turn each table into a short list or an image. Code blocks work. |
| **Hashnode** | `hashnode.md` to paste | Markdown with tags; set the original URL in the republishing setting. |
| **LinkedIn** | `linkedin.txt`: a short post with the link | Plain text, no Markdown. See `<voice>` for the author's LinkedIn rules. |

Cross-post only after the home copy is live, so the canonical URL exists. Publish the cross-posts a few days later, and adapt the first paragraph to each audience.

## 6. Checks before a draft is ready

Write the results to `checks.md`:

1. **Claim audit.** A table of each factual claim, its source, and whether the source supports it as written.
2. **Numbers.** Each number matches its source exactly.
3. **Code.** Each snippet's source (file and commit) or "untested".
4. **Links.** Each link and whether it opens.
5. **Author rules.** Every rule in `<author>` checked, including the disclaimer and the confidentiality list. A post that breaks one is not ready.
6. **Secrets and identifiers.** No keys, tokens, account ids, ARNs, hostnames, emails or IP addresses except placeholders.
7. **Repeats.** The post does not repeat one in `<published>`; it links to related earlier posts instead.
8. **Language.** Grammar and spelling fixed; each fix listed. Filler and hype words from `<voice>` removed. Title 50 to 70 characters, description one sentence.
9. **Editor review.** The findings of the editor worker (`PROMPT.md`), and what was changed for each.

## 7. Reviewing a draft the author wrote

When the author sends their own text: return a short list of grammar and clarity fixes, flag each claim you cannot verify from a source, then give the full corrected text. Keep their wording wherever it is correct.
