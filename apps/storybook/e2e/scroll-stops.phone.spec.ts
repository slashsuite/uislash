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
  test("it is closed", async ({ page }) => {
    await test.step("open the story", async () => {
      await page.goto(storyUrl("page-layouts-sidebarlayout--long-rail"));
    });
    await test.step("the column is closed and its links hidden", async () => {
      await expect(column(page)).toHaveJSProperty("open", false);
      await expect(rail(page).getByRole("link").first()).toBeHidden();
    });
  });

  test("the summary shows", async ({ page }) => {
    await test.step("open the story", async () => {
      await page.goto(storyUrl("page-layouts-sidebarlayout--long-rail"));
    });
    await test.step("the summary is visible", async () => {
      await expect(rail(page).getByText("All sections")).toBeVisible();
    });
  });

  test("resizing across md follows, both ways", async ({ page }) => {
    const phone = phoneSize(page);
    await test.step("open the story", async () => {
      await page.goto(storyUrl("page-layouts-sidebarlayout--long-rail"));
      await expect(column(page)).toHaveJSProperty("open", false);
    });
    await test.step("widen past md and the column opens", async () => {
      await page.setViewportSize({ width: 1280, height: phone.height });
      await expect(column(page)).toHaveJSProperty("open", true);
      await expect(rail(page).getByRole("link", { name: "Section 1", exact: true })).toBeVisible();
    });
    await test.step("narrow back to the phone and the column folds", async () => {
      await page.setViewportSize(phone);
      await expect(column(page)).toHaveJSProperty("open", false);
      await expect(rail(page).getByText("All sections")).toBeVisible();
    });
  });
});
