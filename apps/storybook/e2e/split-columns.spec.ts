import { expect, test } from "@playwright/test";
import { allStories, recordStoryErrors, storyErrors, storyFinished } from "./axe-story.js";
import { referenceTheme } from "./reference-theme.js";

const url = (id: string) => `/iframe.html?id=${id}&viewMode=story&globals=theme:${referenceTheme}`;

// Observe both edges after layout, once the scroll has landed.
const edge = (element: Element, side: "top" | "bottom" | "left" | "right") =>
  new Promise<number>((resolve) => {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry) return;
      observer.disconnect();
      resolve(entry.boundingClientRect[side]);
    });
    observer.observe(element);
  });

test("the expanded navigation leaves room for a sticky side column", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(url("layout-sidecolumn--with-sidenav"));
  const rail = page.getByRole("complementary", { name: "Site" });
  await expect(rail.getByRole("button", { name: "Collapse navigation" })).toBeVisible();
  expect(await rail.evaluate((el) => el.clientWidth)).toBe(224);
  const main = page.getByRole("region", { name: "Conversation" });
  const aside = page.getByRole("complementary", { name: "Details" });
  expect(await main.evaluate((el) => el.clientWidth)).toBeGreaterThanOrEqual(640);
  expect(await aside.evaluate(edge, "left" as const)).toBeGreaterThan(
    await main.evaluate(edge, "right" as const),
  );
  await page.evaluate(() => window.scrollTo(0, 300));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  const bottom = await page.getByRole("banner").evaluate(edge, "bottom" as const);
  expect(await aside.evaluate(edge, "top" as const)).toBe(bottom);
});

for (const { id } of allStories.filter((story) =>
  /^(layout-appshell--(adaptive-|routes$)|(layout-sidecolumn|page-layouts-(detail|fullbleed|threecolumn)layout)--)/.test(
    story.id,
  ),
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

test("both inline panels stick below the header", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(url("page-layouts-threecolumnlayout--full-page"));
  const left = page.getByRole("complementary", { name: "Conversations" });
  const right = page.getByRole("complementary", { name: "Client" });
  await expect(left).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 300));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  const bottom = await page.getByRole("banner").evaluate(edge, "bottom" as const);
  expect(await left.evaluate(edge, "top" as const)).toBe(bottom);
  expect(await right.evaluate(edge, "top" as const)).toBe(bottom);
});
