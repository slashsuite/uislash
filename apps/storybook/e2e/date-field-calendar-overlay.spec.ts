import { expect, test, type Page } from "@playwright/test";

// A modal <dialog> makes everything outside it inert, and react-aria portals the calendar to
// <body>: the calendar must still open, take focus and pick a day.

/** Opens the story and clicks the DateField's calendar button inside the modal. */
async function openCalendar(page: Page, story: string, title = "Mark as paid") {
  await page.goto(`/iframe.html?id=${story}&viewMode=story&globals=theme:default`);
  const modal = page.getByRole("dialog", { name: title });
  await expect(modal).toBeVisible();
  await modal.getByRole("button", { name: /^Calendar/ }).click();
  return { modal, calendar: page.getByRole("grid") };
}

for (const [story, label] of [
  ["forms-datefield--in-dialog", "Dialog"],
  ["forms-datefield--in-drawer", "Drawer"],
] as const) {
  test(`DateField calendar in a ${label} opens its calendar`, async ({ page }) => {
    const { calendar } = await test.step("open the calendar", async () =>
      openCalendar(page, story));
    await test.step("the calendar is wholly on screen", async () => {
      await expect(calendar).toBeVisible();
      // Not clipped by the modal's own overflow: all of it is on screen, not just reachable by scrolling.
      await expect(calendar).toBeInViewport({ ratio: 1 });
    });
  });

  test(`DateField calendar in a ${label} picks a day`, async ({ page }) => {
    const { modal, calendar } = await test.step("open the calendar", async () =>
      openCalendar(page, story));
    await test.step("click the 15th", async () => {
      // Reachable by a real pointer: the click lands on the cell, not on the modal's inert layer.
      await calendar
        .getByRole("gridcell", { name: /\b15\b/ })
        .first()
        .click();
    });
    await test.step("the field shows the day and the calendar closes", async () => {
      await expect(modal.getByRole("spinbutton", { name: /day/i })).toHaveText("15");
      await expect(calendar).toBeHidden();
    });
    await test.step("the modal stays open", async () => {
      await expect(modal).toBeVisible();
    });
  });
}

test("DateTimeField calendar in a Dialog picks a day and keeps the time", async ({ page }) => {
  const { modal, calendar } = await test.step("open the calendar", async () =>
    openCalendar(page, "forms-datetimefield--in-dialog", "Book a slot"));
  await test.step("the calendar is wholly on screen", async () => {
    await expect(calendar).toBeInViewport({ ratio: 1 });
  });
  await test.step("click the 15th", async () => {
    await calendar
      .getByRole("gridcell", { name: /\b15\b/ })
      .first()
      .click();
  });
  await test.step("the field shows the day with its time, and the modal stays open", async () => {
    await expect(modal.getByRole("spinbutton", { name: /day/i })).toHaveText("15");
    await expect(modal.getByRole("spinbutton", { name: /minute/i })).toHaveText("05");
    await expect(calendar).toBeHidden();
    await expect(modal).toBeVisible();
  });
});
