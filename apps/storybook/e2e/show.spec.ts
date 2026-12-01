import { expect, test, type Page } from "@playwright/test";

const storyUrl = (id: string) => `/iframe.html?id=${id}&viewMode=story&globals=theme:default`;

const builds = async (page: Page, width: number) => {
  await page.setViewportSize({ width, height: 800 });
  await page.goto(storyUrl("layout-show--default"));
  return {
    table: page.getByRole("table", { name: "Builds" }),
    rows: page.getByRole("list", { name: "Builds" }),
  };
};

for (const width of [768, 1280]) {
  test(`at ${width}px the builds table shows from sm and the rows are hidden`, async ({ page }) => {
    const { table, rows } = await test.step(`open the story at ${width}px`, async () =>
      builds(page, width));
    await test.step("the table shows and the rows are hidden", async () => {
      await expect(table).toBeVisible();
      await expect(rows).toBeHidden();
    });
  });
}
