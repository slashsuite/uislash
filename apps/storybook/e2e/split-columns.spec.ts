import { expect, test } from "@playwright/test";
import { allStories, recordStoryErrors, storyErrors, storyFinished } from "./axe-story.js";
import { referenceTheme } from "./reference-theme.js";

const url = (id: string) => `/iframe.html?id=${id}&viewMode=story&globals=theme:${referenceTheme}`;

test("the expanded navigation leaves room for a sticky side column", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(url("layout-sidecolumn--with-sidenav"));
  const rail = page.getByRole("complementary", { name: "Site" });
  await expect(rail.getByRole("button", { name: "Collapse navigation" })).toBeVisible();
  expect(await rail.evaluate((el) => el.clientWidth)).toBe(224);
  const main = page.getByRole("region", { name: "Conversation" });
  const aside = page.getByRole("complementary", { name: "Details" });
  expect(await main.evaluate((el) => el.clientWidth)).toBeGreaterThanOrEqual(640);
  await page.evaluate(() => window.scrollTo(0, 300));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  const bottom = await page.getByRole("banner").evaluate((el) => el.getBoundingClientRect().bottom);
  await expect.poll(() => aside.evaluate((el) => el.getBoundingClientRect().top)).toBe(bottom);
});

for (const { id } of allStories.filter(({ id }) =>
  /^(layout-sidecolumn|page-layouts-(detail|fullbleed)layout)--/.test(id),
)) {
  test(`200% zoom at 1280 by 720 fits without horizontal scrolling: ${id}`, async ({ page }) => {
    await page.setViewportSize({ width: 640, height: 360 });
    await page.addInitScript(recordStoryErrors);
    await page.goto(url(id));
    await page.waitForFunction(storyFinished);
    expect(await page.evaluate(storyErrors)).toEqual([]);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      ),
    ).toBeLessThanOrEqual(0);
  });
}
