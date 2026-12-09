import { expect, test } from "@playwright/test";

/**
 * The cookie banner opens its preferences in the browser's own `<dialog>`: a switch flips from the
 * keyboard, Esc closes the dialog without saving, and the focus goes back to Manage cookies. jsdom
 * stubs `showModal`, so the focus is checked only here.
 */
test("the preferences open from the banner and give the focus back", async ({ page }) => {
  const manage = await test.step("open the fixed banner", async () => {
    await page.goto("/iframe.html?id=content-cookie-consent--fixed&viewMode=story");
    const banner = page.getByRole("region", { name: "Cookie consent" });
    await expect(banner).toBeVisible();
    return banner.getByRole("button", { name: "Manage cookies" });
  });
  const modal = await test.step("open the preferences", async () => {
    await manage.click();
    const opened = page.getByRole("dialog", { name: "Cookie preferences" });
    await expect(opened).toBeVisible();
    return opened;
  });
  await test.step("flip Analytics with the keyboard", async () => {
    const analytics = modal.getByRole("switch", { name: /^Analytics/ });
    await analytics.focus();
    await page.keyboard.press("Space");
    await expect(analytics).toHaveAttribute("aria-checked", "true");
  });
  await test.step("the required category says why and stays on", async () => {
    const needed = modal.getByRole("switch", { name: /^Needed/ });
    await needed.focus();
    await expect(needed).toHaveAccessibleDescription(/The site needs these to work\./);
    await page.keyboard.press("Space");
    await expect(needed).toHaveAttribute("aria-checked", "true");
  });
  await test.step("Esc closes it and Manage cookies has the focus", async () => {
    await page.keyboard.press("Escape");
    await expect(modal).toHaveCount(0);
    await expect(manage).toBeFocused();
  });
});
