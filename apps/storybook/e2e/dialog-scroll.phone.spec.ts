import { expect, test, type Page } from "@playwright/test";
import { referenceTheme } from "./reference-theme.js";

/**
 * On a phone, a windowed Dialog is capped to the screen and scrolls its body, so a tall one keeps its
 * title and its footer on screen.
 */
const open = async (page: Page, id: string) => {
  await page.goto(`/iframe.html?id=${id}&viewMode=story&globals=theme:${referenceTheme}`);
  const modal = page.getByRole("dialog");
  await expect(modal).toBeVisible();
  // The slide-in has finished: every animation on the dialog has settled, so it is where it will stay.
  await modal.evaluate((el) =>
    Promise.all(el.getAnimations({ subtree: true }).map((animation) => animation.finished)),
  );
  return modal;
};

test("Tall: the footer button is fully on screen", async ({ page }) => {
  const { modal, accept } = await test.step("open the story", async () => {
    const dialog = await open(page, "feedback-dialog--tall");
    return { modal: dialog, accept: dialog.getByRole("button", { name: "Accept" }) };
  });
  await test.step("the title and the footer button are fully on screen", async () => {
    await expect(modal.getByRole("heading", { name: "Terms of service" })).toBeInViewport({
      ratio: 1,
    });
    await expect(accept).toBeInViewport({ ratio: 1 });
  });
  await test.step("scroll the body to its last line", async () => {
    await modal.getByText(/^14\./).scrollIntoViewIfNeeded();
  });
  await test.step("a click on the footer button closes the dialog", async () => {
    await accept.click();
    await expect(modal).toBeHidden();
  });
});

test("Tall: the body's last line is reached by scrolling the body", async ({ page }) => {
  const { modal, accept, last } = await test.step("open the story", async () => {
    const dialog = await open(page, "feedback-dialog--tall");
    return {
      modal: dialog,
      accept: dialog.getByRole("button", { name: "Accept" }),
      last: dialog.getByText(/^14\./),
    };
  });
  await test.step("the last line is below the body's edge", async () => {
    await expect(last).not.toBeInViewport({ ratio: 1 });
  });
  await test.step("scroll to the last line", async () => {
    await last.scrollIntoViewIfNeeded();
  });
  await test.step("the last line, the footer button and the title are all on screen", async () => {
    await expect(last).toBeInViewport({ ratio: 1 });
    await expect(accept).toBeInViewport({ ratio: 1 });
    await expect(modal.getByRole("heading", { name: "Terms of service" })).toBeInViewport({
      ratio: 1,
    });
  });
});

// Each story with what must stay fully on screen beside the footer's buttons: the error's alert.
for (const { id, also } of [
  { id: "feedback-dialog--tall-form", also: [] },
  { id: "feedback-dialog--tall-form-error", also: ["alert"] },
  { id: "feedback-dialog--focus-at-the-bottom", also: [] },
] as const) {
  test(`${id}: the footer stays on screen`, async ({ page }) => {
    const modal = await test.step("open the story", async () => open(page, id));
    await test.step("the footer's buttons and what goes with them are fully on screen", async () => {
      await expect(modal.getByRole("button", { name: "Accept" })).toBeInViewport({ ratio: 1 });
      await expect(modal.getByRole("button", { name: "Cancel" })).toBeInViewport({ ratio: 1 });
      await Promise.all(
        also.map((role) => expect(modal.getByRole(role)).toBeInViewport({ ratio: 1 })),
      );
    });
  });
}
