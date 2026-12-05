# UI brief

What `github-ux-designer` knows about building and unifying shadcn/ui interfaces. `PROMPT.md` says when to use each section.

## 1. Order of authority

When two sources disagree, the earlier one wins:

1. **The repository.** Its documented UI conventions (`AGENTS.md`, `CONTRIBUTING.md`, a design-system page, ADRs) and its own `components/ui` files. Many repositories vendor shadcn/ui and then change it: renamed variants, a removed primitive library, extra tokens. Adapt from the neighbouring files, never from upstream docs, and never overwrite a vendored component with stock code.
2. **The `shadcn` skill** (`<shadcn>/SKILL.md` and its `rules/`): which component to use, composition, forms, icons, styling, and the CLI workflow.
3. **The kit doctrine** (`design-doctrine`, `ux-writing`, `a11y-audit`, `design-review`, `image-to-code`, `redesign` in `<kit>`): what shadcn/ui does not decide, such as the eight states, one thing leading on every screen, destructive intent, copy and accessibility.

These kit parts do not apply to a shadcn/ui project: DTCG `tokens/*.json`, a generated `theme.css`, the framework adapters and the full accuracy report. The theme is the CSS variables in the `tailwindCssFile` that `shadcn info --json` names. Where the kit forbids something shadcn/ui ships (for example `NativeSelect`), shadcn/ui wins.

**Apply a shadcn rule only when the local component supports it.** For example, `data-icon` on icons inside `Button` needs a `button.tsx` that styles `[data-icon]`. Read the local file first; if it does not, follow the repository's existing pattern.

## 2. Drift patterns

A uniformity candidate is one pattern, fixed the same way wherever it appears. Spot each with `git grep -n` in the directories `resolvedPaths` and the routes name, then confirm by reading the code.

| Pattern | Typical sign | Fix |
|---|---|---|
| Hand-rolled component where shadcn/ui has one | a styled `div` callout, empty state, pill `span`, spinner, `animate-pulse` box, `<hr>`, modal | `Alert`, `Empty`, `Badge`, `Spinner`, `Skeleton`, `Separator`, `Dialog`/`Sheet`/`AlertDialog` |
| Raw controls | `<button>`, `<input>`, `<select>`, `<table>` styled by hand | `Button`, `Field` + `Input`, `Select` or `NativeSelect`, `Table` |
| Option set built from buttons | a loop of `Button` with manual active state | `ToggleGroup` |
| Raw colours | `bg-blue-500`, `text-[#...]`, `dark:` colour overrides, inline `style` colours | semantic tokens (`bg-primary`, `text-muted-foreground`) |
| Spacing and sizing | `space-x-*`/`space-y-*`, `w-N h-N`, hand-written truncation | `flex` with `gap-*`, `size-N`, `truncate` |
| `className` restyling a component | colour or type classes on a shadcn component | a variant; add one to the local `cva` only if the repository already extends variants |
| Form layout | `div` + `Label` stacks, ad hoc error text | `FieldGroup`, `Field`, `FieldLabel`, `FieldDescription`, `data-invalid` + `aria-invalid` |
| Composition | `Dialog`/`Sheet`/`Drawer` without a title, everything in `CardContent`, items outside their group, `Avatar` without fallback | the full composition in `<shadcn>/rules/composition.md` |
| Intent | a destructive action on the primary or default variant, the same action on different variants across screens | `destructive` everywhere that action appears, trigger and confirm |
| Missing states | an async list with no loading, empty or error state; a submit with no pending state | the eight states (kit doctrine); `Skeleton`, `Empty`, `Alert`, `Spinner` + `disabled` |
| Copy | one action named two ways ("Remove", "Delete"), emoji, em dashes, filler | the kit `ux-writing` rules; one name per action |

Not drift: a deliberate variant the repository documents, a third-party widget with its own styling, generated code, and marketing pages the repository styles on purpose.

## 3. Rating

- **Impact:** `<n> sites in <m> files across <k> screens; those files changed <c> times in 12 months` (`git log --since='12 months ago' --format=%h -- <files> | wc -l`). Score: `n * k`. The report orders by score.
- **Strong:** one pattern at 3 or more sites with a fix the local components support; or any accessibility defect (a dialog with no title, a control with no accessible name, a destructive action painted as primary), even at one site.
- **Worth exploring:** 2 sites, or a fix that needs a new variant or token.
- **Speculative:** taste only.

A candidate that changes behaviour (routes, data, handlers, validation rules) is report only.

## 4. Screenshot to code

Use this when the user gives screenshots of a flow to build or rebuild.

1. **Read each screenshot like a designer** (kit `image-to-code`, step 1): regions in reading order, the one element that leads, palette roles, type scale jumps, spacing density, radius, and the flow between screenshots (what the user clicks to get from one to the next).
2. **Map every region to shadcn/ui.** Use the skill's Component Selection table first. Check the installed components (`shadcn info --json`, then the `resolvedPaths.ui` folder); search blocks with `shadcn search @shadcn -q "<term>"`; run `shadcn docs <component>` and read the docs before writing code.
3. **Map the look onto the existing theme.** Each colour becomes the nearest semantic token, each radius and spacing step the nearest existing utility. Never paste a sampled hex value. List what does not match under **Theme differences** in the pull request: changing theme variables is a separate pull request the user asks for.
4. **Write the states.** For each interactive element, list which of the eight states the flow implies, and build those.
5. **Copy.** Keep the visible copy when the screenshot is of the user's own product; otherwise write neutral copy with the kit `ux-writing` rules. Never reproduce another company's logos, photos or brand marks.
6. **Data.** When the screen already exists in the repository, keep its data, handlers and routes and change only the presentation. When it does not, the user names the data source; if they asked for "UI only", build typed props with a fixture in the route's own folder.
7. **Compare.** Capture the result at the screenshot's width in both themes, read the reference and the capture side by side, list the differences (layout, hierarchy, spacing, components, copy) and fix them. Stop after 3 rounds and list what remains in the pull request.

## 5. Checks before a pull request

1. The repository's own commands: typecheck, lint, build and tests, as in the baseline.
2. Kit source checks on the files you changed, each with its real output:
   - `python3 <kit>/scripts/lint_hardcodes.py <changed files>`: raw hex, px and timing values.
   - `python3 <kit>/scripts/check_no_emoji.py <changed files>`: emoji and dashes.
   - `node <kit>/scripts/lint_intent.mjs <changed folder>`: destructive intent written in source.

   A check that prints `SKIPPED` or cannot run is reported as not run, never as a pass. A finding on a line you did not change is noted, not fixed.
3. `capture.mjs` before and after, on every route the change shows up on: widths 390 and 1280, light and dark. No new console or page errors, no new horizontal overflow, and the dark captures visibly dark. If the app has no dark mode, say so.
4. The critique worker (`PROMPT.md`), and the `code-review` skill.

## 6. Pull request body

The `pr` skill's template, with:

- **Summary:** the component tree before and after, as a `diff` block.
- **Evidence:** per route and width, the before and after capture paths in the work folder (GitHub's API cannot upload images, so the user drags them in), then the check outputs from section 5 and the critique verdict.
- **Merge Danger:** a visual change is usually a two-way door; list the screens affected.
- **shadcn/ui components added:** each item `shadcn add` installed and the files it wrote unchanged. Those files do not count toward the size limit.
- **Theme differences:** from section 4, if any.
- The footer from `<format>`, naming `github-ux-designer`.
