import { expect, test, type Page } from "@playwright/test";

/**
 * SiteSearch's keys: the shortcut opens it with focus in the
 * field, typing ranks the pages, Enter follows the first, the arrows move between the links and
 * Esc closes it and hands focus back to the trigger.
 */
const story = "/iframe.html?id=navigation-sitesearch--default&viewMode=story";

const open = async (page: Page) => {
  await page.goto(story);
  const trigger = page.getByRole("button", { name: "Search", exact: true });
  await expect(trigger).toBeVisible();
  return trigger;
};

const dialogOf = (page: Page) => page.getByRole("dialog", { name: "Search components" });

/** Ctrl+K, then wait for the field to take focus, so nothing is typed before it opens. */
const openByKey = async (page: Page) => {
  await page.keyboard.press("Control+k");
  await expect(dialogOf(page).getByRole("searchbox")).toBeFocused();
};

for (const shortcut of ["Control+k", "Meta+k"]) {
  /** Opens the story and presses the shortcut; returns the dialog and its field. */
  const openByShortcut = (page: Page) =>
    test.step(`open the story and press ${shortcut}`, async () => {
      await open(page);
      await page.keyboard.press(shortcut);
      const dialog = dialogOf(page);
      return { dialog, field: dialog.getByRole("searchbox", { name: "Search components" }) };
    });

  test(`${shortcut} opens it with focus in the field`, async ({ page }) => {
    const { dialog, field } = await openByShortcut(page);
    await test.step("the dialog is open with focus in the field", async () => {
      await expect(dialog).toBeVisible();
      await expect(field).toBeFocused();
    });
  });

  test(`${shortcut}, then "dia", lists Dialog then FieldDialog`, async ({ page }) => {
    const { dialog, field } = await openByShortcut(page);
    await test.step('type "dia"', async () => {
      await expect(field).toBeFocused();
      await page.keyboard.type("dia");
    });
    await test.step("Dialog comes first, then FieldDialog", async () => {
      const links = dialog.getByRole("link");
      await expect(links.nth(0)).toHaveAccessibleName(/^Dialog/);
      await expect(links.nth(1)).toHaveAccessibleName(/^FieldDialog/);
    });
  });

  test(`${shortcut} pressed again while open does nothing`, async ({ page }) => {
    const { field } = await openByShortcut(page);
    await test.step('type "dia"', async () => {
      await expect(field).toBeFocused();
      await page.keyboard.type("dia");
    });
    await test.step(`press ${shortcut} again: the field keeps focus and its text`, async () => {
      await page.keyboard.press(shortcut);
      await expect(field).toBeFocused();
      await expect(field).toHaveValue("dia");
    });
  });
}

test("Enter in the field follows the first result", async ({ page }) => {
  await test.step('open it and type "dia"', async () => {
    await open(page);
    await openByKey(page);
    await page.keyboard.type("dia");
    await expect(dialogOf(page).getByRole("link").first()).toBeVisible();
  });
  await test.step("press Enter: the first result's page opens", async () => {
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#dialog$/);
    await expect(dialogOf(page)).toBeHidden();
  });
});

/** Opens it by clicking the trigger, types "dia" and presses Escape; returns the trigger. */
const escapeFromField = async (page: Page) => {
  const trigger = await test.step('open it from the trigger and type "dia"', async () => {
    const opener = await open(page);
    await opener.click();
    await expect(dialogOf(page).getByRole("searchbox")).toBeFocused();
    await page.keyboard.type("dia");
    return opener;
  });
  await test.step("press Escape", async () => {
    await page.keyboard.press("Escape");
  });
  return trigger;
};

test("Esc closes it from the field with text in it", async ({ page }) => {
  await escapeFromField(page);
  await test.step("the dialog is closed", async () => {
    await expect(dialogOf(page)).toBeHidden();
  });
});

test("Esc from the field hands focus back to the trigger", async ({ page }) => {
  const trigger = await escapeFromField(page);
  await test.step("the trigger has focus", async () => {
    await expect(trigger).toBeFocused();
  });
});

test("ArrowDown moves from the field to the first link, then between the links, and ArrowUp back", async ({
  page,
}) => {
  const dialog = await test.step('open it and type "dia"', async () => {
    await open(page);
    await openByKey(page);
    await page.keyboard.type("dia");
    return dialogOf(page);
  });
  const links = dialog.getByRole("link");
  await test.step("ArrowDown reaches the first link, then the second", async () => {
    await page.keyboard.press("ArrowDown");
    await expect(links.nth(0)).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(links.nth(1)).toBeFocused();
  });
  await test.step("ArrowUp twice goes back to the field", async () => {
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("ArrowUp");
    await expect(dialog.getByRole("searchbox")).toBeFocused();
  });
});

/** Opens it by the shortcut; returns the dialog. */
const openSearch = (page: Page) =>
  test.step("open it", async () => {
    await open(page);
    await openByKey(page);
    return dialogOf(page);
  });

test('"zzz" says there are no results', async ({ page }) => {
  const dialog = await openSearch(page);
  await test.step("before typing it asks for a name", async () => {
    await expect(dialog.getByText("Type a name")).toBeVisible();
  });
  await test.step('type "dia", then replace it with "zzz"', async () => {
    await page.keyboard.type("dia");
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.type("zzz");
  });
  await test.step("it says there are no results and lists no link", async () => {
    await expect(dialog.getByText("No results for zzz")).toBeVisible();
    await expect(dialog.getByRole("status")).toHaveText("No results");
    await expect(dialog.getByRole("link")).toHaveCount(0);
  });
});

test("the live region reads the count", async ({ page }) => {
  const dialog = await openSearch(page);
  const status = dialog.getByRole("status");
  await test.step('type "dia"', async () => {
    await page.keyboard.type("dia");
  });
  await test.step("the live region reads the number of links", async () => {
    await expect(status).toHaveText(/^\d+ results?$/);
    const count = await dialog.getByRole("link").count();
    await expect(status).toHaveText(count === 1 ? "1 result" : `${count} results`);
  });
});
