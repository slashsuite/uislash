import { expect, test } from "@playwright/test";
import { referenceTheme } from "./reference-theme.js";

// The Gallery's headings are a full-width page, so the viewport sets the width of their Tabs row.
const story = `/iframe.html?id=overview-gallery-sections--headings&viewMode=story&globals=theme:${referenceTheme}`;

const WIDE = 800;
const HEIGHT = 800;
// Less than a chevron's 32px: the tabs fit the whole line, but not the line with a chevron on it.
const SPARE = 8;

for (const dir of ["ltr", "rtl"] as const) {
  test(`a Tabs row widened until its tabs fit drops its chevron and its fade (${dir})`, async ({
    page,
  }) => {
    const row = page.getByRole("navigation", { name: "Main" });
    // The chevrons are aria-hidden (the arrow keys already reach every tab), so they have no role to find.
    const start = page.getByTestId("tabs-more-start");
    const end = page.getByTestId("tabs-more-end");
    const around = await test.step("open the story wide: the row fits", async () => {
      await page.setViewportSize({ width: WIDE, height: HEIGHT });
      await page.goto(story);
      await page.evaluate((value) => document.documentElement.setAttribute("dir", value), dir);
      await expect(row).toBeVisible();
      await expect(end).toBeHidden();
      return WIDE - (await row.evaluate((el) => el.clientWidth));
    });
    const tabs = await test.step("narrow it: the end chevron shows", async () => {
      await page.setViewportSize({ width: 280, height: HEIGHT });
      await expect(end).toBeVisible();
      await expect(row).toHaveAttribute("data-more-end");
      return row.evaluate((el) => el.scrollWidth);
    });
    await test.step("one tab's edge past the line: the end chevron still shows", async () => {
      await page.setViewportSize({ width: around + tabs - SPARE, height: HEIGHT });
      await expect(row).toHaveJSProperty("clientWidth", tabs - SPARE - 32);
      await expect(end).toBeVisible();
    });
    await test.step("widen it until the tabs fit the line: no chevron and no fade", async () => {
      await page.setViewportSize({ width: around + tabs + SPARE, height: HEIGHT });
      await expect(end).toBeHidden();
      await expect(start).toBeHidden();
      await expect(row).not.toHaveAttribute("data-more");
      await expect(row).toHaveJSProperty("clientWidth", tabs + SPARE);
    });
  });
}
