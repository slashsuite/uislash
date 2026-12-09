import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import {
  allStories,
  checkedStories,
  excludedStories,
  recordStoryErrors,
  storyErrors,
  storyFinished,
} from "./axe-story.js";
import { visualSkipped } from "../scripts/visual-shots.js";
import { axeSkips } from "./axe-skips.js";
import { otherThemes, referenceTheme } from "./reference-theme.js";

/**
 * Axe on every story, once, in the reference theme. The rule set is WCAG 2.0, 2.1 and 2.2 A and AA,
 * and nothing else: a story's iframe is a fragment of a page, so the best-practice rules about a
 * whole page (`region`, `landmark-one-main`, `page-has-heading-one`) do not apply to it.
 */
const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const all = allStories;
const excluded = excludedStories;
const checked = checkedStories;

test("axe leaves out only the one-page Overviews and the All themes stories", () => {
  expect(excluded.toSorted()).toEqual(
    [
      ...visualSkipped,
      ...all
        .filter((story) => story.id.startsWith("overview-all-themes-sections--"))
        .map((s) => s.id),
    ].toSorted(),
  );
});

test("every axe skip names a story in the index and a reason", () => {
  // Against the checked stories: a skip on a left-out story would never run its stale check.
  const ids = new Set(checked.map((story) => story.id));
  for (const skip of axeSkips) {
    expect(skip.story === "*" || ids.has(skip.story), `${skip.story} is not a story`).toBe(true);
    expect(skip.reason.trim(), `${skip.story} ${skip.rule}`).not.toBe("");
  }
});

/** Each theme id a themed skip names, with its story; `"others"` names none. */
const themedSkips = axeSkips.flatMap((skip) => (skip.themes === undefined ? [] : [skip]));
const namedThemes = themedSkips.flatMap((skip) =>
  Array.isArray(skip.themes) ? skip.themes.map((theme) => `${skip.story} ${theme}`) : [],
);

test("every themed axe skip names colour contrast and themes other than the reference", () => {
  expect(themedSkips.filter((skip) => skip.rule !== "color-contrast")).toEqual([]);
  expect(themedSkips.filter((skip) => skip.themes?.length === 0)).toEqual([]);
  expect(
    namedThemes.filter((named) => !otherThemes.includes(named.split(" ")[1] ?? "")),
    "not a theme other than the reference",
  ).toEqual([]);
});

for (const { id } of checked) {
  test(`axe: ${id}`, async ({ page }) => {
    await page.addInitScript(recordStoryErrors);
    await page.goto(`/iframe.html?id=${id}&viewMode=story&globals=theme:${referenceTheme}`);
    await page.waitForFunction(storyFinished);
    expect(await page.evaluate(storyErrors), "story threw").toEqual([]);
    const { violations } = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
    const skips = axeSkips.filter(
      (skip) => skip.themes === undefined && (skip.story === id || skip.story === "*"),
    );
    const found = violations.map((violation) => ({
      rule: violation.id,
      targets: violation.nodes.map((node) => node.target.join(" ")),
    }));
    expect(found.filter((v) => !skips.some((skip) => skip.rule === v.rule))).toEqual([]);
    const stale = skips
      .filter((skip) => skip.story === id && skip.fonts !== true)
      .filter((skip) => !found.some((v) => v.rule === skip.rule))
      .map((skip) => skip.rule);
    expect(stale, "skips whose rule no longer fails here").toEqual([]);
  });
}
