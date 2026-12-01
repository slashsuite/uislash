/**
 * The anti-slop rules Oxlint has no rule for, as one pure function so they can be tested:
 * a TODO/FIXME with no ticket ref, commented-out code, and anything time dependent, which read
 * only TypeScript, and an em or en dash, which reads every file (copy, CSS, docs, scripts). Docs
 * prose (the site's component pages, a README) calls the palette's purple the accent. In a
 * `@slashsuite/ui-react` component it also holds the palette: a stock colour utility the themes do not
 * remap (one outside `palette.json`), or one behind an arbitrary `[&...]` variant, which no theme can
 * reach; and the content width and side padding outside `Container`. `@slashsuite/core`'s token tables
 * are held to the same palette, and a component that draws from them writes no colour or spacing
 * utility of its own, so a token lives in one place for every renderer. `check-slop.ts` globs the
 * files and prints what this returns.
 */

const TODO_WITHOUT_REF = /\b(TODO|FIXME|XXX|HACK)\b(?!\s*\((?:ob\s*)?#?[\w-]*\d+\))/;
// Two signals, so prose does not trip it: a statement keyword AND a trailing ; { } or ).
const CODE_IN_COMMENT =
  /^\s*\/\/\s*(?:const|let|var|import|export|return|await|if|for|while|function|throw)\b.*[;{})]\s*$/;

// A component renders from the value it is given, and a test passes that value and asserts what
// renders: nothing waits on elapsed time. A timer is bare when it is the global one (or reached
// through `window`, `globalThis` or `self`), so a method of the same name, Playwright's
// `test.setTimeout` (the test's own time limit), does not hit.
const BARE_TIMER = /(?:^|[^\w$.])(?:(?:window|globalThis|self)\.)?set(?:Timeout|Interval)\s*\(/;
/** A fake or waited-on clock, in any file, a test harness included: Vitest's and Playwright's. */
const FAKE_CLOCK =
  /\b(?:useFakeTimers|advanceTimers\w*|runAllTimers\w*|runOnlyPendingTimers\w*|setSystemTime|waitForTimeout)\b|\.clock\.(?:install|runFor|fastForward|pauseAt|resume|setFixedTime|setSystemTime)\(/;
/** A line with this comment, or the line under it, is exempt; the reason is required. */
const EXEMPT = /\/\/.*\btime-dependent:\s*\S/;

/** An em dash (U+2014) or an en dash (U+2013), written as escapes so this file is clean. */
const DASH = /[\u2013\u2014]/;
const DASH_RULE =
  'em or en dash; rewrite with a full stop, comma, colon or brackets (a range is "to")';

const TIME_RULE =
  "time dependent; render from the value given and assert without a clock (CSS for a delay), or say why with `// time-dependent: <why>`";

// The stock colour utilities a theme remaps, with their variants (`hover:bg-slate-50`, `bg-black/90`).
const COLOUR =
  /(?<![\w-])(?:[a-z-]+:)*(?:bg|text|border|outline|ring|accent|fill|stroke|decoration|divide)-(?:white|black|slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)(?:-\d{2,3})?(?:\/\d+)?(?![\w-])/g;
const BEHIND_ARBITRARY = new RegExp(`\\[[^\\]\\s]+\\]:(?:[a-z-]+:)*${COLOUR.source}`, "g");

/** The palette hits on one line of a component: each utility outside `palette`, and each behind `[&...]`. */
function paletteHits(line: string, palette: ReadonlySet<string>): string[] {
  const outside = (line.match(COLOUR) ?? [])
    .filter((utility) => !palette.has(utility))
    .map((utility) => `${utility} is not in palette.json; a new colour is a palette change`);
  const arbitrary = (line.match(BEHIND_ARBITRARY) ?? []).map(
    (utility) => `${utility} sits behind an arbitrary variant, which no theme remaps`,
  );
  return [...outside, ...arbitrary];
}

// A component that imports `@slashsuite/core` draws its tokens from there, the tables every renderer
// reads, so a colour or spacing utility written into it is a token the native renderer never sees.
const SPACING =
  /(?<![\w-])(?:[a-z-]+:)*-?(?:p[xytblrse]?|m[xytblrse]?|gap(?:-[xy])?|space-[xy])-(?:\d+(?:\.\d+)?|px)(?![\w-])/;
const IMPORTS_CORE = /from\s+["']@slashsuite\/core["']/;
const CORE_TOKEN_RULE =
  "a colour or spacing utility in a component on @slashsuite/core; put the token in core's tables";
const hasToken = (line: string): boolean =>
  SPACING.test(line) || new RegExp(COLOUR.source).test(line);

// The content width and side padding belong to `Container` alone; a component that wants them
// renders one instead of copying its classes.
const CONTENT_EDGE = /max-w-6xl|px-4 sm:px-6/;

// A font size in px does not grow with the reader's text size (the browser's setting, or the OS's
// through `<meta name="text-scale">`); a component sizes text in rem, or em relative to its parent.
const PX_TEXT = /(?<![\w-])(?:[a-z-]+:)*text-\[\d+(?:\.\d+)?px\]/;

// 16px is the baseline and 14px (`text-sm`) the one step down; nothing is smaller. An arbitrary size
// is read in rem or px (16px to the rem) and held to 0.875rem.
const TINY_TEXT = /(?<![\w-])(?:[a-z-]+:)*text-(?:xs|2xs)(?![\w-])/;
const ARBITRARY_TEXT = /(?<![\w-])(?:[a-z-]+:)*text-\[(\d+(?:\.\d+)?|\.\d+)(rem|px)\]/g;
const SMALL_TEXT_RULE = "text under 14px; text-sm (0.875rem) is the smallest size";
const hasSmallText = (line: string): boolean =>
  TINY_TEXT.test(line) ||
  [...line.matchAll(ARBITRARY_TEXT)].some(
    ([, size = "", unit]) => Number(size) * (unit === "px" ? 1 : 16) < 14,
  );

// A thin scrollbar is hard to grab with a mouse or a finger; a themed one keeps the native width.
const THIN_SCROLLBAR = /scrollbar-width:\s*thin/;

// The palette's names are the theme's: the purple ink is the accent in every theme, so docs prose
// that calls it violet is wrong in all but one. A value in backticks (`violet`) is code and passes.
// Both names while consumers move to @slashsuite: a package still named @hackcove/ui-react is the same library.
const UI_REACT = new Set(["@slashsuite/ui-react", "@hackcove/ui-react"]);
const CORE = "@slashsuite/core";

const VIOLET = /(?<![\w-])violet(?![\w-])/i;
const VIOLET_RULE = '"violet" in prose; the palette calls it accent';
/** The component docs (their words included) and any package README: prose a reader takes the palette's names from. */
const isDocsProse = (path: string, pkg: string): boolean =>
  path === "README.md" ||
  path.endsWith("/README.md") ||
  (UI_REACT.has(pkg) && path.startsWith("docs/"));
const outsideBackticks = (line: string): string => line.replace(/`[^`]*`/g, "``");

// The Storybook e2e proves behaviour; how a page looks is the visual shot's. A spec that measures
// boxes or reads styles is checking the look, so each such line names why it is about what a user
// can do (`// look-ok: <why>`, its own line only). Themes reach a spec through the one helper that
// picks the reference theme, so a spec does not walk the theme files itself.
const STORYBOOK = "@slashsuite/storybook";
const LOOK = /\bgetBoundingClientRect\b|\bgetComputedStyle\b|\bboundingBox\(/;
const THEME_FILES_IMPORT = /\bthemeFiles\b/;
const LOOK_OK = /\/\/.*\blook-ok:\s*\S/;
const THEME_HELPER = "e2e/reference-theme.ts";
const LOOK_RULE =
  "an e2e that measures or reads styles checks the look, which is the visual shot's; move it there, or say why a user needs it with `// look-ok: <why>`";
const THEME_FILES_RULE = "an e2e that uses themeFiles; take the theme from e2e/reference-theme.ts";

/** A look check or a theme walk in the Storybook e2e, unless the line says why. */
function e2eLookHits(line: string, file: FileKind): string[] {
  if (!file.storybookE2e || LOOK_OK.test(line)) return [];
  const hits: string[] = [];
  if (LOOK.test(line)) hits.push(LOOK_RULE);
  if (file.path !== THEME_HELPER && THEME_FILES_IMPORT.test(line)) hits.push(THEME_FILES_RULE);
  return hits;
}

const isTest = (path: string): boolean =>
  /\.test\.tsx?$/.test(path) ||
  path.endsWith(".stories.tsx") ||
  path.endsWith(".examples.tsx") ||
  path.startsWith("e2e/") ||
  path.startsWith("test/");

/** What the rules need to know about one file, worked out once. */
type FileKind = {
  path: string;
  /** TypeScript: every rule but the dash and "violet" reads only these. */
  code: boolean;
  test: boolean;
  component: boolean;
  /** The palette to hold a component's `.tsx` to; undefined when the palette rule does not apply. */
  palette: ReadonlySet<string> | undefined;
  /** One of core's token tables (`src/*.ts` in `@slashsuite/core`, not a test). */
  tables: boolean;
  /** A component that imports `@slashsuite/core`, which takes every token from there. */
  onCore: boolean;
  prose: boolean;
  /** A file under `apps/storybook/e2e`. */
  storybookE2e: boolean;
};

/** The rules that read every file: a dash, and "violet" in docs prose. */
function anyFileHits(line: string, file: FileKind): string[] {
  const hits: string[] = [];
  if (DASH.test(line)) hits.push(DASH_RULE);
  if (file.prose && VIOLET.test(outsideBackticks(line))) hits.push(VIOLET_RULE);
  return hits;
}

/** The palette, and a token written in a component that takes its tokens from core. */
function tokenHits(line: string, file: FileKind): string[] {
  const hits = file.palette === undefined ? [] : paletteHits(line, file.palette);
  if (file.onCore && hasToken(line)) hits.push(CORE_TOKEN_RULE);
  return hits;
}

/** A component's (or core table's) tokens and type size, then its layout. */
function componentHits(line: string, file: FileKind): string[] {
  const hits = tokenHits(line, file);
  if ((file.component || file.tables) && hasSmallText(line)) hits.push(SMALL_TEXT_RULE);
  return [...hits, ...layoutHits(line, file)];
}

/** A component's content edge, px text and scrollbar. */
function layoutHits(line: string, file: FileKind): string[] {
  const hits: string[] = [];
  if (file.component && file.path !== "src/Container.tsx" && CONTENT_EDGE.test(line))
    hits.push("the content width and side padding are Container's; render a Container");
  if (file.component && PX_TEXT.test(line))
    hits.push("a font size in px; use rem, so the text grows with the reader's text size");
  if (file.component && THIN_SCROLLBAR.test(line))
    hits.push("a thin scrollbar is hard to grab; keep the native width");
  return hits;
}

/** A TODO with no ticket ref and commented-out code. */
function commentHits(line: string): string[] {
  const hits: string[] = [];
  if (TODO_WITHOUT_REF.test(line)) hits.push("TODO/FIXME needs a ticket ref, e.g. TODO(#123)");
  if (CODE_IN_COMMENT.test(line)) hits.push("commented-out code; delete it (git keeps it)");
  return hits;
}

/** A fake clock anywhere, or a bare timer in a test or a component, unless the line is exempt. */
function timeHits(line: string, previous: string, file: FileKind): string[] {
  if (EXEMPT.test(line) || EXEMPT.test(previous)) return [];
  const timed = FAKE_CLOCK.test(line) || ((file.test || file.component) && BARE_TIMER.test(line));
  return timed ? [TIME_RULE] : [];
}

/** A file of the Storybook e2e, which the look rules hold. */
const isStorybookE2e = (path: string, pkg: string): boolean =>
  pkg === STORYBOOK && path.startsWith("e2e/");

/** Every message for one line, in the order the rules are listed above. */
function lineHits(line: string, previous: string, file: FileKind): string[] {
  const hits = anyFileHits(line, file);
  if (!file.code) return hits;
  return [
    ...hits,
    ...componentHits(line, file),
    ...commentHits(line),
    ...timeHits(line, previous, file),
    ...e2eLookHits(line, file),
  ];
}

/**
 * Each hit as `path:line: message`. `path` is relative to the package; `pkg` is its `name`.
 * `palette` is every utility `packages/ui-react/palette.json` lists, for `@slashsuite/ui-react` and
 * `@slashsuite/core`.
 */
export function slopRules(
  path: string,
  text: string,
  pkg: string,
  palette?: ReadonlySet<string>,
): string[] {
  const test = isTest(path);
  const component = UI_REACT.has(pkg) && path.startsWith("src/") && !test;
  const tables = pkg === CORE && path.startsWith("src/") && !test && path.endsWith(".ts");
  const file: FileKind = {
    path,
    code: /\.tsx?$/.test(path),
    test,
    component,
    tables,
    palette: (component && path.endsWith(".tsx")) || tables ? palette : undefined,
    onCore: component && IMPORTS_CORE.test(text),
    prose: isDocsProse(path, pkg),
    storybookE2e: isStorybookE2e(path, pkg),
  };
  const lines = text.split("\n");
  return lines.flatMap((line, i) =>
    lineHits(line, lines[i - 1] ?? "", file).map((message) => `${path}:${i + 1}: ${message}`),
  );
}
