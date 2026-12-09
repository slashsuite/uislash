import type { AxeSkip } from "./axe-skips.js";

/**
 * The colour contrast failures in the themes other than the reference (`axe-themes.spec.ts`), each
 * on the themes where it fails. `axe-skips.ts` holds the rules for an entry.
 */
function pending(story: string, themes: readonly string[] | "others"): AxeSkip {
  return {
    story,
    rule: "color-contrast",
    reason: "text under 4.5:1 in these themes, fix pending",
    themes,
  };
}

export const themeSkips: AxeSkip[] = [
  pending("data-table--row-tones", [
    "catppuccin-mocha",
    "slash-suite",
    "thriftloop",
    "thrifty-paper",
  ]),
  pending("feedback-bottomsheet--default", ["thriftloop", "thriftloop-dark"]),
  pending("feedback-bottomsheet--expanded", ["thriftloop", "thriftloop-dark"]),
  pending("feedback-bottomsheet--inline", ["thriftloop", "thriftloop-dark"]),
  pending("feedback-bottomsheet--scrolling-page", ["thriftloop", "thriftloop-dark"]),
  pending("forms-segmentedcontrol--with-counts", [
    "slash-suite",
    "thriftloop",
    "thriftloop-dark",
    "thrifty-paper",
  ]),
  pending("forms-switch--disabled", "others"),
  pending("forms-switch--do-disabled-reason", "others"),
  pending("forms-switch--dont-disabled-reason", "others"),
  pending("navigation-pagination--first-page", ["catppuccin-mocha"]),
  pending("navigation-pagination--last-page", ["catppuccin-mocha"]),
  pending("navigation-tabs--do-count", [
    "slash-suite",
    "thriftloop",
    "thriftloop-dark",
    "thrifty-paper",
  ]),
  pending("navigation-tabs--in-page-header", [
    "slash-suite",
    "thriftloop",
    "thriftloop-dark",
    "thrifty-paper",
  ]),
  pending("navigation-tabs--with-counts", [
    "slash-suite",
    "thriftloop",
    "thriftloop-dark",
    "thrifty-paper",
  ]),
  pending("overview-gallery-sections--choices", "others"),
  pending("overview-gallery-sections--navigation", [
    "slash-suite",
    "thriftloop",
    "thriftloop-dark",
    "thrifty-paper",
  ]),
  pending("overview-gallery-sections--tables", [
    "catppuccin-mocha",
    "slash-suite",
    "thriftloop",
    "thrifty-paper",
  ]),
  {
    story: "overview-palette--roles",
    rule: "color-contrast",
    reason: "the palette page shows every raw text colour as a swatch, on purpose",
    themes: "others",
  },
];
