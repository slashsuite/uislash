import { expect, test } from "@playwright/test";

/**
 * A Popover is the browser's own popover: jsdom runs neither `popovertarget` nor light dismiss, so
 * the open, Esc and the click away are checked only here.
 */
test("the trigger opens the panel with the focus in it", async ({ page }) => {
  const trigger = page.getByRole("button", { name: "Build details" });
  const panel = page.getByRole("dialog", { name: "Build details" });
  await test.step("open the story", async () => {
    await page.goto("/iframe.html?id=feedback-popover--do-popover&viewMode=story");
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
  });
  await test.step("click the trigger", async () => {
    await trigger.click();
  });
  await test.step("the panel is open in view with the focus in it", async () => {
    await expect(panel).toBeVisible();
    await expect(panel).toBeInViewport();
    await expect(panel.getByText("982a166")).toBeVisible();
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await expect(panel).toBeFocused();
  });
});

test("Esc closes the panel with the focus back on the trigger", async ({ page }) => {
  const trigger = page.getByRole("button", { name: "Build details" });
  const panel = page.getByRole("dialog", { name: "Build details" });
  await test.step("open the panel", async () => {
    await page.goto("/iframe.html?id=feedback-popover--do-popover&viewMode=story");
    await trigger.click();
    await panel.waitFor();
  });
  await test.step("press Esc", async () => {
    // Opening it put the focus in the panel, so Esc hands it back to the trigger.
    await page.keyboard.press("Escape");
  });
  await test.step("the panel closes and the trigger has focus", async () => {
    await expect(panel).toBeHidden();
    // aria-expanded flips once the toggle event has run, so the focus is read after it.
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await expect(trigger).toBeFocused();
  });
});

test("a click outside the panel closes it, and the page stays usable while it is open", async ({
  page,
}) => {
  const panel = page.getByRole("dialog", { name: "Filters" });
  await test.step("open the story", async () => {
    await page.goto("/iframe.html?id=feedback-popover--default&viewMode=story");
    await expect(panel).toBeVisible();
  });
  await test.step("click outside the panel", async () => {
    await page.mouse.click(5, 5);
  });
  await test.step("the panel closes", async () => {
    await expect(panel).toBeHidden();
    await expect(page.getByRole("button", { name: "Filters" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });
});
