import { expect, test, type Page } from "@playwright/test";

// Escape in a search field with a value clears it and goes no further, so the dialog around it
// stays open; Escape in the empty field passes on to the dialog, which closes.
const open = async (page: Page) => {
  await page.goto("/iframe.html?id=forms-input--search-in-dialog&viewMode=story");
  const dialog = page.getByRole("dialog", { name: "Add a shop" });
  const field = dialog.getByRole("searchbox", { name: "Search shops" });
  await field.focus();
  await expect(field).toHaveValue("Corner");
  return { dialog, field };
};

test("Escape clears a search in a dialog", async ({ page }) => {
  const { dialog, field } = await test.step("open the story and focus the search", async () =>
    open(page));
  await test.step("press Escape: the field is empty and the dialog stays", async () => {
    await page.keyboard.press("Escape");
    await expect(field).toHaveValue("");
    await expect(field).toBeFocused();
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Clear search" })).toHaveCount(0);
  });
});

test("Escape in the emptied search closes the dialog", async ({ page }) => {
  const { dialog, field } = await test.step("open the story and focus the search", async () =>
    open(page));
  await test.step("press Escape to clear the search", async () => {
    await page.keyboard.press("Escape");
    await expect(field).toHaveValue("");
  });
  await test.step("press Escape again: the dialog closes", async () => {
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  });
});
