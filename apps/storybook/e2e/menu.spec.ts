import { expect, test, type Page } from "@playwright/test";

const story = (id: string) => `/iframe.html?id=${id}&viewMode=story&globals=theme:default`;

test(`Menu: the keyboard opens it, chooses an action and returns focus`, async ({ page }) => {
  const trigger = page.getByRole("button", { name: "More actions" });
  const menu = page.getByRole("menu", { name: "More actions" });
  await test.step("open the story", async () => {
    await page.goto(story("actions-menu--closed"));
    await expect(trigger).toBeVisible();
  });
  await test.step("Tab to the trigger and press Enter", async () => {
    await page.keyboard.press("Tab");
    await expect(trigger).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(menu).toBeVisible();
    await expect(menu.getByRole("menuitem", { name: "Favourite" })).toBeFocused();
  });
  await test.step("choose the second action", async () => {
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(page.getByText("Archived")).toBeVisible();
  });
  await test.step("the menu closes and the trigger has focus", async () => {
    await expect(menu).toBeHidden();
    await expect(trigger).toBeFocused();
  });
});

/** Opens the story whose Dialog holds the Menu, and finds its parts. */
async function openInDialog(page: Page) {
  await page.goto(story("actions-menu--in-dialog"));
  const modal = page.getByRole("dialog", { name: "Chat with Ada" });
  await expect(modal).toBeVisible();
  return {
    modal,
    trigger: modal.getByRole("button", { name: "More actions" }),
    menu: page.getByRole("menu", { name: "More actions" }),
  };
}

test(`Menu in a Dialog opens in view`, async ({ page }) => {
  const { trigger, menu } = await test.step("open the story", async () => openInDialog(page));
  await test.step("click the trigger", async () => {
    await trigger.click();
  });
  await test.step("the menu is wholly in view with the first item focused", async () => {
    await expect(menu).toBeVisible();
    await expect(menu).toBeInViewport({ ratio: 1 });
    await expect(menu.getByRole("menuitem", { name: "Favourite" })).toBeFocused();
  });
});

test(`Menu in a Dialog: Escape closes only the menu`, async ({ page }) => {
  const { modal, trigger, menu } = await test.step("open the story", async () =>
    openInDialog(page));
  await test.step("open the menu", async () => {
    await trigger.click();
    await menu.waitFor();
  });
  await test.step("press Escape", async () => {
    await page.keyboard.press("Escape");
  });
  await test.step("the menu closes, the dialog stays and the trigger has focus", async () => {
    await expect(menu).toBeHidden();
    await expect(modal).toBeVisible();
    await expect(trigger).toBeFocused();
  });
});

test(`Menu in a Dialog picks an item`, async ({ page }) => {
  const { modal, trigger, menu } = await test.step("open the story", async () =>
    openInDialog(page));
  await test.step("open the menu and click an item", async () => {
    // A real pointer reaches an item: the click lands on it, not on the modal's inert layer.
    await trigger.click();
    await menu.getByRole("menuitem", { name: "Hide chat" }).click();
  });
  await test.step("the item ran and only the menu closed", async () => {
    await expect(modal.getByText("Hidden")).toBeVisible();
    await expect(menu).toBeHidden();
    await expect(modal).toBeVisible();
  });
});
