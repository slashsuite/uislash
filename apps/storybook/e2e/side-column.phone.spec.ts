import { expect, test, type Page } from "@playwright/test";
import { referenceTheme } from "./reference-theme.js";

const storyUrl = (id: string) =>
  `/iframe.html?id=${id}&viewMode=story&globals=theme:${referenceTheme}`;

const open = async (page: Page) => {
  await page.goto(storyUrl("layout-sidecolumn--folded-aside"));
  await page.getByRole("complementary").waitFor();
};

const summary = (page: Page) => page.getByText("Ask the reply agent", { exact: true });
const button = (page: Page) => page.getByRole("button", { name: "Suggest a reply" });

test("a SideColumn with fold folds the aside", async ({ page }) => {
  await test.step("open the story", async () => {
    await open(page);
  });
  await test.step("the summary shows and the aside's content is hidden", async () => {
    await expect(summary(page)).toBeVisible();
    await expect(button(page)).toBeHidden();
  });
});

test("a SideColumn with fold: its summary opens the aside", async ({ page }) => {
  await test.step("open the story", async () => {
    await open(page);
  });
  await test.step("click the summary: the aside's content shows", async () => {
    await summary(page).click();
    await expect(button(page)).toBeVisible();
  });
});
