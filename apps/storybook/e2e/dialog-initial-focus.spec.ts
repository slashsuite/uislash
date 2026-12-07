import { expect, test, type Page } from "@playwright/test";
import { referenceTheme } from "./reference-theme.js";

/**
 * Where a Dialog puts the focus when it opens. One with nothing the keyboard reaches before its
 * close button opens on the dialog itself, so the close button's tooltip does not show until Tab
 * reaches it; a dialog with a field or a footer button opens on that, as before.
 */
const storyUrl = (id: string) =>
  `/iframe.html?id=${id}&viewMode=story&globals=theme:${referenceTheme}`;

/** The close button's tooltip repeats its name, so it is aria-hidden and found among the hidden ones. */
const closeTip = (page: Page) =>
  page.getByRole("tooltip", { includeHidden: true }).filter({ hasText: "Close" });

/** Opens a dialog story and checks it opened on itself, with Close unfocused and its tooltip hidden. */
async function opensOnItself(page: Page, id: string): Promise<void> {
  const modal = page.getByRole("dialog");
  await test.step("open the story", async () => {
    await page.goto(storyUrl(`feedback-dialog--${id}`));
    await expect(modal).toBeVisible();
  });
  await test.step("the dialog has the focus and no tooltip shows", async () => {
    await expect(modal).toBeFocused();
    await expect(modal.getByRole("button", { name: "Close" })).not.toBeFocused();
    await expect(closeTip(page)).toBeHidden();
  });
}

for (const id of ["small", "title-only"]) {
  test(`${id} opens on the dialog; Tab reaches Close and its tooltip`, async ({ page }) => {
    await opensOnItself(page, id);
    await test.step("Tab reaches Close and shows its tooltip", async () => {
      await page.keyboard.press("Tab");
      await expect(page.getByRole("dialog").getByRole("button", { name: "Close" })).toBeFocused();
      await expect(closeTip(page)).toBeVisible();
    });
  });
}

// Full's body overflows once its image loads, and Chromium's showModal() then focuses the body
// instead (a scroller is a tab stop there): either way the open is not on Close.
test("full opens off Close, with no tooltip", async ({ page }) => {
  const modal = page.getByRole("dialog");
  await test.step("open the story", async () => {
    await page.goto(storyUrl("feedback-dialog--full"));
    await expect(modal).toBeVisible();
  });
  await test.step("Close does not have the focus and no tooltip shows", async () => {
    await expect(modal.getByRole("button", { name: "Close" })).not.toBeFocused();
    await expect(closeTip(page)).toBeHidden();
  });
});

test("a dialog opened on itself closes on Esc and gives the focus back to its opener", async ({
  page,
}) => {
  await opensOnItself(page, "small");
  await test.step("press Esc: the dialog closes and Open has the focus", async () => {
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();
    await expect(page.getByRole("button", { name: "Open" })).toBeFocused();
  });
});

// A dialog with a footer button still opens on it, as it did before (Default and ConfirmDialog
// are pinned in dialog-scroll.spec.ts and confirm-dialog.spec.ts).
for (const id of ["large", "tall"]) {
  test(`${id} opens on Cancel`, async ({ page }) => {
    const modal = page.getByRole("dialog");
    await test.step("open the story", async () => {
      await page.goto(storyUrl(`feedback-dialog--${id}`));
      await expect(modal).toBeVisible();
    });
    await test.step("Cancel has the focus", async () => {
      await expect(modal.getByRole("button", { name: "Cancel" })).toBeFocused();
    });
  });
}

test("a dialog with a form opens on its first field", async ({ page }) => {
  const modal = page.getByRole("dialog");
  await test.step("open the story and its dialog", async () => {
    await page.goto(storyUrl("feedback-dialog--do-form"));
    await page.getByRole("button", { name: "New flag" }).click();
    await expect(modal).toBeVisible();
  });
  await test.step("Key has the focus", async () => {
    await expect(modal.getByRole("textbox", { name: "Key" })).toBeFocused();
  });
});

test("a FieldDialog opens on its field", async ({ page }) => {
  await page.goto(storyUrl("feedback-fielddialog--default"));
  await expect(page.getByRole("dialog").getByRole("textbox", { name: "Name" })).toBeFocused();
});

test("initialFocus opens the dialog on Email, its second field; Esc gives the focus back to its opener", async ({
  page,
}) => {
  const modal = page.getByRole("dialog");
  await test.step("open the story: Email has the focus", async () => {
    await page.goto(storyUrl("feedback-dialog--initial-focus"));
    await expect(modal.getByRole("textbox", { name: "Email" })).toBeFocused();
  });
  await test.step("press Esc: the dialog closes and Open has the focus", async () => {
    await page.keyboard.press("Escape");
    await expect(modal).toBeHidden();
    await expect(page.getByRole("button", { name: "Open" })).toBeFocused();
  });
});
