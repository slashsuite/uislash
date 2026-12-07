import { expect, type Page, test } from "@playwright/test";

const story = (id: string) => `/iframe.html?id=${id}&viewMode=story`;

// Each modal keeps Tab inside it: from its last control Tab wraps to its first, and Shift+Tab from
// the first goes back to the last. Each story opens its modal on load. The Dialog's footer Cancel
// comes first and its Close last; the Drawer's header Close first and its footer Save last; the
// Lightbox, on its first photo (no Previous), its Close first and Next last.
for (const [modal, id, first, last] of [
  ["Dialog", "feedback-dialog--default", "Cancel", "Close"],
  ["Drawer", "feedback-drawer--default", "Close", "Save"],
  ["Lightbox", "feedback-lightbox--default", "Close", "Next"],
] as const) {
  test(`${modal}: Tab from the last control wraps to the first, and Shift+Tab back`, async ({
    page,
  }) => {
    const dialog = page.getByRole("dialog");
    await test.step("open the story", async () => {
      await page.goto(story(id));
      await expect(dialog).toBeVisible();
    });
    await test.step(`Tab from ${last} lands on ${first}, Shift+Tab goes back`, async () => {
      const from = dialog.getByRole("button", { name: last, exact: true });
      const to = dialog.getByRole("button", { name: first, exact: true });
      await from.focus();
      await page.keyboard.press("Tab");
      await expect(to).toBeFocused();
      await page.keyboard.press("Shift+Tab");
      await expect(from).toBeFocused();
    });
  });
}

const radio = (name: string, attributes = "") =>
  `<input type="radio" name="size" aria-label="${name}" ${attributes}>`;
const SPLIT = `${radio("Small")}<button type="button">Between</button>${radio("Large")}`;

/** Opens the Dialog story and puts `html` in it after its own controls, so its last stop is the html's. */
async function dialogEndingIn(page: Page, html: string) {
  const dialog = page.getByRole("dialog");
  await page.goto(story("feedback-dialog--default"));
  await expect(dialog).toBeVisible();
  await dialog.evaluate((el, added) => el.insertAdjacentHTML("beforeend", added), html);
  return dialog;
}

// A modal's Tab over radios is Chromium's own, except that it stays in the dialog. Each rule runs on
// a plain page first, so a Chromium that changes its mind fails there.
for (const [where, open] of [
  ["a plain page", (page: Page, html: string) => page.setContent(html)],
  ["a Dialog", dialogEndingIn],
] as const) {
  for (const [key, lands] of [
    ["Tab", "Large"],
    ["Shift+Tab", "Small"],
  ] as const) {
    test(`${where}: ${key} from a button that splits an untouched radio group lands on ${lands}`, async ({
      page,
    }) => {
      await open(page, SPLIT);
      await page.getByRole("button", { name: "Between" }).focus();
      await page.keyboard.press(key);
      await expect(page.getByRole("radio", { name: lands })).toBeFocused();
    });
  }

  for (const hidden of ["display: none", "visibility: hidden"]) {
    test(`${where}: a radio group whose checked radio is ${hidden} is reached through its others`, async ({
      page,
    }) => {
      await open(
        page,
        `<button type="button">Before</button>${radio("Small")}${radio("Medium", `checked style="${hidden}"`)}${radio("Large")}`,
      );
      await page.getByRole("button", { name: "Before" }).focus();
      await page.keyboard.press("Tab");
      await expect(page.getByRole("radio", { name: "Small" })).toBeFocused();
    });
  }
}

test("a plain page: Tab skips the rest of a split radio group once one of its radios had the focus", async ({
  page,
}) => {
  await page.setContent(`${SPLIT}<button type="button">After</button>`);
  await page.getByRole("radio", { name: "Small" }).focus();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Between" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "After" })).toBeFocused();
});

test("a Dialog: Tab wraps past the rest of a split radio group once one of its radios had the focus", async ({
  page,
}) => {
  const dialog = await dialogEndingIn(page, SPLIT);
  await dialog.getByRole("radio", { name: "Small" }).focus();
  await page.keyboard.press("Tab");
  await expect(dialog.getByRole("button", { name: "Between" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(dialog.getByRole("button", { name: "Cancel" })).toBeFocused();
});

for (const hidden of ["display: none", "visibility: hidden"]) {
  test(`a Dialog: Shift+Tab wraps to the last shown radio of a group whose checked radio is ${hidden}`, async ({
    page,
  }) => {
    const dialog = await dialogEndingIn(
      page,
      `${radio("Small")}${radio("Large")}${radio("Medium", `checked style="${hidden}"`)}`,
    );
    await dialog.getByRole("button", { name: "Cancel" }).focus();
    await page.keyboard.press("Shift+Tab");
    await expect(dialog.getByRole("radio", { name: "Large" })).toBeFocused();
  });
}
