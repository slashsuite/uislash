# uislash

## Purpose

Build with component props. Consumers write no CSS or Tailwind overrides. Update [GLOSSARY.md](GLOSSARY.md) when adding or changing a domain term.

## The gate

Run [gate.json](gate.json) in order from the checkout root with its environment settings. It includes pack checks and the generated props diff. Fix failures without disabling checks. Run `bunx moon run storybook:e2e` separately.

Use the [project map](docs/contributor-reference.md#project-map) to locate packages and tools. Read [task configuration](docs/contributor-reference.md#task-configuration-and-local-setup) for cross-project reads, task inputs, formatting or cache issues. Read [Chromium and Storybook setup](docs/contributor-reference.md#chromium-and-storybook-setup) before the first browser run or stopping a local tool process.

Use Chromium on desktop and mobile. Use the reference theme or `theme:default` for single-theme behaviour specs. Use explicit inputs in tests and stories. No timers, sleeps or `waitForTimeout`. Use CSS for timed effects. Component timers require a reviewed `// time-dependent: <why>` exemption. Keep focused keyboard and behaviour tests alongside axe checks for every theme. Check WCAG A and AA at normal contrast and AAA text contrast with `prefers-contrast: more`.

## Browser support

Keep the [August 2026 Baseline](https://web.dev/blog/baseline-digest-aug-2026) floor. Feature-detect newer features and provide fallbacks. Update `browserslist` and the README when raising the floor. For component changes, follow [Chrome Modern Web Guidance](docs/research/chrome-modern-web-guidance.md).

## Visual check

For each new exported web component, add a docs `componentSections` entry and a Gallery entry. Name the story file in its docs page and title it `<Section>/<Page name>`. Keep every component in the Gallery across all themes. For component or theme CSS changes, run `bunx moon run storybook:storybook` and inspect stories with the theme switcher.

Follow [visual setup](CONTRIBUTING.md#the-visual-check). Run `bunx moon run storybook:visual` and inspect every changed capture. Use `-- --all` for the full check. Read [capture and grouping](docs/contributor-reference.md#visual-capture-and-grouping) for full runs, Gallery coverage, selection or render limits. Only CI uploads PR captures. Pushes to main upload each group changed since its newest baseline. Changes that reach no story capture only Overview locally and skip branch uploads. Explain skips in the PR. For missing baselines or overlapping releases, read [baseline recovery](docs/contributor-reference.md#visual-baselines-and-recovery).

## Repo invariants

1. Use only stock Tailwind colours in `palette.json` and no `dark:` variants in web components. Change the palette and every theme together.
2. Discover themes from one file each under `themes/*.css` and read scope from the first top-level class. Never register themes in code. Keep ids stable after baselining. Scope all remaps, exclude Tailwind imports, include `@custom-variant dark` for dark themes and high-contrast overrides in every theme. Pass `themes/themes.test.ts`. Regenerate native maps without high-contrast overrides using `bunx moon run themes:theme-native`.
3. Use only [approved dependencies](CONTRIBUTING.md#rules-of-the-repo). Get maintainer approval before adding dependencies. Core stays dependency-free and vendored into the web build.
4. Use `.js` import specifiers in `packages/ui-react`. Public components must exclude `className` and `style`, including spread props via `Unstyled`.
5. Build native components without react-native-web. Share renderer values through core and add native twins to `packages/core/parity.json`, the size test oracle. Update both twins in one PR or include `Parity: follow-up <ref>` in its body.
6. Keep an MIT `LICENSE` at the root and in every package. Never commit secrets or switch workflows that check untrusted PR code to `pull_request_target`.

## Landing and releases

Contributors open PRs. Maintainers review and squash-merge after `gate`, `e2e` and all applicable PixelSlash comparisons against main pass on the PR head. Review every changed capture before merging. Only the release workflow's release commit may push directly to main. Use `<type>(<scope>): <subject>` for branch and squash commits. Keep AI attribution, including `Co-Authored-By`, out of commits and PRs.

For API renames or removals, use `!`, update the package's `MIGRATING.md` and remove the old name. Follow [release procedures](docs/releasing.md) for Nx and [first publish](docs/releasing.md#first-publish-of-a-new-package) for owner token setup, staged approval with 2FA and trusted publishing. Publish to npm only through `publish.yml`, including first releases. Only authorized operators dispatch it from main. Nx derives versions from commits. No manual version bumps or local npm login, staging or publishing. Stay on `0.x` until the owner approves `1.0.0`.
