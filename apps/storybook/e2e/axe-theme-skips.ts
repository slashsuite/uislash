import type { AxeSkip } from "./axe-skips.js";

export const inactive =
  "a disabled switch's label is washed out on purpose; WCAG does not hold an inactive control to a contrast bar";

function exempt(story: string, reason: string): AxeSkip {
  return { story, rule: "color-contrast", reason, themes: "others" };
}

/** The reason for the Choices gallery, whose Large, disabled switch is washed out. */
export const choicesInactive =
  "the Large, disabled switch's label is washed out on purpose; WCAG does not hold an inactive control to a contrast bar";

/**
 * The colour contrast exemptions and failures in the themes other than the reference
 * (`axe-themes.spec.ts`), each on the themes where it applies. `axe-skips.ts` holds the rules for an entry.
 */

export const themeSkips: AxeSkip[] = [
  exempt("forms-switch--disabled", inactive),
  exempt("forms-switch--do-disabled-reason", inactive),
  exempt("forms-switch--dont-disabled-reason", inactive),
  exempt("overview-gallery-sections--choices", choicesInactive),
  {
    story: "overview-palette--roles",
    rule: "color-contrast",
    reason: "the palette page shows every raw text colour as a swatch, on purpose",
    themes: "others",
  },
];
