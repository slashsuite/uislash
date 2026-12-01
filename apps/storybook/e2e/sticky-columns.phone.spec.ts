import { expect, test } from "@playwright/test";
import { referenceTheme } from "./reference-theme.js";

const storyUrl = (id: string) =>
  `/iframe.html?id=${id}&viewMode=story&globals=theme:${referenceTheme}`;

for (const [id, what] of [
  ["page-layouts-sidebarlayout--tall-rail", "rail"],
  ["page-layouts-sidebarlayout--with-detail", "rail and aside"],
  ["page-layouts-detaillayout--sticky-aside", "aside"],
] as const) {
  test(`${id} with the ${what}: the page does not scroll sideways`, async ({ page }) => {
    await test.step("open the story", async () => {
      await page.goto(storyUrl(id));
      await page.getByRole("heading", { level: 1 }).waitFor();
    });
    await test.step("the page does not scroll sideways", async () => {
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
        "no sideways overflow",
      ).toBe(true);
    });
  });
}

test("the folded rail's summary names the current link", async ({ page }) => {
  await test.step("open the story", async () => {
    await page.goto(storyUrl("page-layouts-sidebarlayout--current-low"));
  });
  await test.step("the summary names the current link", async () => {
    // The summary is the disclosure's own label, found by the text it shows.
    await expect(
      page.getByRole("complementary").getByText("All sections: Section 45", { exact: true }),
    ).toBeVisible();
  });
});
