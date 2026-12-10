import { AxeBuilder } from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import {
  checkedStories,
  finishedCount,
  recordStoryErrors,
  storyErrors,
  storyFinished,
  switchTheme,
  NO_TRANSITIONS,
} from "./axe-story.js";
import { checkContrastMore } from "./axe-contrast-more.js";
import { axeSkips } from "./axe-skips.js";
import { otherThemes, referenceTheme } from "./reference-theme.js";

/**
 * Axe's colour contrast rule, and no other, on every story `axe.spec.ts` checks, in every theme but
 * the reference. A theme remaps the colours and nothing else, so the other rules give the same answer
 * in every theme and run once, in the reference. One page load per story, in the reference theme;
 * each other theme is then switched in the page through the theme global, the way the toolbar does. After its AA check, each step also runs the AAA pass under `prefers-contrast: more` (`axe-contrast-more.ts`). One step per theme, each checked softly, so a failure in one theme does not hide the rest.
 */

/** The themed skips for one story in one theme. */
function skipsFor(id: string, theme: string) {
  return axeSkips.filter(
    (skip) =>
      skip.contrast === undefined &&
      skip.themes !== undefined &&
      (skip.themes === "others" || skip.themes.includes(theme)) &&
      (skip.story === id || skip.story === "*"),
  );
}

/**
 * Switches the story in the page to `theme` and waits for its rerender: the previous render must be
 * done first (a rerender asked for while one is pending only queues), then a new `storyFinished`
 * and the theme on the document. A switch that never lands times out and fails the step.
 */
async function showTheme(page: Page, theme: string): Promise<void> {
  await page.waitForFunction(storyFinished);
  const finished = await page.evaluate(finishedCount);
  await page.evaluate(switchTheme, theme);
  await page.waitForFunction(
    ([before, name]) =>
      Number(Reflect.get(globalThis, "axeStoriesFinished")) > before &&
      document.documentElement.dataset["theme"] === name,
    [finished, theme] as const,
  );
}

/** One theme's step: switch, then axe's colour contrast rule, filtered by that theme's skips. */
async function checkTheme(page: Page, id: string, theme: string): Promise<void> {
  const errorsBefore = (await page.evaluate(storyErrors)).length;
  await showTheme(page, theme);
  expect
    .soft((await page.evaluate(storyErrors)).slice(errorsBefore), `story threw in ${theme}`)
    .toEqual([]);
  const { violations } = await new AxeBuilder({ page }).withRules(["color-contrast"]).analyze();
  const skips = skipsFor(id, theme);
  const found = violations.map((violation) => ({
    rule: violation.id,
    targets: violation.nodes.map((node) => node.target.join(" ")),
  }));
  expect
    .soft(
      found.filter((v) => !skips.some((skip) => skip.rule === v.rule)),
      theme,
    )
    .toEqual([]);
  const stale = skips
    .filter((skip) => skip.story === id && skip.fonts !== true)
    .filter((skip) => !found.some((v) => v.rule === skip.rule))
    .map((skip) => skip.rule);
  expect.soft(stale, `skips whose rule no longer fails in ${theme}`).toEqual([]);
  await checkContrastMore(page, id, theme);
}

for (const { id } of checkedStories) {
  test(`axe colour contrast in other themes: ${id}`, async ({ page }) => {
    await page.addInitScript(recordStoryErrors);
    await page.goto(`/iframe.html?id=${id}&viewMode=story&globals=theme:${referenceTheme}`);
    await page.waitForFunction(storyFinished);
    expect(await page.evaluate(storyErrors), "story threw").toEqual([]);
    // A theme switch starts a colour transition on every element that has one, and the preview
    // waits up to five seconds for them before it reports the rerender finished. With transitions
    // off, each theme's colours apply at once, which is the state a transition ends in anyway.
    await page.addStyleTag({ content: NO_TRANSITIONS });
    // One theme after another, in order: each step switches the same page.
    await otherThemes.reduce(
      (previous, theme) => previous.then(() => test.step(theme, () => checkTheme(page, id, theme))),
      Promise.resolve(),
    );
  });
}
