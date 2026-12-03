import { expect, test, type Page } from "@playwright/test";
import { referenceTheme } from "./reference-theme.js";

/**
 * `subnavPlacement="row"`: from the row step (1440px) the subnav sits in the header's one row after
 * the nav, so the header is one row tall (its height is the visual check's); from `md` to the step it
 * is the second row, as placed below. When the tools do not fit their row they fold into the Menu and
 * the subnav stays.
 */
const open = async (page: Page, id: string, width: number) => {
  await page.setViewportSize({ width, height: 900 });
  await page.goto(`/iframe.html?id=${id}&viewMode=story&globals=theme:${referenceTheme}`);
  await page.getByRole("banner").waitFor();
};

const section = (page: Page) =>
  page.getByRole("banner").getByRole("navigation", { name: "Section" });
const menuButton = (page: Page) =>
  page.getByRole("banner").getByRole("button", { name: "Menu", exact: true });

test("at 1440 the subnav shows in the row beside the tools, with no Menu", async ({ page }) => {
  await test.step("open the story at 1440", async () => {
    await open(page, "layout-appshell--subnav-in-row", 1440);
  });
  await test.step("the subnav shows in the row, exposed once", async () => {
    await expect(section(page).getByRole("link", { name: "Baselines" })).toBeVisible();
    await expect(section(page)).toHaveCount(1);
    await expect(menuButton(page)).toBeHidden();
  });
  await test.step("the tools show in the row too", async () => {
    const main = page.getByRole("banner").getByRole("navigation", { name: "Main" });
    await expect(main.getByRole("link", { name: "Billing" })).toBeVisible();
  });
});

test("at 1440 in a contained width the tools fold and the subnav stays in the row", async ({
  page,
}) => {
  await test.step("open the story at 1440", async () => {
    await open(page, "layout-appshell--subnav-in-row-folds", 1440);
  });
  await test.step("the Menu button shows and the subnav is still in the row", async () => {
    await expect(menuButton(page)).toBeVisible();
    await expect(section(page).getByRole("link", { name: "Baselines" })).toBeVisible();
  });
});

test("at 1280, below the row step, the subnav shows in the second row with no Menu", async ({
  page,
}) => {
  await test.step("open the story at 1280", async () => {
    await open(page, "layout-appshell--subnav-in-row", 1280);
  });
  await test.step("the subnav shows, exposed once, and the tools need no Menu", async () => {
    await expect(section(page).getByRole("link", { name: "Baselines" })).toBeVisible();
    await expect(section(page)).toHaveCount(1);
    await expect(menuButton(page)).toBeHidden();
    const main = page.getByRole("banner").getByRole("navigation", { name: "Main" });
    await expect(main.getByRole("link", { name: "Billing" })).toBeVisible();
  });
});
