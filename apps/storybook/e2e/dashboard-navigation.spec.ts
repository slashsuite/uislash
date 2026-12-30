import { inOrder } from "../scripts/inOrder.js";
import { expect, test } from "@playwright/test";
import { referenceTheme } from "./reference-theme.js";

const url = `/iframe.html?id=layout-appshell--dashboard-navigation&viewMode=story&globals=theme:${referenceTheme}`;

test("every dashboard destination keeps the team and global environment", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(url);
  const rail = page.getByRole("complementary");
  await rail.getByRole("combobox", { name: "Team" }).selectOption("Design");
  const environment = page
    .getByRole("banner")
    .getByRole("radiogroup", { name: "Application environment" });
  await environment.getByRole("radio", { name: "Live" }).press("ArrowRight");
  await expect(environment.getByRole("radio", { name: "Test" })).toBeChecked();
  await inOrder(
    [
      "Today’s Focus",
      "Queue",
      "Timeline",
      "Alerts",
      "Overview",
      "All projects",
      "My work",
      "Steering",
      "New request",
      "Home",
    ],
    async (name) => {
      const link = rail.getByRole("link", { name, exact: true });
      await link.click();
      await expect(page.getByRole("heading", { level: 1, name, exact: true })).toBeVisible();
      await expect(link).toHaveAttribute("aria-current", "page");
      await expect(page.getByText("Design · Test")).toBeVisible();
    },
  );
  const account = rail.getByRole("button", { name: /Account Alex/ });
  const panel = rail.getByRole("dialog", { name: "Account" });
  await inOrder(["Tokens", "Models", "Machine", "Schedules"], async (name) => {
    await account.click();
    await expect(panel.getByRole("heading", { name: "Settings" })).toBeVisible();
    const link = panel.getByRole("link", { name });
    await link.click();
    await expect(panel).toBeHidden();
    await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
    await expect(page.getByText("Design · Test")).toBeVisible();
    await expect(account).toHaveAccessibleName(new RegExp("Settings, " + name));
    await account.press("Enter");
    await expect(link).toHaveAttribute("aria-current", "page");
    await page.keyboard.press("Escape");
    await expect(account).toBeFocused();
  });
  await environment.getByRole("radio", { name: "Live" }).click();
  await expect(environment.getByRole("radio", { name: "Live" })).toBeChecked();
  await expect(page.getByText("Design · Live")).toBeVisible();
});

test("a guest can open a deep link and follow another setting by keyboard", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 360 });
  await page.goto(url + "&args=account:guest#schedules");
  const account = page.getByRole("button", { name: "Account Sign in" });
  await account.press("Enter");
  const panel = page.getByRole("dialog", { name: "Account" });
  await expect(panel.getByRole("link", { name: "Schedules" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await panel.getByRole("link", { name: "Tokens" }).press("Enter");
  await expect(panel).toBeHidden();
  await expect(page.getByRole("heading", { level: 1, name: "Tokens" })).toBeVisible();
  await expect(account).toBeFocused();
});

test("a long identity opens on demand and signing back in keeps the current page", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 600 });
  await page.goto(url + "&args=account:long#models");
  const trigger = page.getByRole("button", { name: /Account Alexandra/ });
  const panel = page.getByRole("dialog", { name: "Account" });
  await trigger.click();
  await expect(panel.getByText("Alexandra Morgan-Santiago van der Westhuizen")).toBeVisible();
  await expect(panel.getByText("alexandra.morgan-santiago@research-studio.example")).toBeVisible();
  await page.getByRole("heading", { level: 1, name: "Models" }).click();
  await expect(panel).toBeHidden();
  await trigger.press("Enter");
  await expect(panel).toBeFocused();
  await page.keyboard.press("Tab");
  const close = panel.getByRole("button", { name: "Close account" });
  await expect(close).toBeFocused();
  await close.press("Enter");
  await expect(trigger).toBeFocused();
  await trigger.press("Enter");
  await expect(panel).toBeFocused();
  await page.keyboard.press("Tab");
  await inOrder(["Tokens", "Models", "Machine", "Schedules"], async (name) => {
    await page.keyboard.press("Tab");
    await expect(panel.getByRole("link", { name })).toBeFocused();
  });
  await page.keyboard.press("Tab");
  const signOut = panel.getByRole("button", { name: "Sign out" });
  await expect(signOut).toBeFocused();
  await signOut.press("Enter");
  await expect(trigger).toHaveCount(0);
  const guest = page.getByRole("button", { name: "Account Sign in" });
  await expect(guest).toBeFocused();
  await guest.press("Enter");
  await expect(panel.getByText("Workspace admin")).toHaveCount(0);
  await expect(panel.getByRole("link", { name: "Models" })).toHaveAttribute("aria-current", "page");
  await panel.getByRole("button", { name: "Sign in" }).press("Enter");
  await expect(page.getByRole("button", { name: /Account Alex Morgan/ })).toBeFocused();
  await page.getByRole("button", { name: /Account Alex Morgan/ }).press("Enter");
  await expect(page.getByRole("link", { name: "Models" })).toHaveAttribute("aria-current", "page");
});

test("retry replaces the unavailable account in the same shell", async ({ page }) => {
  await page.goto(url + "&args=account:unavailable");
  await page.getByRole("button", { name: /unavailable/ }).click();
  await expect(page.getByRole("link", { name: "Models" })).toBeVisible();
  await page.getByRole("button", { name: "Retry" }).click();
  await expect(page.getByRole("button", { name: /Account Alex Morgan/ })).toBeFocused();
  await expect(page.getByText("Account unavailable")).toHaveCount(0);
});

test("navigation works while the account is being checked", async ({ page }) => {
  await page.goto(url + "&args=account:checking");
  await page.getByRole("link", { name: "Queue" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Queue" })).toBeVisible();
  await page.getByRole("button", { name: /Checking account/ }).click();
  await page.getByRole("link", { name: "Machine" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Machine" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Alex Morgan/ })).toHaveCount(0);
});

test("tabbing back through the account trigger uncovers the previous link", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 600 });
  await page.goto(url);
  const trigger = page.getByRole("button", { name: /Account Alex/ });
  const panel = page.getByRole("dialog", { name: "Account" });
  await trigger.press("Enter");
  await expect(panel).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(trigger).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(page.getByRole("link", { name: "New request" })).toBeFocused();
  await expect(panel).toBeHidden();
  await trigger.click();
  await expect(panel).toBeVisible();
  await trigger.click();
  await expect(panel).toBeHidden();
});

test("tabbing past the final account action dismisses the panel", async ({ page }) => {
  await page.goto(url);
  await page.getByRole("button", { name: /Account Alex/ }).press("Enter");
  const panel = page.getByRole("dialog", { name: "Account" });
  await expect(panel).toBeFocused();
  await panel.getByRole("button", { name: "Sign out" }).press("Tab");
  await expect(panel).toBeHidden();
});
