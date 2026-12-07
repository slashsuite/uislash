import { expect, test, type Page } from "@playwright/test";
import { referenceTheme } from "./reference-theme.js";

/**
 * Where a Drawer puts the focus when it opens. Its close button is first in the DOM, but the open
 * moves past it: to the first field or footer button, or to the drawer itself when it has none,
 * so the close button's tooltip does not show until Tab reaches it.
 */
const storyUrl = (id: string) =>
  `/iframe.html?id=feedback-drawer--${id}&viewMode=story&globals=theme:${referenceTheme}`;

/** The close button's tooltip repeats its name, so it is aria-hidden and found among the hidden ones. */
const closeTip = (page: Page) =>
  page.getByRole("tooltip", { includeHidden: true }).filter({ hasText: "Close" });

/** Opens a drawer story and waits for its drawer. */
async function openStory(page: Page, id: string) {
  const drawer = page.getByRole("dialog");
  await test.step("open the story", async () => {
    await page.goto(storyUrl(id));
    await expect(drawer).toBeVisible();
  });
  return drawer;
}

test("large, with nothing to reach but Close, opens on the drawer; Tab reaches Close and its tooltip", async ({
  page,
}) => {
  const drawer = await openStory(page, "large");
  await test.step("the drawer has the focus and no tooltip shows", async () => {
    await expect(drawer).toBeFocused();
    await expect(drawer.getByRole("button", { name: "Close" })).not.toBeFocused();
    await expect(closeTip(page)).toBeHidden();
  });
  await test.step("Tab reaches Close and shows its tooltip", async () => {
    await page.keyboard.press("Tab");
    await expect(drawer.getByRole("button", { name: "Close" })).toBeFocused();
    await expect(closeTip(page)).toBeVisible();
  });
});

for (const [id, field] of [
  ["small", "Name"],
  ["form", "Key"],
] as const) {
  test(`${id} opens on its first field, ${field}`, async ({ page }) => {
    const drawer = await openStory(page, id);
    await test.step(`${field} has the focus and no tooltip shows`, async () => {
      await expect(drawer.getByRole("textbox", { name: field })).toBeFocused();
      await expect(closeTip(page)).toBeHidden();
    });
  });
}

test("default opens on Cancel, its first footer button", async ({ page }) => {
  const drawer = await openStory(page, "default");
  await test.step("Cancel has the focus", async () => {
    await expect(drawer.getByRole("button", { name: "Cancel" })).toBeFocused();
  });
});

test("a drawer opened on itself closes on Esc and gives the focus back to its opener", async ({
  page,
}) => {
  const drawer = await openStory(page, "large");
  await test.step("close it, then open it again from Open", async () => {
    await page.keyboard.press("Escape");
    await expect(drawer).toBeHidden();
    await page.getByRole("button", { name: "Open" }).click();
    await expect(drawer).toBeFocused();
  });
  await test.step("press Esc: the drawer closes and Open has the focus", async () => {
    await page.keyboard.press("Escape");
    await expect(drawer).toBeHidden();
    await expect(page.getByRole("button", { name: "Open" })).toBeFocused();
  });
});

test("initialFocus opens the drawer on Email, its second field; Esc gives the focus back to its opener", async ({
  page,
}) => {
  const drawer = await openStory(page, "initial-focus");
  await test.step("close it, then open it again from Open: Email has the focus", async () => {
    await page.keyboard.press("Escape");
    await expect(drawer).toBeHidden();
    await page.getByRole("button", { name: "Open" }).click();
    await expect(drawer.getByRole("textbox", { name: "Email" })).toBeFocused();
  });
  await test.step("press Esc: the drawer closes and Open has the focus", async () => {
    await page.keyboard.press("Escape");
    await expect(drawer).toBeHidden();
    await expect(page.getByRole("button", { name: "Open" })).toBeFocused();
  });
});
