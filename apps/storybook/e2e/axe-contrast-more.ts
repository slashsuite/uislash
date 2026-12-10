import { AxeBuilder } from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { axeSkips } from "./axe-skips.js";
import { referenceTheme } from "./reference-theme.js";

/**
 * The high-contrast pass both axe specs run in each theme they check. Every theme has a
 * `@media (prefers-contrast: more)` block that promises text at 7:1, so with the media set to
 * `more` in the page, axe's `color-contrast-enhanced` rule (WCAG AAA: 7:1 for text, 4.5:1 for large
 * text) runs, and nothing else: AA is weaker on the same nodes. The media is reset after, so the
 * page is back as it was for the next step.
 *
 * The caller turns CSS transitions off first, so the block's colours apply at once.
 */

/** The high-contrast skips for one story in one theme (`contrast: "more"` in `axe-skips.ts`). */
function moreSkipsFor(id: string, theme: string) {
  return axeSkips.filter(
    (skip) =>
      skip.contrast === "more" &&
      (skip.themes === undefined ||
        (skip.themes === "others" ? theme !== referenceTheme : skip.themes.includes(theme))) &&
      (skip.story === id || skip.story === "*"),
  );
}

/** Sets `prefers-contrast: more`, runs the AAA rule, softly checks it against the skips, resets. */
export async function checkContrastMore(page: Page, id: string, theme: string): Promise<void> {
  await test.step(`${theme}, prefers-contrast: more`, async () => {
    await page.emulateMedia({ contrast: "more" });
    try {
      const { violations } = await new AxeBuilder({ page })
        .withRules(["color-contrast-enhanced"])
        .analyze();
      const skips = moreSkipsFor(id, theme);
      const found = violations.map((violation) => ({
        rule: violation.id,
        targets: violation.nodes.map((node) => node.target.join(" ")),
      }));
      expect
        .soft(
          found.filter((v) => !skips.some((skip) => skip.rule === v.rule)),
          `${theme} under prefers-contrast: more`,
        )
        .toEqual([]);
      const stale = skips
        .filter((skip) => skip.story === id)
        .filter((skip) => !found.some((v) => v.rule === skip.rule))
        .map((skip) => skip.rule);
      expect.soft(stale, `high-contrast skips that no longer fail in ${theme}`).toEqual([]);
    } finally {
      await page.emulateMedia({ contrast: null });
    }
  });
}
