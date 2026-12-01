import { expect, test, type Page } from "@playwright/test";

const storyUrl = (id: string) => `/iframe.html?id=${id}&viewMode=story&globals=theme:default`;

const open = async (page: Page, width: number) => {
  await page.setViewportSize({ width, height: 800 });
  await page.goto(storyUrl("layout-sidecolumn--folded-aside"));
  await page.getByRole("complementary").waitFor();
  return {
    summary: page.getByText("Ask the reply agent", { exact: true }),
    button: page.getByRole("button", { name: "Suggest a reply" }),
  };
};

test("at 768px a SideColumn with fold folds the aside below lg", async ({ page }) => {
  const { summary, button } = await test.step("open the story at 768px", async () =>
    open(page, 768));
  await test.step("the summary shows and the aside is folded", async () => {
    await expect(summary).toBeVisible();
    await expect(button).toBeHidden();
  });
});

test("at 768px a SideColumn with fold: its summary opens the aside", async ({ page }) => {
  const { summary, button } = await test.step("open the story at 768px", async () =>
    open(page, 768));
  await test.step("click the summary", async () => {
    await summary.click();
  });
  await test.step("the aside shows", async () => {
    await expect(button).toBeVisible();
  });
});

test("at 1280px a SideColumn with fold shows the aside from lg, with no summary", async ({
  page,
}) => {
  const { summary, button } = await test.step("open the story at 1280px", async () =>
    open(page, 1280));
  await test.step("the aside shows with no summary", async () => {
    await expect(summary).toBeHidden();
    await expect(button).toBeVisible();
  });
});
