import { expect, test } from "@playwright/test";

/**
 * A ConfirmDialog in the browser's own `<dialog>`: it opens on Cancel, so a stray Enter cancels,
 * and a rejected action shows its alert and keeps the dialog open. jsdom stubs `showModal`, so the
 * first focus is checked only here.
 */
test("opens on Cancel", async ({ page }) => {
  const modal = await test.step("open the dialog", async () => {
    await page.goto("/iframe.html?id=feedback-confirmdialog--do-confirm&viewMode=story");
    await page.getByRole("button", { name: "Delete build" }).click();
    return page.getByRole("alertdialog", { name: "Delete build?" });
  });
  await test.step("it shows its question and Cancel has focus", async () => {
    await expect(modal).toBeVisible();
    await expect(modal).toHaveAccessibleDescription(
      "This removes the build and every snapshot in it.",
    );
    await expect(modal.getByRole("button", { name: "Cancel" })).toBeFocused();
  });
});

test("Enter on Cancel cancels without confirming", async ({ page }) => {
  const modal = await test.step("open the dialog", async () => {
    await page.goto("/iframe.html?id=feedback-confirmdialog--do-confirm&viewMode=story");
    await page.getByRole("button", { name: "Delete build" }).click();
    const opened = page.getByRole("alertdialog", { name: "Delete build?" });
    await expect(opened.getByRole("button", { name: "Cancel" })).toBeFocused();
    return opened;
  });
  await test.step("press Enter", async () => {
    await page.keyboard.press("Enter");
  });
  await test.step("the dialog is gone and the opener has focus", async () => {
    await expect(modal).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Delete build" })).toBeFocused();
  });
});

test("a rejected action shows its alert and keeps the dialog open", async ({ page }) => {
  const modal = await test.step("open the story", async () => {
    await page.goto("/iframe.html?id=feedback-confirmdialog--rejects&viewMode=story");
    return page.getByRole("alertdialog");
  });
  await test.step("press Delete", async () => {
    await modal.getByRole("button", { name: "Delete" }).click();
  });
  await test.step("the alert shows and the dialog stays open", async () => {
    await expect(modal.getByRole("alert")).toHaveText("The build is locked by a running review.");
    await expect(modal).toBeVisible();
  });
});
