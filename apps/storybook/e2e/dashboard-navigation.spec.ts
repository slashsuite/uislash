import { inOrder } from "../scripts/inOrder.js";
import { expect, test } from "@playwright/test";
import { referenceTheme } from "./reference-theme.js";

const url = `/iframe.html?id=layout-appshell--dashboard-navigation&viewMode=story&globals=theme:${referenceTheme}`;

test("fixed links keep their positions and scope across pages at lg", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 1000 });
  await page.goto(url);
  const rail = page.getByRole("complementary");
  const links = rail.getByRole("link");
  await expect(links).toHaveCount(13);
  await expect(page.getByRole("button", { name: "Menu" })).toHaveCount(0);
  const names = await links.allTextContents();
  await rail.getByRole("combobox").selectOption("Design");
  await rail.getByRole("radio", { name: "Test" }).click();
  await inOrder(["My work", "Tokens", "Home"], async (name) => {
    const link = rail.getByRole("link", { name, exact: true });
    await link.click({ position: { x: 20, y: 1 } });
    await expect(link).toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("heading", { level: 1, name, exact: true })).toBeVisible();
    await expect(page.getByText("Design · Test")).toBeVisible();
    expect(await link.evaluate((node) => node.matches(":hover"))).toBe(true);
    await expect(links).toHaveText(names);
    await expect(links.first()).toBeInViewport();
    await expect(links.last()).toBeInViewport();
  });
});
test("short desktop rail scrolls to Settings without moving the account", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 500 });
  await page.goto(url);
  const account = page.getByRole("button", { name: "Sign out" });
  await expect(account).toBeInViewport();
  const last = page.getByRole("link", { name: "Schedules" });
  await expect(last).not.toBeInViewport();
  await account.hover({ position: { x: 16, y: 2 } });
  await last.press("Enter");
  await expect(last).toHaveAttribute("aria-current", "page");
  await expect(last).toBeInViewport();
  expect(await account.evaluate((node) => node.matches(":hover"))).toBe(true);
  await expect(account).toBeInViewport();
});
