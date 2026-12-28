import { inOrder } from "../scripts/inOrder.js";
import { expect, test } from "@playwright/test";
import { referenceTheme } from "./reference-theme.js";

test("dashboard Menu traps focus, closes on Escape and follows links", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(
    `/iframe.html?id=layout-appshell--dashboard-navigation&viewMode=story&globals=theme:${referenceTheme}`,
  );
  const menu = page.getByRole("button", { name: "Menu" });
  await menu.tap({ trial: true, position: { x: 22, y: 43 } });
  await menu.press("Enter");
  const drawer = page.getByRole("dialog", { name: "Menu" });
  const close = drawer.getByRole("button", { name: "Close" });
  await expect(close).toBeFocused();
  await expect(drawer.getByRole("link")).toHaveCount(13);
  const account = drawer.getByRole("button", { name: "Sign out" });
  await expect(account).toBeInViewport();
  const targets = drawer.getByRole("link").or(close).or(drawer.getByRole("radio"));
  await expect(targets).toHaveCount(16);
  await inOrder(await targets.all(), (target) =>
    target.tap({ trial: true, position: { x: 22, y: 43 } }),
  );
  // Playwright counts from inside the one-pixel borders on Button and Select.
  await account.tap({ trial: true, position: { x: 22, y: 42 } });
  await drawer.getByRole("combobox").tap({ trial: true, position: { x: 22, y: 42 } });
  await page.keyboard.press("Shift+Tab");
  await expect(account).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(close).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  await menu.click();
  await drawer.getByRole("radio", { name: "Test" }).click();
  await drawer.getByRole("link", { name: "Schedules" }).tap({ position: { x: 22, y: 43 } });
  await expect(drawer).toHaveCount(0);
  await expect(menu).toBeFocused();
  await expect(page.getByRole("heading", { name: "Schedules", exact: true })).toBeVisible();
  await menu.click();
  await expect(close).toBeFocused();
  const current = drawer.getByRole("link", { name: "Schedules" });
  await expect(current).toHaveAttribute("aria-current", "page");
  await expect(current).toBeInViewport({ ratio: 1 });
  await expect(drawer.getByRole("combobox", { name: "Team" })).toBeInViewport({ ratio: 1 });
  await expect(account).toBeInViewport({ ratio: 1 });
  await expect(drawer.getByRole("radio", { name: "Test" })).toBeChecked();
  await close.click();
  await expect(menu).toBeFocused();
});
