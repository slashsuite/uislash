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
      "Tokens",
      "Models",
      "Machine",
      "Schedules",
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
  await environment.getByRole("radio", { name: "Live" }).click();
  await expect(environment.getByRole("radio", { name: "Live" })).toBeChecked();
  await expect(page.getByText("Design · Live")).toBeVisible();
});

test("a short rail jumps to Settings and back to Work without changing page", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 600 });
  await page.goto(url);
  const rail = page.getByRole("complementary");
  await rail.getByRole("button", { name: "Scroll down to Settings" }).press("Enter");
  const last = rail.getByRole("link", { name: "Schedules" });
  await expect(last).toBeFocused();
  await last.press("Enter");
  await expect(last).toHaveAttribute("aria-current", "page");
  await rail.getByRole("button", { name: "Scroll up to Work" }).click();
  await expect(rail.getByRole("link", { name: "Home" })).toBeFocused();
  await expect(page.getByRole("heading", { name: "Schedules", level: 1 })).toBeVisible();
  await page.getByRole("radio", { name: "Test" }).click();
  await expect(page.getByText("Test workspace")).toBeVisible();
  await expect(last).toHaveAttribute("aria-current", "page");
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
  const signOut = panel.getByRole("button", { name: "Sign out" });
  await expect(signOut).toBeFocused();
  await signOut.press("Enter");
  await expect(trigger).toHaveCount(0);
  const signIn = page.getByRole("button", { name: "Sign in" });
  await expect(signIn).toBeFocused();
  await signIn.press("Enter");
  await expect(page.getByRole("button", { name: /Account Alex Morgan/ })).toBeFocused();
  await expect(page.getByRole("link", { name: "Models" })).toHaveAttribute("aria-current", "page");
});

test("retry replaces the unavailable account in the same shell", async ({ page }) => {
  await page.goto(url + "&args=account:unavailable");
  await page.getByRole("button", { name: "Retry" }).click();
  await expect(page.getByRole("button", { name: /Account Alex Morgan/ })).toBeFocused();
  await expect(page.getByText("Account unavailable")).toHaveCount(0);
});

test("navigation works while the account is being checked", async ({ page }) => {
  await page.goto(url + "&args=account:checking");
  await page.getByRole("link", { name: "Queue" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Queue" })).toBeVisible();
  await expect(page.getByText("Checking account…")).toBeVisible();
  await expect(page.getByRole("button", { name: /Alex Morgan/ })).toHaveCount(0);
});
