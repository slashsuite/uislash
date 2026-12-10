import type { AxeSkip } from "./axe-skips.js";

/**
 * The colour contrast failures in the themes other than the reference (`axe-themes.spec.ts`), each
 * on the themes where it fails. `axe-skips.ts` holds the rules for an entry.
 */
const inactive =
  "a disabled switch's label is washed out on purpose; WCAG does not hold an inactive control to a contrast bar";

function exempt(story: string, reason: string): AxeSkip {
  return { story, rule: "color-contrast", reason, themes: "others" };
}

export const themeSkips: AxeSkip[] = [
  exempt("forms-switch--disabled", inactive),
  exempt("forms-switch--do-disabled-reason", inactive),
  exempt("forms-switch--dont-disabled-reason", inactive),
  exempt(
    "overview-gallery-sections--choices",
    "the Large, disabled switch's label is washed out on purpose; WCAG does not hold an inactive control to a contrast bar",
  ),
  {
    story: "overview-palette--roles",
    rule: "color-contrast",
    reason: "the palette page shows every raw text colour as a swatch, on purpose",
    themes: "others",
  },
];
