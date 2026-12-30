import { expect, test } from "@playwright/test";
import { referenceTheme } from "./reference-theme.js";

const url = `/iframe.html?id=layout-appshell--dashboard-navigation&viewMode=story&globals=theme:${referenceTheme}`;

test("Menu wraps focus, then Escape dismisses the account before Menu", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(url);
  const menu = page.getByRole("button", { name: "Menu" });
  await page.getByRole("radio", { name: "Live" }).press("ArrowRight");
  await expect(page.getByText("All teams · Test")).toBeVisible();
  await menu.press("Enter");
  const drawer = page.getByRole("dialog", { name: "Menu" });
  const close = drawer.getByRole("button", { name: "Close" });
  await expect(close).toBeFocused();
  await expect(drawer.getByText("Test", { exact: true })).toBeVisible();
  await page.keyboard.press("Shift+Tab");
  await expect(drawer.getByRole("combobox", { name: "Team" })).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  const account = drawer.getByRole("button", { name: /Account Alex/ });
  await expect(account).toBeFocused();
  await account.press("Enter");
  const panel = drawer.getByRole("dialog", { name: "Account" });
  await expect(panel).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(panel.getByRole("button", { name: "Sign out" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(account).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
});

test("a touch user changes scope, follows a Settings link and signs back in", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(url);
  const menu = page.getByRole("button", { name: "Menu" });
  const drawer = page.getByRole("dialog", { name: "Menu" });
  await menu.tap();
  await drawer.getByRole("combobox", { name: "Team" }).selectOption("Engineering");
  await drawer.getByRole("button", { name: "Close" }).tap();
  await page.getByRole("radio", { name: "Test" }).tap();
  await menu.tap();
  await drawer.getByRole("link", { name: "Schedules" }).tap();
  await expect(menu).toBeFocused();
  await expect(page.getByText("Engineering · Test")).toBeVisible();
  await menu.tap();
  await expect(drawer.getByRole("link", { name: "Schedules" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  const account = drawer.getByRole("button", { name: /Account Alex/ });
  await account.tap();
  await drawer.getByText("Work", { exact: true }).tap();
  await expect(account).toHaveAttribute("aria-expanded", "false");
  await account.tap();
  await drawer.getByRole("button", { name: "Sign out" }).tap();
  await expect(account).toHaveCount(0);
  await drawer.getByRole("button", { name: "Sign in" }).tap();
  await expect(account).toBeFocused();

  await drawer.getByRole("button", { name: "Close" }).tap();
  await expect(menu).toBeFocused();
  await expect(page.getByRole("radio", { name: "Test" })).toBeChecked();
});

test("a short drawer jumps between sections without leaving the current page", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto(url + "#queue");
  await page.getByRole("button", { name: "Menu" }).tap();
  const drawer = page.getByRole("dialog", { name: "Menu" });
  await drawer.getByRole("button", { name: "Scroll down to Settings" }).tap();
  await expect(drawer.getByRole("link", { name: "Schedules" })).toBeFocused();
  await drawer.getByRole("button", { name: "Scroll up to Work" }).press("Enter");
  await expect(drawer.getByRole("link", { name: "Home" })).toBeFocused();
  await expect(drawer.getByRole("link", { name: "Queue" })).toHaveAttribute("aria-current", "page");
  await drawer.getByRole("link", { name: "New request" }).tap();
  await expect(page.getByRole("heading", { name: "New request", exact: true })).toBeVisible();
});

test("the compact header changes environment on Settings and keeps alerts reachable", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto(url);
  const menu = page.getByRole("button", { name: "Menu" });
  await menu.tap();
  await page.getByRole("button", { name: "Scroll down to Settings" }).tap();
  await page.getByRole("link", { name: "Machine" }).tap();
  await page.getByRole("radio", { name: "Test" }).tap();
  await expect(page.getByText("Test workspace")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1, name: "Machine" })).toBeVisible();
  await page.getByRole("radio", { name: "Live" }).tap();
  await expect(page.getByText("Live workspace")).toBeVisible();
  await page.getByRole("link", { name: /Alerts/ }).tap();
  await expect(page.getByRole("heading", { level: 1, name: "Alerts" })).toBeVisible();
  await expect(page.getByRole("main").getByText("Online")).toBeVisible();
});
