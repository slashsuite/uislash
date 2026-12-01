import { expect, test } from "@playwright/test";
import { referenceTheme } from "./reference-theme.js";

const storyUrl = (id: string) =>
  `/iframe.html?id=${id}&viewMode=story&globals=theme:${referenceTheme}`;

test("a SideColumn with fold folds the aside, and its summary opens it", async ({ page }) => {
  await page.goto(storyUrl("layout-sidecolumn--folded-aside"));
  await page.getByRole("complementary").waitFor();
  const summary = page.getByText("Ask the reply agent", { exact: true });
  const button = page.getByRole("button", { name: "Suggest a reply" });
  await expect(summary).toBeVisible();
  await expect(button).toBeHidden();
  await summary.click();
  await expect(button).toBeVisible();
});
