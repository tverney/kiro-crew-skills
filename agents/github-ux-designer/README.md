# GitHub UX designer agent

`github-ux-designer` is a custom agent for Kiro Crew and kiro-cli. It works on GitHub repositories that use [shadcn/ui](https://ui.shadcn.com/) and opens every change as a **draft pull request**:

- **Screen:** give it screenshots of a flow and it builds that flow as real shadcn/ui code in the repository, matched to the repository's own components and theme.
- **Uniformity:** it finds UI drift (hand-rolled callouts and empty states, raw colours, `space-y` stacks, a Delete on the primary variant, dialogs without titles, missing loading states) and brings each pattern in line with shadcn/ui, one pattern per pull request.

You review each draft, mark it ready and merge it yourself. The agent never does.

## What it builds on

- The official **shadcn skill** from [ui.shadcn.com/docs/skills](https://ui.shadcn.com/docs/skills) (`skills/shadcn` in [shadcn-ui/ui](https://github.com/shadcn-ui/ui), MIT): component selection, composition, forms, icons and styling rules, and the CLI workflow (`info`, `search`, `docs`, `add --dry-run`). The agent runs `shadcn info --json` itself, so it knows each project's framework, base, aliases, icon library and installed components.
- **[UX/UI Agent Skills](https://github.com/plugin87/ux-ui-agent-skills)** v3.1.1 by Thientan Soparat (MIT): the design doctrine (eight states, token by intent, one thing leads), `image-to-code`, `redesign`, `ux-writing`, `a11y-audit`, `design-review`, the source checks (`lint_hardcodes.py`, `check_no_emoji.py`, `lint_intent.mjs`) and the adversarial design critic.
- This repo's [`tdd`](../../skills/engineering/tdd/SKILL.md), [`code-review`](../../skills/engineering/code-review/SKILL.md) and [`pr`](../../skills/engineering/pr/SKILL.md) skills, and the report format and guard of [`github-improver`](../github-improver/README.md).

When they disagree, the repository's own conventions and `components/ui` files win, then the shadcn skill, then the kit. The kit's token files and generated themes do not apply: the theme is the project's shadcn CSS variables. [`UI-BRIEF.md`](UI-BRIEF.md) holds the full order.

The installer fetches the shadcn skill and the kit at **pinned commits** into `~/.local/share/github-ux-designer`, outside this repo and outside the work folder, and checks each commit after the fetch.

## How a run goes

1. Clones the repository into the work folder, reads its conventions, runs `shadcn info --json` for every `components.json`, and notes how its vendored components differ from stock.
2. Runs install, build and tests as a baseline, starts the dev server on 127.0.0.1, and captures the affected routes at 390 and 1280 pixels in light and dark with [`capture.mjs`](capture.mjs), which also records console errors, HTTP errors and horizontal overflow.
3. **Screen:** writes a plan from the screenshots: each region, the shadcn/ui component for it, the states, copy, data source and theme differences. **Uniformity:** a worker scans for drift, and the agent writes a report ranked by impact (sites times screens).
4. For each chosen slice, on an `ux/<name>` branch: adds missing components with `shadcn add` (never `--overwrite`), writes the code, runs the repository's checks and the kit's source checks, captures the result, has a design-critic worker judge the before and after captures, and self-reviews with `code-review`.
5. Pushes the branch and opens a draft pull request whose body shows the component tree before and after, the check output, the critique verdict, and the capture paths.

GitHub's API cannot upload images, so the captures stay in the work folder: drag them into the pull request.

Each pull request holds one candidate or one slice of about 150 lines of production code and 150 of tests (files `shadcn add` wrote unchanged do not count). A uniformity pull request keeps behaviour. At most 2 pull requests per run and 3 open per repository.

## Files

| File | What it is |
|---|---|
| `github-ux-designer.template.json` | The agent definition, with placeholders for this machine's paths. |
| `install.mjs` | Fetches the pinned sources, installs Playwright, and writes `~/.kiro/agents/github-ux-designer.json`. |
| `PROMPT.md` | The procedure. The installer puts it in the agent's prompt. |
| `UI-BRIEF.md` | Order of authority, drift patterns, rating, screenshot to code, checks and the pull request body. |
| `capture.mjs` | Screenshots routes at each width and theme and writes `report.json` with errors and overflow. |
| `../github-improver/draft-pr-guard.sh` | The shared guard, run with the branch prefix `ux`. |
| `../github-improver/REPORT-FORMAT.md` | The shared report layout and candidate block. |

## Install

You need Node.js 20 or newer, Python 3, git, Chrome (or Playwright's Chromium), and the [GitHub CLI](https://cli.github.com/) logged in with `gh auth login`. From your clone of this repo:

```bash
node agents/github-ux-designer/install.mjs
```

- `--work <dir>`: the work folder, default `~/ux-improvements`.
- `--vendor <dir>`: where the pinned sources and Playwright go, default `~/.local/share/github-ux-designer`. It must be outside the work folder.
- `--no-tools`: skip the Playwright install. Without it, `capture.mjs` cannot run.
- `--force`: replace an existing install. Run it again after a `git pull` that changes `PROMPT.md`.

With no Chrome installed, run `npx --prefix ~/.local/share/github-ux-designer/tools playwright install chromium` once. Don't run `kiro-cli agent upgrade` on the agent file: it rewrites the hooks into a list, and **Add abilities** then refuses the agent.

## Set it up in Kiro Crew

1. Install the agent (see **Install**) on the machine that runs Kiro Crew.
2. Create a Bot with a name other than `github-ux-designer`, such as "UX Designer (shadcn)". A Bot and an agent that share a name clash in the Bot editor.
3. In the Bot's editor, choose **Add abilities** and pick `github-ux-designer`. Run the Bot on the Kiro Agent (KAS) harness: Kiro Crew applies an added agent's hooks only to a Bot on KAS, and only in its worker sessions.
4. The Bot's own chat does not get the agent's instructions or paths. Send it this once:

   ```
   Save to your notes: you hand all work to a worker. Screenshots go in ~/ux-improvements/inbox/<flow>/ before you dispatch. The work folder is ~/ux-improvements.
   ```

5. Optional: a weekly uniformity run, replacing `<bot>` with its id from `kirocrew agent list`:

   ```bash
   kirocrew cron add --cron "0 9 * * TUE" --timezone America/Chicago --agent <bot> "Unify octo-org/widgets" "octo-org/widgets unify"
   ```

After you change `PROMPT.md`, rerun the installer with `--force` and choose **Add abilities** again: a Bot keeps its own copy of the directions. `UI-BRIEF.md`, the skills and the scripts are read from disk at run time.

## Use it

| Request | What it does |
|---|---|
| `octo-org/widgets unify` | Scan for drift, write the report, open up to two draft pull requests. |
| `octo-org/widgets unify app/settings` | The same, for one area. |
| `octo-org/widgets: build the onboarding flow in ~/ux-improvements/inbox/onboarding, route /onboarding` | Build the flow from the screenshots and open its first slice. |
| `octo-org/widgets: rebuild /billing like ~/ux-improvements/inbox/billing` | Re-skin an existing screen, keeping its data and handlers. |
| `octo-org/widgets report only` | Report, open nothing. |
| `octo-org/widgets implement #3` | The next slice of candidate 3 of the latest report. |

From kiro-cli: `kiro-cli chat --agent github-ux-designer`, then send the request.

To decline a pull request, close it with a comment that says why. The next run saves the reason to `LESSONS.md` in the work folder and doesn't propose it again.

## Guarantees

1. **Guard hook.** Before every shell command, [`draft-pr-guard.sh`](../github-improver/draft-pr-guard.sh) runs with the prefix `ux`. It allows read-only `gh` commands, `gh pr create` only with `--draft`, `--head ux/<name>` and `--body-file`, and `git` except that a push must be `git push [-u] origin ux/<name>`. It blocks every other GitHub write, force pushes, branch deletes, git config and remote changes, skipped hooks, token reads, and a server bound to every interface (`0.0.0.0`, `::`, a bare Vite `--host`).
2. **Prompt.** `PROMPT.md` forbids marking ready or merging, `shadcn add --overwrite`, `shadcn init` or `apply` unless you ask, registries you did not configure or name, and behaviour changes in uniformity pull requests.
3. **Writes.** The only file writes that run without asking are in the work folder. The pinned sources and Playwright are outside it, so the agent cannot change the scripts it runs.

What the guarantees do not cover:

- **The repository's own code.** Install, build, test and dev commands run it on your machine, and `shadcn add` writes registry code into the checkout. Use the agent on repositories you trust, and read each command before you approve it.
- The guard reads the command text. A script the agent writes and then runs, or a tool other than `git` and `gh` that talks to GitHub, is outside it.
- A guard that crashes or times out lets the command run in kiro-cli.
- Visual quality. The critique and the captures are judgement, not proof; review the captures yourself.
