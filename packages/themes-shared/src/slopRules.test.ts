import { describe, expect, it } from "vitest";
import { slopRules } from "../../../scripts/slopRules";

// This file is linted by the same rules, so the flagged words are built, never written whole.
const w = (...parts: string[]): string => parts.join("");
const fake = w("vi.use", "FakeTimers();");
const timeout = w("set", "Timeout(");
const interval = w("set", "Interval(");
const todo = w("TO", "DO");
const ui = "@slashsuite/ui-react";
// Built from code points, so this file carries neither dash.
const em = String.fromCodePoint(0x2014);
const en = String.fromCodePoint(0x2013);
const dash = (path: string): string =>
  `${path}:1: em or en dash; rewrite with a full stop, comma, colon or brackets (a range is "to")`;

describe("slopRules: nothing time dependent", () => {
  it("fails a test file that uses fake timers", () => {
    expect(slopRules("src/CopyButton.test.tsx", `beforeEach(() => ${fake});`, ui)).toEqual([
      expect.stringMatching(/^src\/CopyButton\.test\.tsx:1: time dependent/),
    ]);
  });

  it("fails the async and Playwright clocks, and a fake clock in a harness that is not a test", () => {
    expect(
      slopRules("src/a.test.ts", w("await vi.advance", "TimersByTimeAsync(2000);"), "x"),
    ).toHaveLength(1);
    expect(slopRules("src/a.test.ts", w("vi.setSystem", "Time(0);"), "x")).toHaveLength(1);
    expect(slopRules("e2e/a.spec.ts", w("await page.clock.", "install();"), "x")).toHaveLength(1);
    expect(slopRules("e2e/a.spec.ts", w("await page.clock.", "runFor(2000);"), "x")).toHaveLength(
      1,
    );
    expect(slopRules("src/dom.harness.ts", fake, ui)).toHaveLength(1);
  });

  it("fails advancing, running or waiting on a clock in a test or an e2e spec", () => {
    for (const call of [
      w("advance", "TimersByTime(2000)"),
      w("runAll", "Timers()"),
      w("runOnlyPending", "Timers()"),
    ])
      expect(slopRules("src/a.test.ts", `vi.${call};`, "x")).toHaveLength(1);
    expect(slopRules("e2e/a.spec.ts", w("await page.waitFor", "Timeout(60);"), "x")).toHaveLength(
      1,
    );
  });

  it("fails a story that drives itself with a timer", () => {
    expect(slopRules("src/Switch.stories.tsx", `${timeout}() => land(), 1000);`, "x")).toHaveLength(
      1,
    );
    expect(slopRules("src/Switch.stories.tsx", `window.${interval}tick, 10);`, "x")).toHaveLength(
      1,
    );
    expect(
      slopRules("docs/examples/Switch.examples.tsx", `${timeout}() => land(), 1000);`, ui),
    ).toHaveLength(1);
  });

  it("fails a component with a timer, but not a non-component file or another package's source", () => {
    expect(slopRules("src/CopyButton.tsx", `const t = ${timeout}reset, 2000);`, ui)).toHaveLength(
      1,
    );
    expect(
      slopRules("src/CopyButton.tsx", `const t = ${timeout}reset, 2000);`, "@slashsuite/storybook"),
    ).toEqual([]);
  });

  it("fails a timer in a helper under test/, and keeps the other rules on an exempt line", () => {
    expect(slopRules("test/helper.ts", `${timeout}f, 1);`, "x")).toHaveLength(1);
    expect(slopRules("e2e/a.spec.ts", w("set", "Timeout (f, 1);"), "x")).toHaveLength(1);
    const why = w("// time-", "dependent: polls");
    expect(slopRules("src/a.test.ts", `${why}\n// ${todo} tidy`, "x")).toEqual([
      expect.stringMatching(/^src\/a\.test\.ts:2: .* needs a ticket ref/),
    ]);
  });

  it("passes a timer with a time-dependent reason on its line or the line above", () => {
    const why = w("// time-", "dependent: the server polls every minute");
    expect(slopRules("e2e/a.spec.ts", `${timeout}f, 1); ${why}`, "x")).toEqual([]);
    expect(slopRules("e2e/a.spec.ts", `${why}\n${timeout}f, 1);`, "x")).toEqual([]);
    // Two lines down is not covered, and a reason is required.
    expect(slopRules("e2e/a.spec.ts", `${why}\n\n${timeout}f, 1);`, "x")).toHaveLength(1);
    expect(
      slopRules("e2e/a.spec.ts", w(`${timeout}f, 1); // time-`, "dependent:"), "x"),
    ).toHaveLength(1);
  });
});

describe("slopRules: the rules from before", () => {
  it("fails a note with no ticket ref and passes one with a ref", () => {
    expect(slopRules("src/a.ts", `// ${todo} tidy`, "x")).toEqual([
      expect.stringMatching(/^src\/a\.ts:1: .* needs a ticket ref/),
    ]);
    expect(slopRules("src/a.ts", `// ${todo}(#123) tidy`, "x")).toEqual([]);
  });

  it("fails commented-out code and passes prose", () => {
    expect(slopRules("src/a.ts", "// const x = 1;", "x")).toEqual([
      "src/a.ts:1: commented-out code; delete it (git keeps it)",
    ]);
    expect(slopRules("src/a.ts", "// return early when empty", "x")).toEqual([]);
  });
});

describe("slopRules: no em or en dash, in any file", () => {
  it("fails a line with an em dash", () => {
    expect(slopRules("src/pages/terms.astro", `<title>Terms ${em} Hack Cove</title>`, "x")).toEqual(
      [dash("src/pages/terms.astro")],
    );
  });

  it("fails a line with an en dash, in CSS and in a TypeScript comment", () => {
    expect(slopRules("mocha.css", `/* 0${en}100 */`, "x")).toEqual([dash("mocha.css")]);
    expect(slopRules("src/a.ts", `/** held to 0${en}100 */`, "x")).toEqual([dash("src/a.ts")]);
  });

  it("passes a clean line", () => {
    expect(slopRules("src/pages/terms.astro", "<title>Terms · Hack Cove</title>", "x")).toEqual([]);
    expect(slopRules("README.md", "Held to 0 to 100: a range is written with to.", "x")).toEqual(
      [],
    );
  });

  it("runs the TypeScript rules on TypeScript only", () => {
    expect(slopRules("README.md", "// const x = 1;", "x")).toEqual([]);
    expect(slopRules("src/a.css", `/* ${todo} later */`, "x")).toEqual([]);
  });
});

describe("slopRules: docs prose calls the purple the accent", () => {
  const word = w("vio", "let");
  const hit = (path: string) => `${path}:1: "${word}" in prose; the palette calls it accent`;

  it("fails the word in the component docs and in a README", () => {
    const page = "docs/components/card.ts";
    expect(slopRules(page, `"outlines it in ${word}"`, "@slashsuite/ui-react")).toEqual([
      hit(page),
    ]);
    expect(slopRules("README.md", `a ${word} fill`, "x")).toEqual([hit("README.md")]);
  });

  it("passes it as a value in backticks, in a utility, and in a component file", () => {
    const page = "docs/components/card.ts";
    expect(slopRules(page, `"the \`${word}\` tone"`, "@slashsuite/ui-react")).toEqual([]);
    expect(slopRules("README.md", `\`bg-${word}-600\` is remapped`, "x")).toEqual([]);
    expect(slopRules("src/Card.tsx", `// a ${word} ring`, ui)).toEqual([]);
  });
});

describe("slopRules: a component uses only the palette's colour utilities", () => {
  const palette = new Set(["bg-white", "text-slate-900", "hover:bg-slate-50"]);

  it("fails a colour utility outside palette.json in a component file", () => {
    expect(slopRules("src/Pill.tsx", `const c = "bg-white text-pink-500";`, ui, palette)).toEqual([
      "src/Pill.tsx:1: text-pink-500 is not in palette.json; a new colour is a palette change",
    ]);
  });

  it("fails a palette utility behind an arbitrary variant, which no theme remaps", () => {
    expect(slopRules("src/Pill.tsx", `"[&>svg]:text-slate-900"`, ui, palette)).toEqual([
      "src/Pill.tsx:1: [&>svg]:text-slate-900 sits behind an arbitrary variant, which no theme remaps",
    ]);
  });

  it("passes the palette's utilities, with the variants it lists", () => {
    expect(
      slopRules("src/Pill.tsx", `"bg-white hover:bg-slate-50 text-slate-900"`, ui, palette),
    ).toEqual([]);
  });

  it("reads only a ui-react component: not a test, not another package", () => {
    const line = `"text-pink-500"`;
    expect(slopRules("src/Pill.test.tsx", line, ui, palette)).toEqual([]);
    expect(slopRules("src/Pill.tsx", line, "@slashsuite/other", palette)).toEqual([]);
    expect(slopRules("src/Pill.tsx", line, ui)).toEqual([]);
  });
});

describe("slopRules: core holds the tokens", () => {
  const palette = new Set(["bg-white", "text-slate-900"]);
  const core = "@slashsuite/core";
  const onCore = 'import { BUTTON_BOX } from "@slashsuite/core";';
  const rule =
    "a colour or spacing utility in a component on @slashsuite/core; put the token in core's tables";

  it("fails a colour or spacing utility in a component that imports core", () => {
    expect(slopRules("src/Button.tsx", `${onCore}\nconst c = "gap-2";`, ui, palette)).toEqual([
      `src/Button.tsx:2: ${rule}`,
    ]);
    expect(slopRules("src/Button.tsx", `${onCore}\n"md:px-4"`, ui, palette)).toEqual([
      `src/Button.tsx:2: ${rule}`,
    ]);
    expect(slopRules("src/Button.tsx", `${onCore}\n"bg-white"`, ui, palette)).toEqual([
      `src/Button.tsx:2: ${rule}`,
    ]);
  });

  it("passes the same utility in a component that does not import core, and other classes", () => {
    expect(slopRules("src/Card.tsx", `"gap-2 bg-white"`, ui, palette)).toEqual([]);
    expect(slopRules("src/Button.tsx", `${onCore}\n"cursor-pointer sr-only"`, ui)).toEqual([]);
  });

  it("holds core's token tables to the palette, and not its tests", () => {
    expect(slopRules("src/button.ts", `"bg-white text-pink-500"`, core, palette)).toEqual([
      "src/button.ts:1: text-pink-500 is not in palette.json; a new colour is a palette change",
    ]);
    expect(slopRules("src/button.test.ts", `"text-pink-500"`, core, palette)).toEqual([]);
  });
});

describe("slopRules: a component's classes", () => {
  it("fails the content width or side padding outside Container, and passes it in Container", () => {
    expect(slopRules("src/Hero.tsx", `"mx-auto max-w-6xl"`, ui)).toEqual([
      "src/Hero.tsx:1: the content width and side padding are Container's; render a Container",
    ]);
    expect(slopRules("src/Hero.tsx", `"px-4 sm:px-6"`, ui)).toHaveLength(1);
    expect(slopRules("src/Container.tsx", `"max-w-6xl px-4 sm:px-6"`, ui)).toEqual([]);
  });

  it("fails a font size in px, and passes rem and em", () => {
    expect(slopRules("src/Pill.tsx", `"text-[18px]"`, ui)).toEqual([
      "src/Pill.tsx:1: a font size in px; use rem, so the text grows with the reader's text size",
    ]);
    expect(slopRules("src/Pill.tsx", `"sm:text-[16.5px]"`, ui)).toHaveLength(1);
    expect(slopRules("src/Pill.tsx", `"text-[0.875rem] text-[0.9em] w-[11px]"`, ui)).toEqual([]);
    expect(slopRules("src/Pill.test.tsx", `"text-[18px]"`, ui)).toEqual([]);
  });

  it("fails text under 14px in a component or core's tables, and passes 14px and up", () => {
    const small = "text under 14px; text-sm (0.875rem) is the smallest size";
    const core = "@slashsuite/core";
    // The Pill's `sm` step before 0.16.
    expect(
      slopRules(
        "src/Pill.tsx",
        `const TEXT: Record<Size, string> = { sm: "text-[0.6875rem]", md: "text-xs", lg: "text-sm" };`,
        ui,
      ),
    ).toEqual([`src/Pill.tsx:1: ${small}`]);
    expect(slopRules("src/TextLink.tsx", `"text-xs/4"`, ui)).toHaveLength(1);
    expect(slopRules("src/Input.tsx", `"md:text-xs"`, ui)).toHaveLength(1);
    expect(slopRules("src/Badge.tsx", `"text-2xs"`, ui)).toHaveLength(1);
    expect(slopRules("src/Code.tsx", `"text-[.78125rem]"`, ui)).toHaveLength(1);
    expect(slopRules("src/Pill.tsx", `"text-[13px]"`, ui)).toEqual([
      `src/Pill.tsx:1: ${small}`,
      "src/Pill.tsx:1: a font size in px; use rem, so the text grows with the reader's text size",
    ]);
    expect(slopRules("src/button.ts", `"px-1 text-[0.625rem]/[1.4]"`, core)).toEqual([
      `src/button.ts:1: ${small}`,
    ]);
    expect(
      slopRules(
        "src/Pill.tsx",
        `"text-sm text-sm/5 text-[0.875rem] text-[1rem] text-[0.9em] text-xs-x"`,
        ui,
      ),
    ).toEqual([]);
    expect(slopRules("src/Pill.test.tsx", `"text-xs"`, ui)).toEqual([]);
    expect(slopRules("src/button.test.ts", `"text-xs"`, core)).toEqual([]);
    expect(slopRules("src/Pill.tsx", `"text-xs"`, "@slashsuite/other")).toEqual([]);
  });

  it("fails a thin scrollbar", () => {
    expect(slopRules("src/cx.ts", `"[scrollbar-width:thin]"`, ui)).toEqual([
      "src/cx.ts:1: a thin scrollbar is hard to grab; keep the native width",
    ]);
    expect(slopRules("src/Tabs.tsx", `"[scrollbar-width:none]"`, ui)).toEqual([]);
  });
});

describe("slopRules: the Storybook e2e leaves the look to the visual shot", () => {
  const sb = "@slashsuite/storybook";
  const style = "const c = await el.evaluate((n) => getComputedStyle(n).color);";
  const look = "an e2e that measures or reads styles checks the look";

  it("refuses getComputedStyle, getBoundingClientRect and boundingBox( with no look-ok", () => {
    expect(slopRules("e2e/a.spec.ts", style, sb)).toEqual([
      expect.stringContaining(`e2e/a.spec.ts:1: ${look}`),
    ]);
    expect(slopRules("e2e/a.spec.ts", "el.getBoundingClientRect();", sb)).toHaveLength(1);
    expect(slopRules("e2e/a.spec.ts", "await card.boundingBox();", sb)).toHaveLength(1);
  });

  it("allows the line with a look-ok reason, and only that line", () => {
    expect(slopRules("e2e/a.spec.ts", `${style} // look-ok: x`, sb)).toEqual([]);
    expect(slopRules("e2e/a.spec.ts", `// look-ok: x\n${style}`, sb)).toHaveLength(1);
    expect(slopRules("e2e/a.spec.ts", `${style} // look-ok:`, sb)).toHaveLength(1);
  });

  it("refuses themeFiles in a spec, an import split over lines included, and allows it in reference-theme.ts", () => {
    const line = 'import { themeFiles } from "@slashsuite/themes-shared/files";';
    expect(slopRules("e2e/a.spec.ts", line, sb)).toEqual([
      "e2e/a.spec.ts:1: an e2e that uses themeFiles; take the theme from e2e/reference-theme.ts",
    ]);
    expect(slopRules("e2e/reference-theme.ts", line, sb)).toEqual([]);
    const split = 'import {\n  themeFiles,\n  themeIds,\n} from "@slashsuite/themes-shared/files";';
    expect(slopRules("e2e/a.spec.ts", split, sb)).toEqual([
      expect.stringContaining("e2e/a.spec.ts:2: an e2e that uses themeFiles"),
    ]);
  });

  it("does not touch the same line outside apps/storybook/e2e", () => {
    const line = 'import { themeFiles } from "@slashsuite/themes-shared/files";';
    expect(slopRules("src/Overview.tsx", style, sb)).toEqual([]);
    expect(slopRules("src/Overview.tsx", line, sb)).toEqual([]);
    expect(slopRules("e2e/a.spec.ts", style, "@slashsuite/hack-cove-site")).toEqual([]);
    expect(slopRules("e2e/a.spec.ts", line, "x")).toEqual([]);
  });
});

describe("slopRules: both npm scopes name the component package", () => {
  it("applies the docs-prose rule under @hackcove/ui-react and under @slashsuite/ui-react", () => {
    for (const name of ["@hackcove/ui-react", "@slashsuite/ui-react"]) {
      expect(slopRules("docs/a.md", "The violet ink is the accent.", name)).toHaveLength(1);
    }
  });
});
