import { expect, test } from "@playwright/test";
import { referenceTheme } from "./reference-theme.js";

/** On a phone: the rail folds behind its summary, and the page never scrolls sideways. */
const storyUrl = (id: string) =>
  `/iframe.html?id=${id}&viewMode=story&globals=theme:${referenceTheme}`;

test("a SidebarLayout with railLabel folds the rail behind its summary", async ({ page }) => {
  const nav = page.getByRole("navigation", { name: "Sections" });
  const summary = page.getByText("All sections");
  await test.step("open the story", async () => {
    await page.goto(storyUrl("page-layouts-sidebarlayout--long-rail"));
    await page.getByRole("heading", { level: 1 }).waitFor();
  });
  await test.step("the rail is hidden and its summary shows", async () => {
    await expect(nav).toBeHidden();
    await expect(summary).toBeVisible();
  });
});

test("a SidebarLayout with railLabel: the rail's summary opens it", async ({ page }) => {
  const nav = page.getByRole("navigation", { name: "Sections" });
  const summary = page.getByText("All sections");
  await test.step("open the story", async () => {
    await page.goto(storyUrl("page-layouts-sidebarlayout--long-rail"));
    await page.getByRole("heading", { level: 1 }).waitFor();
  });
  await test.step("click the summary", async () => {
    await summary.click();
  });
  await test.step("the rail shows", async () => {
    await expect(nav).toBeVisible();
  });
});

test("a Stack align start with a long paragraph, a long token and a button leaves no sideways scroll", async ({
  page,
}) => {
  await test.step("open the story", async () => {
    await page.goto(storyUrl("layout-stack--align-start"));
    await expect(page.getByRole("button", { name: "Copy the key" })).toBeVisible();
  });
  await test.step("the page does not scroll sideways", async () => {
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
  });
});
