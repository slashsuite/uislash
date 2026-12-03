import { expect, test } from "@playwright/test";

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
