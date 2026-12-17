import { expect, test } from "@playwright/test";
import { fits, links, stories, visit } from "./adaptive.js";
for (const story of stories) {
  test(`${story} phone Menu is the only navigation`, async ({ page }) => {
    await visit(page, story);
    await expect(page.getByRole("complementary", { name: "Site" })).toHaveCount(0);
    await fits(page);
    await links(page, false);
    await page.getByRole("button", { name: "Menu", exact: true }).click();
    await links(page, true);
    await fits(page);
  });
}
for (const story of [
  "adaptive-local",
  "adaptive-xs-xs",
  "adaptive-xs-sm",
  "adaptive-sm-xs",
  "adaptive-sm-sm",
]) {
  test(`${story} folds folders behind its summary`, async ({ page }) => {
    await visit(page, story);
    const folders = page.getByRole("link", { name: "All quotes" });
    await expect(folders).toBeHidden();
    await page.getByText("Folders", { exact: true }).click();
    await expect(folders).toBeVisible();
    await fits(page);
  });
}
