import { expect, test, type Page } from "@playwright/test";

/**
 * BottomSheet from a tablet up: the sheet still steps its snaps from the keyboard at md, and with
 * inlineFrom it is an inline list with no handle. The phone's half is bottom-sheet.phone.spec.ts.
 */
const story = (id: string) => `/iframe.html?id=feedback-bottomsheet--${id}&viewMode=story`;

async function open(page: Page, id: string, width: number) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width, height: 700 });
  await page.goto(story(id));
  const sheet = page.getByRole("region", { name: "Shops" });
  await sheet.waitFor();
  const handle = sheet.getByRole("button", { name: "Shops", exact: true });
  return { sheet, handle };
}

test("at 768px, the sheet shows", async ({ page }) => {
  const { sheet } = await test.step("open the story at 768px", async () =>
    open(page, "default", 768));
  await test.step("the sheet is visible", async () => {
    await expect(sheet).toBeVisible();
  });
});

test("at 768px, Enter steps the sheet's snap", async ({ page }) => {
  const { handle } = await test.step("open the story at 768px", async () =>
    open(page, "default", 768));
  await test.step("press Enter on the handle", async () => {
    await handle.focus();
    await page.keyboard.press("Enter");
  });
  await test.step("the sheet is at its second snap", async () => {
    await expect(page.getByText("Snap 2 of 3")).toBeVisible();
  });
});

test("inlineFrom: from md up it is an inline list with no handle", async ({ page }) => {
  const wide = await test.step("open the story at 1024px", async () => open(page, "inline", 1024));
  await test.step("the list shows inline with no handle", async () => {
    await expect(wide.handle).toBeHidden();
    await expect(wide.sheet.getByRole("heading", { name: "Shops nearby" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Pin A" })).toBeVisible();
  });
});
