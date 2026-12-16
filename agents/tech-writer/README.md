# Tech writer agent

`tech-writer` is a custom agent for Kiro Crew and kiro-cli. Give it a learning case (something you built, ran, broke, measured or decided) and it writes a technical post in your voice for AWS Builder Center, dev.to and other platforms:

1. Gathers the sources: the repository (README, history, the commits behind each gotcha), your notes, and third-party docs for every fact about a service or tool.
2. Writes a brief and interviews you, with the [`grilling`](../../skills/productivity/grilling/SKILL.md) skill, for what only you know: why you tried it, what it cost, what surprised you.
3. Outlines the post by type (learnings log, tool launch, pattern guide, deep dive, argument), then drafts it in your voice.
4. Checks every claim, number, snippet and link against its source, applies your rules, and has a separate editor worker read the draft cold as a skeptical reader.
5. Prepares a copy for each platform, with the canonical URL pointing at the home post.

You publish everything yourself. The one thing it can write outside its folder is a **private dev.to draft**, and only when you ask or turn it on.

It also scans your repositories for post ideas, reviews drafts you wrote yourself, learns from the edits you make before publishing, and reports dev.to stats.

## Your voice and rules stay out of git

The agent folder holds only generic instructions. Everything about you lives in the work folder, which the installer refuses to put inside this repo:

| File | What it is |
|---|---|
| `VOICE.md` | How you write: openings, structure, sentence rhythm, evidence, titles, editing rules, and **Learned from edits**, which grows each time you publish a post it drafted. |
| `AUTHOR.md` | Rules every post follows: who you are, the disclaimer, what is confidential, which sources the agent may and may not read, and your platforms. The agent never edits it. |
| `published.md` | Your published posts, so it links related ones and never repeats a topic. |
| `IDEAS.md` | Learning cases waiting to become posts, scored. |
| `posts/<date>-<slug>/` | One folder per post: `brief.md`, `outline.md`, `home.md`, platform copies, `checks.md`, `sources/`. |

The installer seeds the first four from [`templates/`](templates) if they are missing. Fill in `VOICE.md` and `AUTHOR.md`, or ask the agent to build `VOICE.md` from your posts with "Voice".

## Files

| File | What it is |
|---|---|
| `tech-writer.template.json` | The agent definition, with placeholders for this machine's paths. |
| `install.mjs` | Writes `~/.kiro/agents/tech-writer.json` and seeds the work folder. |
| `PROMPT.md` | The procedure. The installer puts it in the agent's prompt. |
| `WRITING-GUIDE.md` | Post types and outlines, the brief template, evidence rules, platform formats and the checks. |
| `devto.mjs` | Creates and updates dev.to articles as private drafts only, and lists your articles with views. |
| `read-only-guard.sh` | The preToolUse guard: shell is read-only, apart from `devto.mjs`. |
| `templates/` | The work folder's starting files. |

## Install

You need Node.js 20 or newer. For repository history, the [GitHub CLI](https://cli.github.com/) logged in with `gh auth login`. From your clone of this repo:

```bash
node agents/tech-writer/install.mjs --work ~/tech-writing
```

The default work folder is `~/tech-writing`. `--force` replaces an existing install; run it again after a `git pull` that changes `PROMPT.md`. Don't run `kiro-cli agent upgrade` on the agent file: it rewrites the hooks into a list, and **Add abilities** then refuses the agent.

### dev.to drafts (optional)

Create a key at dev.to under **Settings**, **Extensions**, **DEV Community API Keys**. On macOS, store it in the Keychain, which prompts for the key so it never lands in your shell history:

```bash
security add-generic-password -a "$USER" -s tech-writer-devto -w
```

`devto.mjs` reads it from there, or from `DEVTO_API_KEY` on other systems, and never prints it. The guard blocks any shell command that names a key or token, so the agent cannot read it either. If the agent cannot reach the key, paste `devto.md` into dev.to's editor instead.

## Set it up in Kiro Crew

1. Install the agent (see **Install**) on the machine that runs Kiro Crew.
2. Create a Bot with a name other than `tech-writer`, such as "Writer". A Bot and an agent that share a name clash in the Bot editor.
3. In the Bot's editor, choose **Add abilities** and pick `tech-writer`. Run the Bot on the Kiro Agent (KAS) harness: Kiro Crew applies an added agent's hooks only to a Bot on KAS, and only in its worker sessions.
4. The Bot's own chat does not get the agent's instructions or paths. Send it this once, with your work folder:

   ```
   Save to your notes: you hand all writing work to a worker. The work folder is ~/tech-writing: VOICE.md, AUTHOR.md, published.md, IDEAS.md and posts/. Never publish anything.
   ```

5. Optional: a weekly ideas scan, replacing `<bot>` with its id from `kirocrew agent list`:

   ```bash
   kirocrew cron add --cron "0 9 * * MON" --timezone America/Chicago --agent <bot> "Post ideas" "Ideas"
   ```

After you change `PROMPT.md`, rerun the installer with `--force` and choose **Add abilities** again: a Bot keeps its own copy of the directions. `WRITING-GUIDE.md`, `VOICE.md` and `AUTHOR.md` are read from disk at run time.

## Use it

| Request | What it does |
|---|---|
| `Write about how I cut my hosting bill, from octo-org/widgets` | Gather, brief, interview, outline, draft, check, editor review, platform copies. |
| `Write about <topic>, brief only` | Stop after the brief and its questions. |
| `Continue 2026-12-05-hosting-costs` | The next unfinished step of that post. |
| `Ideas from octo-org/widgets` | Score learning cases into `IDEAS.md`. |
| `Review ~/drafts/post.md` | Grammar and clarity fixes, unverifiable claims, then the corrected text. |
| `Published 2026-12-05-hosting-costs <URL>` | Learn from your edits, record the post, fill in the canonical URLs. |
| `dev.to draft 2026-12-05-hosting-costs` | Create the private dev.to draft. |
| `Stats` | dev.to views, reactions and comments per post. |

## Guarantees

1. **Guard hook.** Before every shell command, `read-only-guard.sh` checks that each part starts with a program on its read-only list: file listing and reading tools, `git` reads, `gh` reads, and `node devto.mjs list|create|update`. It blocks everything else, including `curl`, writes to files, command substitution, environment variable assignments, `security`, and any command that names a key, token or password.
2. **dev.to.** `devto.mjs` sends `published: false` on every create and update, refuses a `published` key or a second front matter block in the post file, updates only articles that are already drafts, and reverts and reports an article if dev.to ever returns it published.
3. **Writes.** File writes run without asking only in `posts/`, `logs/` and the work folder's `VOICE.md`, `IDEAS.md`, `published.md` and `LESSONS.md`. A write to `AUTHOR.md` asks first.
4. **Prompt.** `PROMPT.md` forbids publishing, invented facts, reading sources `AUTHOR.md` forbids, copying other people's posts, and secrets in drafts.

What the guarantees do not cover:

- **Which files it reads.** The file read tool is not limited to folders; the source rules in `AUTHOR.md` are instructions, not enforcement. Keep material you never want in a post off the machine the Bot runs on, or out of its reach.
- **Facts you tell it.** It checks that each claim has a source, not that the source is right.
- A guard that crashes or times out lets the command run in kiro-cli.
- In Kiro Crew, the guard runs on the Bot's worker sessions, not in the Bot's own chat.
