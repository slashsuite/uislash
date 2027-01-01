# Contributor reference

Run commands from the repository root. See the [contributor entry point](../AGENTS.md) for the rules and required checks.

## Project map

Use this map when locating a package, its tests, or generated files.

| Project | Path | What it is |
| --- | --- | --- |
| `ui-react` | `packages/ui-react` | `@slashsuite/ui-react`: the components. Builds to `dist/` (ESM + `.d.ts`). Peers: react, react-dom, tailwindcss v4, and optional `@types/react` + `@types/react-dom` (types reach consumers under isolated linkers); two runtime dependencies, react-aria-components (the date picker) and @dagrejs/dagre (`FlowDiagram`'s layout). No theme CSS. |
| `themes` | `themes` | `@slashsuite/themes`: every theme, one CSS file each, shipped as-is: `catppuccin-mocha.css` (dark; scope `.dark`), `catppuccin-latte.css` (light; scope `.latte`), `thrifty-paper.css` (light; scope `.thrifty-paper`), `thriftloop.css` (light; scope `.thriftloop`), `thriftloop-dark.css` (dark; scope `.thriftloop-dark`), `slash-suite.css` (light; scope `.slash-suite`) and `slash-suite-dark.css` (dark; scope `.slash-suite-dark`), each with its generated `<id>.native.json` beside it. |
| `oxlint-testing` | `packages/oxlint-testing` | `@slashsuite/oxlint-testing`: the shared oxlint config (`.oxlintrc.json`, overrides by glob) and plugin (`plugin.js`, plain ESM loaded through `jsPlugins`) for UI tests. Peers: oxlint, eslint-plugin-playwright and eslint-plugin-testing-library at exact versions. Its `test` runs the fixtures; `ui-react`'s, `storybook`'s and `docs`'s `lint` enforce it through each project's `.oxlintrc.json`, and `bun run lint:testing` reports the counts for the projects that do not yet. |
| `oxlint-ui` | `packages/oxlint-ui` | `@slashsuite/oxlint-ui`: the oxlint config (`.oxlintrc.json`) and plugin (`plugin.js`, rules `uislash/*`) that hold an app to building its UI from `@slashsuite/ui-react`: the hard rules of `ui-review`'s layer 1 (all but `new-css`), on every file an app lints. Its `scripts/data.ts` writes `ui-react.json` (ui-react's exports and palette, through `tools/ui-review`'s own code) before its tests, its pack check and `prepack`; never committed. Its parity test runs `tools/ui-review/test/cases.ts` through both and asserts the same verdict. Peer: oxlint. |
| `core` | `packages/core` | `@slashsuite/core`: what the renderers share, pure TypeScript with no runtime dependencies: each component's token tables and prop types (`src/button.ts`), story fixtures (`src/fixtures/`, a story as data under the story id both renderers use), the parity manifest (`parity.json`, written by its `parity` script from the tables; its test fails on a stale copy) and the native theme generator (`src/themeNative.ts`). Its `development` and `bun` export conditions point at `src`, so tsc, Vitest and Storybook read the source with no build; ui-react's build reads its `dist` and vendors it, so core is private and not in `nx release`; ui-react's devDependency names it by its version on disk (`0.0.0`), never `workspace:*`, which Nx's npm publish refuses (`themes-shared`'s `releaseManifests.test.ts`). Its lint holds the tables to `palette.json`, and a ui-react component that imports core may not write a colour or spacing utility of its own (`scripts/slopRules.ts`). |
| `ui-react-native` | `packages/ui-react-native` | `@slashsuite/ui-react-native`: the components for React Native, built natively (no react-native-web) from core's tables and each theme's `<id>.native.json`. `src/theme/` resolves a table's class string to styles per slot (idle, pressed, focused, disabled) and throws on a class it cannot place; `src/foundation/` holds what every component stands on (text inheritance, layout, links, overlays, icons, accessibility, events, hit areas); `src/components/` the components, Button first. Its tests run under jsdom with `react-native` aliased to `test/react-native.tsx`. Its lint adds `scripts/native-lint.ts` (bare text in a View, a class that does not resolve in every theme, a colour literal, `StyleSheet.create`), each rule proved by `scripts/fixtures/bad.tsx`. Peers: react and react-native. Private for now; not in `nx release`. |
| `storybook` | `apps/storybook` | Storybook for the components; a toolbar switcher lists every theme CSS file in `themes/`. Its `e2e/` is the Playwright layer (`storybook:e2e`). Private. |
| `themes-shared` | `packages/themes-shared` | `@slashsuite/themes-shared`: how Storybook and the docs find themes (the `themes/*.css` glob, the theme ids and each theme's scope class). Private; not in `nx release`. |
| `docs` | `tools/docs` | `@slashsuite/docs`: the component docs' tooling. Its `props` task writes `packages/ui-react/docs/props.json` and `types.json` from ui-react's source (committed; CI fails on a stale copy), its `scripts/agent-docs.ts` renders the docs `@slashsuite/ui-react` ships (`packages/ui-react/agent-docs/`, built by ui-react's `agent-docs` task and `prepack`, never committed), and its `llms` task writes `dist/llms.txt`, the whole reference in one file. Its tests hold the docs data to its rules (every export on one page, a Do and Don't per lead pair, the usage-rule wording). The docs site (hack-cove.com/ui/) is built outside this repo from `packages/ui-react/docs`, whose `ui.ts` holds the getting started words. Dev tooling; private; not in `nx release`. |
| `ui-review` | `tools/ui-review` | `@slashsuite/ui-review`: the engine behind the `ui-review.yml` reusable workflow (consumer pull requests are checked for building their UI the UISlash way by a deterministic check of their added lines). Dev tooling; private; not in `nx release`. |
| `codemod` | `tools/codemod` | `@slashsuite/codemod`: the 0.10 to 0.11 codemod ([Running the codemod](../packages/ui-react/MIGRATING.md#running-the-codemod)). It parses with `typescript` (pinned exact), edits JSX attributes by text range on elements imported from `@hackcove/ui-react`, and prints a `file:line` for each by-hand row; one fixture under `test/fixtures` per row. Dev tooling; private; not in `nx release`. |
| `theme-builder` | `tools/theme-builder` | `@slashsuite/theme-builder`: makes a brand theme from a spec (`specs/<brand>.json`: a base theme in `themes/` plus an accent of six colours) with `bun tools/theme-builder/src/cli.ts <spec.json>`. It rewrites only the accent and the id, scope and header, runs the contrast, distinction, colour vision, coverage and selection contracts from `themes-shared`, and writes `themes/<id>.css` only when all pass; it reports the accent's OKLab distance from the status colours, and each chart colour pair that collapses under a colour vision simulation, as warnings. [Make a brand theme](../themes/README.md#make-a-brand-theme) has the spec. Dev tooling; private; not in `nx release`. |
| `scripts` | `scripts` | The repo's own scripts: `check-slop.ts` and its rules `slopRules.ts` (every project's `lint` runs it), `releasePick.ts` (the publish workflow's Pick step), `testing-lint-report.ts` (`bun run lint:testing`) and `release-version-actions.cjs` (the `nx release` hook in `nx.json`). Its `typecheck` and `lint` run them through tsc and oxlint, and its `lint` runs the slop check from the repo root, so it scans `scripts/`, the root `docs/` and the root `*.md` (`slopRules.ts` excluded: it holds its own patterns). The slopRules, releasePick and parityLine tests are in `themes-shared`; only `gate-json.test.ts` lives in `scripts`. Not a workspace; private; not in `nx release`. |

**One package, one CSS file per theme.** Adding a theme is adding a file ([How to add a theme](../README.md#how-to-add-a-theme)); nothing else registers it: the package's `exports` and `files` are globs. A theme's id is its
file name without `.css` (`catppuccin-latte`); it names the switcher entry and the visual shots, so an
id never changes once it has baselines. **Each theme names its own scope class**: the class of the
first top-level `.<class> { … }` rule in its CSS file (Mocha's is `.dark`, Latte's `.latte`,
thrifty-paper's `.thrifty-paper`, Thriftloop Dark's `.thriftloop-dark`). Storybook and the e2e read
it from there. With no theme the components render in Tailwind's own default colours, a plain light
look; that is only what a theme remaps, not a look the repo designs or checks, so Storybook, its
Overview and the visual matrix list `themes/*.css` and nothing else.

## Task configuration and local setup

Tasks are declared in `.moon/workspace.yml`, `.moon/tasks/all.yml` and each project's `moon.yml`, and each
runs the `package.json` script of its name. moon hashes no dependency's files on its own, so a task
that reads another project lists that project's files in its inputs; a new cross-project read adds
one there.

### Format counts and cache

`bun run format:check` checks every file git does not ignore, so on a clean tree rebased on
origin/main, after `bun install`, its "on N files" count equals CI's. A different count means an
unrebased branch, a stale `node_modules` or an untracked file. CI's pull request run checks the
merge of the branch into main, so its count also holds the files main added since the fork. Run
`bun run format` to fix formatting.

An unchanged project is a cache hit; `--force` on `moon run` forces a rerun.

### Chromium and Storybook setup

Install Chromium once per machine with `bunx playwright install chromium`. On Linux add
`--with-deps`. The e2e job uses Playwright's container image.

Stop a process by the PID you started or by its port. Never use `pkill -f` or `killall` for shared
process names such as storybook, moon, bun or vite.

## Visual capture and grouping

PixelSlash splits the [visual check](../CONTRIBUTING.md#the-visual-check) into one group
per section of the site's component docs, read from `componentSections`: one `.pixelslash/<section>/` folder
and one PixelSlash subproject `<section>` each, under the one project `uislash`, plus Overview,
which a local compare always captures and a pull request's upload only when the change reaches it
(one of its stories, or any theme). Every story is shot in the reference theme, the first theme file
in sorted order (`themeFiles`), read from `themes/`, never named in code. Every other theme is shot
in **Overview / Gallery sections** only, which must render every component `index.ts` exports
(`visual-shots.test.ts`), so a theme added costs one Gallery, not every story. A theme whose file
sorts first becomes the reference and moves the full set to it. `bunx moon run storybook:visual` captures only the
stories and themes the change reaches against the merge-base, and its report says what it picked
and why. `bunx moon run storybook:visual -- --all` (or `VISUAL_ALL=1 bunx moon run storybook:visual`)
captures everything. A gate run is `--all`. Every story file is
named by a docs page (`pairs`, `fullPage` or `stories`); the storybook tests fail on one that is not.

**To split the full visual check, run these commands from the repository root.**

```bash
bunx moon run storybook:visual -- --all --plan-only
bunx moon run storybook:visual -- --all --group <slug>
bunx moon run storybook:visual -- --summary-only
```

The first command saves the plan and builds the base without a browser. The second accepts
repeatable `--group` flags and runs one browser capture per group. The third totals the results and
fails if a group has no result. Use the saved plan's `--all` and `--upload` flags for group runs.
A group run refuses a missing plan, different flags, a changed `HEAD` or an unknown slug.
A bare `--run` on `apps/storybook/scripts/visual.ts` does all three stages in one process.

**The [Visual workflow](../.github/workflows/visual.yml) captures on the runner.** After installing
the pinned PixelSlash checkout, CI runs `bunx playwright install --with-deps chromium` in its
`packages/engine`. Only the upload step receives the paired credentials. It explicitly sets
`VISUAL_RENDER=client` because the script defaults to a Storybook bundle, which Cloudflare refuses.
The runner sends each selected group whole, including Overview as a single `uislash/overview`
subproject with all its themes. Client capture runs one group at a time, in CI too, so each group
gets every CPU. `VISUAL_PARALLEL` runs more at once.
`VISUAL_PARALLEL` cannot exceed the CPU count. Each group gets
`max(1, min(10, floor(cpus / VISUAL_PARALLEL)))` capture workers.

**PixelSlash limits each shot to 24.5 Mpx** (19140px tall at 1280 wide). The two one-page Overviews, **Gallery** and **All themes**, are for people and are not
shot: the run shoots them in slices instead, one story per entry of `gallerySections`
(`apps/storybook/src/Gallery.tsx`) in **Overview / Gallery sections** and **Overview / All themes
sections**, and `visualSkipped` (`apps/storybook/scripts/visual-shots.ts`) lists the two skipped pages. A new
Gallery block goes in a `gallerySections` entry and gets a story in both files (a test fails
otherwise). The run fails, naming the shot, on one over the limit and warns at 75% of it: split
that section.

## Visual baselines and recovery

The branch upload compares each subproject with the `main` build at the merge-base or its nearest
ancestor with a build. With that baseline, a branch can stay behind `origin/main`. The Visual
job names skipped groups. A subproject with `main` builds but none at the merge-base or an ancestor
fails the job by name. A subproject without any `main` builds shows every shot as new until the
merge sets its baseline.

After a fresh seed, a pull request that forked earlier needs the seeded `main` commit in its
history to compare those groups. Update the branch to include that commit. Uploading the
latest tip again cannot supply a baseline for an earlier merge-base.

On a push to `main`, the Visual workflow uploads each group that a change since its own newest
baseline reaches. It also uploads a group with no baseline, one whose baseline is over 7 days old
(the runner image's fonts change). It uploads every group when `visual.yml` changes, since that file
pins the browser (a new PixelSlash pin that changes none of its capture code does not count), or when the docs sections change, since they say which group a story is in.

When the merge commit has the same files as the pull request's head, `main` captures nothing for a
group that has a passed build on that head: PixelSlash makes the baseline from that build. `main`
captures the group when the files differ, the head is over 7 days old, or the pull request has no
passed build of the group. A full upload (`--all`) always captures.

A group that a failed or cancelled run missed is uploaded by the next run. The release commit uses the
release deploy key (see [Releasing](releasing.md)), the repository's only write deploy key. This
lets the commit bypass the branch ruleset and trigger its own CI and Visual runs. A release
dispatched during the merge's Visual run moves `main` past it. The earlier run may fail with "on
origin/main, behind its tip" or be cancelled before it uploads its groups. The replacement run at
the new tip uploads the groups that it missed.

Before switching to managed capture, maintainers must confirm that `PIXELSLASH_SERVER` and
`PIXELSLASH_TOKEN` are a dedicated Cloudflare pair for the intended `uislash` project. The workflow
requires exactly `https://pixelslash.dev`. Never reuse a LAN token. Verify compatible client
baselines or a fresh project with all required subprojects and no inherited server baselines.
Stop on incompatible baselines. Server and client captures use different browsers and fonts.

Verify that every group has a baseline after the automated Visual run on the latest `main`. If it failed,
stop and have a maintainer verify the pair, project and baseline compatibility before authorizing
recovery through CI at the current tip. Never seed from a local checkout. Before retiring the
previous renderer, verify that a later eligible pull request produces a comparison report
against that baseline and a commit status. An empty selection or an all-new first build
cannot prove the comparison.
