import { expect, test, type Page } from "@playwright/test";
import { referenceTheme } from "./reference-theme.js";

const storyUrl = (id: string) =>
  `/iframe.html?id=${id}&viewMode=story&globals=theme:${referenceTheme}`;

/** The phone project's viewport, put back after a test widens the page. */
const phoneSize = (page: Page) => {
  const size = page.viewportSize();
  if (!size) throw new Error("the phone project sets a viewport");
  return size;
};

const rail = (page: Page) => page.getByRole("complementary", { name: "All sections" });
/** The folded column: the rail's native `<details>`, a group. */
const column = (page: Page) => rail(page).getByRole("group");

test.describe("a SidebarLayout with railLabel folds its column on a phone", () => {
  test("it is closed and the summary shows", async ({ page }) => {
    await page.goto(storyUrl("page-layouts-sidebarlayout--long-rail"));
    await expect(column(page)).toHaveJSProperty("open", false);
    await expect(rail(page).getByText("All sections")).toBeVisible();
    await expect(rail(page).getByRole("link").first()).toBeHidden();
  });

  test("resizing across md follows, both ways", async ({ page }) => {
    const phone = phoneSize(page);
    await page.goto(storyUrl("page-layouts-sidebarlayout--long-rail"));
    await expect(column(page)).toHaveJSProperty("open", false);
    await page.setViewportSize({ width: 1280, height: phone.height });
    await expect(column(page)).toHaveJSProperty("open", true);
    await expect(rail(page).getByRole("link", { name: "Section 1", exact: true })).toBeVisible();
    await page.setViewportSize(phone);
    await expect(column(page)).toHaveJSProperty("open", false);
    await expect(rail(page).getByText("All sections")).toBeVisible();
  });
});
