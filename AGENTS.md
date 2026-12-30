# uislash: repo conventions

The UISlash design system: React components (`@slashsuite/ui-react`) and the themes
(`@slashsuite/themes`, one CSS file per theme), each its own npm package, in a moon + Bun-workspaces monorepo. moon runs every task; Nx is
here only for `nx release` (`docs/releasing.md`).
`README.md` is the user-facing contract (install, usage, how to add a theme);
`CONTRIBUTING.md` is the guide for contributors.
`GLOSSARY.md` holds the domain words, one per idea; use them, and add a new or changed term there.

## Purpose

UISlash is an opinionated, strict UI library that is fully integrated with its theming. The
components and the themes are designed together: every theme remaps every palette utility the
components use (`palette.json`, `themes/themes.test.ts`), so switching theme reskins a whole site with
no component change and nothing to configure. It fixes the look so agents reliably build good-looking
sites. It is not an extensible framework.

The default answer to a new prop, variant or escape hatch is **no**, unless it is the one right way
to meet a need that recurs across consumers. Prefer fixed named choices over open styling.
Consumers compose the parts and never restyle them: no component takes `className` or `style`, and
a consumer writes no styling of its own.

The end goal is a site built with components configured through props and nothing else: no custom
CSS, Tailwind classes or one-off styling. That is why the library ships whole pages (error, 404,
offline) and a loading skeleton matching each component's and layout's real shape in every theme.
Docs and site copy lead with the one way to do a thing, with do and don't, rather than a catalogue
of options.

## Layout

When locating a package, generated file, test, or tool, read the
[project map](docs/contributor-reference.md#project-map).

A theme is one CSS file. Keep its id once it has visual baselines. The id comes from the filename,
and the scope class comes from the first top-level class rule. Storybook and e2e discover themes
from the CSS.

**React Native is `packages/ui-react-native`, built natively rather than through react-native-web.** The two renderers stay in step through core: a value both draw lives in core's tables, never in one renderer's file, and the parity manifest (`packages/core/parity.json`) is the native test oracle for sizes. A component in the manifest has a twin on each side; a pull request that changes one twin changes the other too, or carries a `Parity: follow-up <ref>` line in its body (`scripts/parityLine.ts`, the `Parity` workflow, which reruns when the body is edited and exits 8 naming the component). A new native component adds itself to the manifest. Its gallery, device lanes and visual upload come later.

## The gate

Run every check from the checkout with Bun and moon. CI's `gate` job uses the commands in
[`gate.json`](gate.json). `scripts/gate-json.test.ts` checks that the workflow and list agree.

```bash
bun install --frozen-lockfile
bunx moon run --concurrency 3 :typecheck :lint :test :build :pack-check
git diff --exit-code packages/ui-react/docs
bun run format:check
bunx knip
```

The props diff checks that the committed generated data is current. Pack checks run
`npm pack --dry-run` for each package. The web package also typechecks its tarball in a consumer app and
checks its bundle size. Lint rules are errors. Fix the code and keep the rules enabled.

Run the Chromium suite separately, as CI's `e2e` job does.

```bash
bunx moon run storybook:e2e
```

When adding a cross-project read, changing task inputs, or troubleshooting formatting or cache
results, read
[task configuration and local setup](docs/contributor-reference.md#task-configuration-and-local-setup).
Before a first local browser run or before stopping a local tool process, read
[Chromium and Storybook setup](docs/contributor-reference.md#chromium-and-storybook-setup).

For a component or theme CSS change, run `bunx moon run storybook:storybook`, flip the theme
switcher and read the stories. Each component exported from `packages/ui-react/src/index.ts` has a story and
appears in `apps/storybook/src/Gallery.tsx`. Add both with a new component. Add it to the docs
`componentSections` in `packages/ui-react/docs/components/` first, then use the page's
`<Section>/<Page name>` as the story title. Each story file must be named by a docs page
(`pairs`, `fullPage` or `stories`). The sidebar follows that list in the site's rail order, and
`visual-plan.test.ts` checks titles and coverage. **Overview / All themes** shows every component
in every theme.

**Nothing is time dependent.** Components render from their inputs and tests pass those inputs
directly. Tests and stories must not use fake or real timers or wait for a delay. Never use
`waitForTimeout` in e2e specs. Use CSS animations and delays for fades or labels that revert, as in
`CopyButton` and `NavigationProgress`. A story can hold a pending state with an unsettled promise
or a button that resolves it. `scripts/slopRules.ts` also checks component calls to
`setTimeout` and `setInterval`. An exemption needs `// time-dependent: <why>` on or above the
line and a reason a reviewer accepts.

**Chromium only.** Keep phone devices and set `browserName: "chromium"`. Each app's
`playwright.config.test.ts` enforces the engine. Fix a spec that fails in Chromium. A behaviour
spec that needs one theme uses the reference theme (the first sorted theme file, read by
`e2e/reference-theme.ts`) or `theme:default`.

**Axe checks themes.** The desktop spec in `apps/storybook/e2e/axe.spec.ts` renders one isolated
specimen per `themes/*.css` file under its scope class. It checks WCAG A and AA at normal contrast
and AAA text contrast with `prefers-contrast: more`. The theme tests measure the full palette contract.
These checks do not establish accessibility of every story. Keep focused keyboard and behaviour tests.

For PixelSlash setup, see [The visual check](CONTRIBUTING.md#the-visual-check).
Run the local PixelSlash comparison with `bunx moon run storybook:visual`. It selects affected
stories and themes against the merge-base and always checks Overview. Read every changed capture.
Use `bunx moon run storybook:visual -- --all` for the full visual gate. Stories are captured in
the reference theme, and the other themes are covered by **Overview / Gallery sections**. When
running the full check, changing Gallery coverage, or investigating selection or render limits,
read [visual capture and grouping](docs/contributor-reference.md#visual-capture-and-grouping).

## Browser support

UISlash supports the web platform as of the Baseline digest of August 2026
(<https://web.dev/blog/baseline-digest-aug-2026>). Anything Baseline newly
available by August 2026 may be used. Anything newer goes in only as feature-detected progressive
enhancement, with a working fallback. The `browserslist` in the root `package.json` is the
declared floor (Chrome and Edge 131, Firefox 143, Safari and iOS 18.4); it is declarative, since
nothing in the toolchain reads it (Tailwind v4 and Vite hard-code their own targets). The e2e runs in
Chromium only, so the rest of the floor is declared, not tested. Use of a feature that raises the floor (check
[web.dev/baseline](https://web.dev/baseline) or MDN) raises the `browserslist` in the same
change, and says so in the README's "Browser support". The visual check is Chromium-only.

When you build or change a component, follow Chrome's Modern Web Guidance within this floor:
`docs/research/chrome-modern-web-guidance.md` maps each guide to the library, met or a ticketed gap.

## Commits: conventional, because nx reads them

Every commit is `<type>(<scope>): <subject>`, as in `fix(ui-react): keep the Pill label on one line`:
branch commits and the squash commit on `main` alike. The squash commit on `main` is the one
`nx release` reads, so its subject keeps this form.

The type is honest because it drives the version bump:

- While a package is `0.x`, Nx shifts each bump one step down: `feat`, `fix` and `perf` → patch. A `!`
  after the type, or a `BREAKING CHANGE:` footer → minor. Nothing reaches `1.0.0` by a commit; that
  is a decision for later.
- `docs`, `test`, `chore`, `refactor`, `build` and `ci` release nothing.

Before 1.0, an API rename or removal is a plain breaking change: a `!` commit, with the mechanical
swap in the package's `MIGRATING.md`. Consumers migrate in their bump, so the old name goes in the
same change, since an alias would leave two ways to do one thing.

Versions come only from this bump: `publish.yml` takes no version input and nothing bumps by hand.

Which packages a commit bumps is decided by the files it touches, not by its scope. A `feat(ui-react)`
that touches only `packages/ui-react` bumps `@slashsuite/ui-react`, and nothing else.

## Landing: through a pull request

Contributors open pull requests. Maintainers review and squash-merge them. Contributors leave
the merge of their own changes to a maintainer.

- **main requires `gate` and `e2e`.** The ruleset requires both jobs to pass. The separate
  `e2e` job fails on a failed command.
- **Check the visual results for the PR head.** The Visual workflow uploads each affected group
  to PixelSlash and compares it with the corresponding `main` baseline. Maintainers read the
  `PixelSlash / uislash` status and review every changed capture. Wait for all applicable
  builds to pass and for review of all changes before merging. A PR that changes nothing a
  story can show says so. The upload skips those PRs and they get no PixelSlash status.
  PR uploads run through CI only.
- **Use a conventional squash subject.** Maintainers use
  `gh pr merge <pr> --squash --subject "…"` because `nx release` reads that subject.
- **The push to `main` seeds the next baseline.** The Visual workflow uploads every group after
  merge. When investigating a missing baseline or a release that overtook a Visual run, read
  [visual baselines and recovery](docs/contributor-reference.md#visual-baselines-and-recovery).
- Keep AI attribution lines, including `Co-Authored-By`, out of commits, PR titles and PR bodies.

## Repo invariants

1. **`@slashsuite/ui-react` carries no theme.** Components are written against stock Tailwind utilities
   (`bg-white`, `text-slate-900`, …) and never contain a `dark:` variant or a palette colour. A
   theme is the only place a palette lives, and it remaps those utilities under its own scope
   class (`.dark` for Mocha). Components use only the colour utilities in
   `packages/ui-react/palette.json` (the lint, `scripts/slopRules.ts`). A new colour utility in a component is a
   palette change: add it to `palette.json` and remap it in every theme in the same commit.
2. **A theme is a file and nothing else registers it.** No theme name appears in code: Storybook
   globs `themes/*.css`, and `themes/themes.test.ts` is the contract for every CSS file there (name
   `@slashsuite/themes`, wildcard exports and `files` that list no theme, rules scoped under each
   file's own scope class, no Tailwind import, remaps every palette utility, clears the WCAG AA contrast contract in `packages/themes-shared/src/contrastRules.ts` and the distinction contract in `packages/themes-shared/src/distinction.ts` (colours a page must tell apart, by OKLab distance) and the colour vision contract in `packages/themes-shared/src/cvd.ts` (the status tones stay 0.04 apart in OKLab under protanopia, deuteranopia and tritanopia); a dark theme also declares `@custom-variant dark`). Every theme has one `@media (prefers-contrast: more)` block of rules under its own scope class; the contracts read it apart from the base rules (`packages/themes-shared/src/contrastBlock.ts`), and the view it gives (the base with the block on top) clears the same contracts with text at 7:1 and edges at 4.5:1 (`themes/README.md`, "High contrast"). The native map and a generated brand theme leave the block out, so the block keeps its comments inside it.
   The scope class is read from the CSS file, never listed. Do not add a theme list anywhere.
   Beside each CSS file sits its generated `<id>.native.json` (`themes:theme-native`, run by
   hand, from `packages/core/src/themeNative.ts`); the same test fails on a stale one
   or one that leaves a palette utility out. It is never edited by hand.
3. **Packages stay (nearly) dependency-free at runtime.** `@slashsuite/ui-react` has two approved runtime
   dependencies: `react-aria-components`, for the date picker (with `@internationalized/date`, whose
   `CalendarDate` is the picker's value type and which RAC already brings in), and `@dagrejs/dagre`,
   which lays out `FlowDiagram`; its peers are react,
   react-dom and tailwindcss v4. `@slashsuite/themes` has only the tailwindcss peer.
   `@slashsuite/core` has no dependency at all; ui-react takes it as a devDependency and its build
   vendors core's `dist` into `dist/core/` (`packages/ui-react/scripts/vendor-core.ts`), so a web app
   never installs it. Any other dependency is a human decision.
4. **`packages/ui-react` source imports use `.js` specifiers** (`./Card.js`, resolved to `Card.tsx`). A
   `.tsx` specifier is emitted into the `.d.ts` unchanged and points at a file `dist` does not
   have, which silently breaks consumers' types.
5. **No styling escape hatch.** No component exported from `packages/ui-react/src/index.ts` accepts
   `className` or `style`, as an own prop or through the HTML/ARIA props it spreads (those are typed
   `Unstyled<…>` from `props.ts`; `data-*`, `aria-*` and event props still pass). A need for a
   different look is a prop or a variant on the component, the one right way, or no. A class
   inside `packages/ui-react` is internal. `ContainerFrame` and `PageHeaderContent` take a
   `className` for the library's own layouts and are not exported from `index.ts`.
   `noStyling.test.tsx` fails if a public component's props accept either.
6. **Releases go only through the Action, and stay pre-release.** `.github/workflows/publish.yml`
   (which runs `nx release`) is the only way a package reaches npm: nothing is published from a
   laptop, a first publish included. Never run `nx release publish`, a bare `npm publish` or
   `npm login` or `npm stage publish` locally. Only authorized release operators dispatch the
   workflow. The `npm-publish` environment accepts runs from `main` only and has no approval
   step. Packages stay at `0.x` until the project owner decides to release `1.0.0`. The workflow's
   `NPM_TOKEN` step stages the first release of a new package. The owner manages the token,
   approves the staged release with npm 2FA and adds the trusted publisher. See
   [First publish of a new package](docs/releasing.md#first-publish-of-a-new-package).
7. **Changes reach `main` only through a merged PR.** Nobody pushes to `main` directly; the
   release workflow's release commit is the one exception. Every package is MIT (a `LICENSE` in
   each package and at the root).
