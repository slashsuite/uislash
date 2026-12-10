import type { AxeSkip } from "./axe-skips.js";

/**
 * The AAA colour contrast failures under `prefers-contrast: more` (`axe-contrast-more.ts`), each on
 * the themes where it fails. `axe-skips.ts` holds the rules for an entry.
 */
function pending(story: string, themes?: readonly string[] | "others"): AxeSkip {
  return {
    story,
    rule: "color-contrast-enhanced",
    reason: "text under 7:1 with prefers-contrast: more, fix pending",
    contrast: "more",
    ...(themes === undefined ? {} : { themes }),
  };
}

export const contrastMoreSkips: AxeSkip[] = [
  pending("feedback-bottomsheet--default", ["thriftloop", "thriftloop-dark", "thrifty-paper"]),
  pending("feedback-bottomsheet--expanded", ["thriftloop", "thriftloop-dark", "thrifty-paper"]),
  pending("feedback-bottomsheet--inline", ["thriftloop", "thriftloop-dark", "thrifty-paper"]),
  pending("feedback-bottomsheet--scrolling-page", [
    "thriftloop",
    "thriftloop-dark",
    "thrifty-paper",
  ]),
  pending("forms-switch--busy", ["catppuccin-latte", "slash-suite", "thriftloop"]),
  pending("navigation-pagination--first-page", [
    "catppuccin-latte",
    "catppuccin-mocha",
    "slash-suite-dark",
  ]),
  pending("navigation-pagination--last-page", [
    "catppuccin-latte",
    "catppuccin-mocha",
    "slash-suite-dark",
  ]),
  pending("overview-gallery-sections--choices", ["catppuccin-latte", "slash-suite", "thriftloop"]),
  pending("overview-palette--roles"),
];
