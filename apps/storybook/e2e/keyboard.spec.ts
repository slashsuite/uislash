import { expect, test, type Page } from "@playwright/test";
import { inOrder } from "../scripts/inOrder.js";

const story = (id: string) => `/iframe.html?id=${id}&viewMode=story`;

test("Tabs: Tab enters the group on the current tab", async ({ page }) => {
  const tabs = page.getByRole("tab");
  await test.step("open the story", async () => {
    await page.goto(story("navigation-tabs--default"));
    await expect(tabs.nth(0)).toHaveAttribute("aria-selected", "true");
  });
  await test.step("press Tab: the current tab has focus", async () => {
    await page.keyboard.press("Tab");
    await expect(tabs.nth(0)).toBeFocused();
  });
});

/** The Drawer story, which opens it on load. */
async function openDrawer(page: Page) {
  await page.goto(story("feedback-drawer--default"));
  const drawer = page.getByRole("dialog", { name: "HC-65 · Tabs" });
  await expect(drawer).toBeVisible();
  return drawer;
}

test("Drawer: focus stays inside", async ({ page }) => {
  await test.step("open the story", async () => {
    await openDrawer(page);
  });
  await test.step("Tab never reaches the page behind", async () => {
    // The page behind is inert and Tab wraps inside the drawer: never the Open button.
    const behind = page.getByRole("button", { name: "Open", exact: true });
    // Order matters: each Tab is pressed and checked before the next.
    await inOrder(
      Array.from({ length: 6 }, () => "Tab"),
      async (key) => {
        await page.keyboard.press(key);
        await expect(behind).not.toBeFocused();
      },
    );
  });
});

test("Drawer: Esc closes it", async ({ page }) => {
  const drawer = await test.step("open the story", async () => openDrawer(page));
  await test.step("focus the Close button", async () => {
    await drawer.getByRole("button", { name: "Close" }).focus();
    await expect(drawer.getByRole("button", { name: "Close" })).toBeFocused();
  });
  await test.step("press Esc: the drawer closes", async () => {
    await page.keyboard.press("Escape");
    await expect(drawer).toBeHidden();
  });
});

test("Drawer: the scrim closes it", async ({ page }) => {
  const drawer = await test.step("open the story", async () => openDrawer(page));
  await test.step("click the scrim: the drawer closes", async () => {
    await page.mouse.click(20, 300);
    await expect(drawer).toBeHidden();
  });
});

test("Drawer: its Close button closes it", async ({ page }) => {
  const drawer = await test.step("open the story", async () => openDrawer(page));
  await test.step("click Close: the drawer closes", async () => {
    await page.getByRole("button", { name: "Close" }).click();
    await expect(drawer).toBeHidden();
  });
});

test("Drawer: its Open button opens it", async ({ page }) => {
  const drawer = await test.step("open the story and close the drawer", async () => {
    const opened = await openDrawer(page);
    await page.keyboard.press("Escape");
    return opened;
  });
  await test.step("click Open: the drawer opens", async () => {
    await page.getByRole("button", { name: "Open" }).click();
    await expect(drawer).toBeVisible();
  });
});

test("Dialog: Tab from the last control wraps to the first, and Shift+Tab back", async ({
  page,
}) => {
  const dialog = page.getByRole("dialog");
  await test.step("open the story", async () => {
    await page.goto(story("feedback-dialog--default"));
    await expect(dialog).toBeVisible();
  });
  await test.step("Tab from Close lands on Cancel, Shift+Tab goes back", async () => {
    // The close button comes last in the keyboard order, Cancel first.
    const close = dialog.getByRole("button", { name: "Close" });
    const cancel = dialog.getByRole("button", { name: "Cancel" });
    await close.focus();
    await page.keyboard.press("Tab");
    await expect(cancel).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(close).toBeFocused();
  });
});

test("ConfirmDialog: Esc cancels it and gives the focus back to its button", async ({ page }) => {
  const dialog = page.getByRole("alertdialog", { name: "Delete build?" });
  const gone = page.getByRole("alertdialog", { includeHidden: true });
  const opener = page.getByRole("button", { name: "Delete build" });
  await test.step("open the story: press Esc on the dialog it opens on load", async () => {
    await page.goto(story("feedback-confirmdialog--default"));
    // The story opens it on load; Esc cancels that one, then its button opens it again.
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(gone).toHaveCount(0);
  });
  await test.step("open it from its button", async () => {
    await opener.click();
    await expect(dialog).toBeVisible();
  });
  await test.step("press Esc: it is gone and the button has focus", async () => {
    await page.keyboard.press("Escape");
    await expect(gone).toHaveCount(0);
    await expect(opener).toBeFocused();
  });
});

/** The Lightbox story, which opens it on load. */
async function openLightbox(page: Page) {
  await page.goto(story("feedback-lightbox--default"));
  const viewer = page.getByRole("dialog", { name: /^Photo \d of 3$/ });
  await expect(viewer).toBeVisible();
  return viewer;
}

test("Lightbox: the arrows step", async ({ page }) => {
  const viewer = await test.step("open the story", async () => {
    const opened = await openLightbox(page);
    await expect(opened.getByText("1 of 3")).toBeVisible();
    return opened;
  });
  await test.step("ArrowRight steps forward", async () => {
    await page.keyboard.press("ArrowRight");
    await expect(viewer.getByText("2 of 3")).toBeVisible();
  });
  await test.step("ArrowLeft steps back", async () => {
    await page.keyboard.press("ArrowLeft");
    await expect(viewer.getByText("1 of 3")).toBeVisible();
  });
});

test("Lightbox: Esc closes it", async ({ page }) => {
  const viewer = await test.step("open the story", async () => openLightbox(page));
  await test.step("press Esc: the viewer closes", async () => {
    await page.keyboard.press("Escape");
    await expect(viewer).toBeHidden();
  });
});

test("Lightbox: the scrim closes it", async ({ page }) => {
  const viewer = await test.step("open the story", async () => openLightbox(page));
  await test.step("click the scrim: the viewer closes", async () => {
    await page.mouse.click(20, 400);
    await expect(viewer).toBeHidden();
  });
});

test("Lightbox: a click on the photo does not close it", async ({ page }) => {
  const viewer = await test.step("open the story", async () => openLightbox(page));
  await test.step("click the photo: the viewer stays", async () => {
    await viewer.getByRole("img").click();
    await expect(viewer).toBeVisible();
  });
});

test("Lightbox: View photos opens it", async ({ page }) => {
  const viewer = await test.step("open the story and close the viewer", async () => {
    const opened = await openLightbox(page);
    await page.keyboard.press("Escape");
    return opened;
  });
  await test.step("click View photos: the viewer opens", async () => {
    await page.getByRole("button", { name: "View photos" }).click();
    await expect(viewer).toBeVisible();
  });
});

test("TableEditCell: Enter opens the editor", async ({ page }) => {
  await test.step("open the story and focus a value", async () => {
    await page.goto(story("data-table--inline-edit"));
    await page.getByRole("button", { name: "Groceries Edit category" }).focus();
  });
  await test.step("press Enter: the editor has focus", async () => {
    await page.keyboard.press("Enter");
    await expect(page.getByRole("combobox", { name: "Category" })).toBeFocused();
  });
});

test("TableEditCell: Esc returns the focus to the value", async ({ page }) => {
  const value = page.getByRole("button", { name: "Groceries Edit category" });
  const select = page.getByRole("combobox", { name: "Category" });
  await test.step("open the editor with Enter", async () => {
    await page.goto(story("data-table--inline-edit"));
    await value.focus();
    await page.keyboard.press("Enter");
    await expect(select).toBeFocused();
  });
  await test.step("press Esc: the editor closes and the value has focus", async () => {
    await page.keyboard.press("Escape");
    await expect(select).toHaveCount(0);
    await expect(value).toBeFocused();
  });
});

test("TableEditCell: Space opens the editor too, and a save returns the focus to the new value", async ({
  page,
}) => {
  await test.step("open the story and focus a value", async () => {
    await page.goto(story("data-table--inline-edit"));
    await page.getByRole("button", { name: "Groceries Edit category" }).focus();
  });
  await test.step("press Space and pick Transport", async () => {
    await page.keyboard.press("Space");
    await page.getByRole("combobox", { name: "Category" }).selectOption("Transport");
  });
  await test.step("the new value has focus", async () => {
    await expect(page.getByRole("button", { name: "Transport Edit category" })).toBeFocused();
  });
});

test("TableEditCell: a click on the editor's own button saves", async ({ page }) => {
  await test.step("open the note's editor", async () => {
    await page.goto(story("data-table--inline-edit"));
    await page.getByRole("button", { name: "Weekly shop Edit note" }).click();
  });
  await test.step("type a new note", async () => {
    const input = page.getByRole("textbox", { name: "Note" });
    await expect(input).toBeFocused();
    await input.fill("Monthly shop");
  });
  await test.step("click Save: the new value has focus", async () => {
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByRole("button", { name: "Monthly shop Edit note" })).toBeFocused();
  });
});

test("TableEditCell: a press outside closes the editor without a save", async ({ page }) => {
  await test.step("open the note's editor and type", async () => {
    await page.goto(story("data-table--inline-edit"));
    await page.getByRole("button", { name: "Weekly shop Edit note" }).click();
    await page.getByRole("textbox", { name: "Note" }).fill("Monthly shop");
  });
  await test.step("press another cell: the editor closes and the old value stays", async () => {
    await page.getByRole("cell", { name: "Woolworths" }).click();
    await expect(page.getByRole("textbox", { name: "Note" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Weekly shop Edit note" })).toBeVisible();
  });
});

/** The InlineEdit-in-a-cell story, with its category value focused. */
async function focusCellValue(page: Page) {
  await page.goto(story("data-table--inline-edit-in-cell"));
  const value = page.getByRole("button", { name: "Groceries Edit category" });
  await value.focus();
  return value;
}

test("InlineEdit in a cell: Enter opens the editor", async ({ page }) => {
  await test.step("open the story and focus a value", async () => {
    await focusCellValue(page);
  });
  await test.step("press Enter: the editor has focus", async () => {
    await page.keyboard.press("Enter");
    await expect(page.getByRole("combobox", { name: "Category" })).toBeFocused();
  });
});

test("InlineEdit in a cell: the cell keeps its other content", async ({ page }) => {
  await test.step("open the editor with Enter", async () => {
    await focusCellValue(page);
    await page.keyboard.press("Enter");
  });
  await test.step("the cell's other content still shows", async () => {
    await expect(page.getByText("Card ending 4417")).toBeVisible();
  });
});

test("InlineEdit in a cell: Esc returns the focus", async ({ page }) => {
  const select = page.getByRole("combobox", { name: "Category" });
  const value = await test.step("open the editor with Enter", async () => {
    const focused = await focusCellValue(page);
    await page.keyboard.press("Enter");
    await expect(select).toBeFocused();
    return focused;
  });
  await test.step("press Esc: the editor closes and the value has focus", async () => {
    await page.keyboard.press("Escape");
    await expect(select).toHaveCount(0);
    await expect(value).toBeFocused();
  });
});

test("InlineEdit in a cell: a save returns the focus", async ({ page }) => {
  await test.step("open the story and focus a value", async () => {
    await focusCellValue(page);
  });
  await test.step("press Space and pick Transport", async () => {
    await page.keyboard.press("Space");
    await page.getByRole("combobox", { name: "Category" }).selectOption("Transport");
  });
  await test.step("the new value has focus", async () => {
    await expect(
      page.getByRole("button", { name: "Transport Edit category" }).first(),
    ).toBeFocused();
  });
});
