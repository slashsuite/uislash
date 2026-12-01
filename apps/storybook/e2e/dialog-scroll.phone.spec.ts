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

test("Tall: the footer button is fully on screen and the body's last line is reached by scrolling the body", async ({
  page,
}) => {
  const modal = await open(page, "feedback-dialog--tall");
  const accept = modal.getByRole("button", { name: "Accept" });
  const last = modal.getByText(/^14\./);

  await expect(modal.getByRole("heading", { name: "Terms of service" })).toBeInViewport({
    ratio: 1,
  });
  await expect(accept).toBeInViewport({ ratio: 1 });
  // The last line is below the body's edge until the body is scrolled.
  await expect(last).not.toBeInViewport({ ratio: 1 });

  await last.scrollIntoViewIfNeeded();
  await expect(last).toBeInViewport({ ratio: 1 });
  await expect(accept).toBeInViewport({ ratio: 1 });
  await expect(modal.getByRole("heading", { name: "Terms of service" })).toBeInViewport({
    ratio: 1,
  });

  // The footer button is not covered: a real click lands on it and closes the dialog.
  await accept.click();
  await expect(modal).toBeHidden();
});

// Each story with what must stay fully on screen beside the footer's buttons: the error's alert.
for (const { id, also } of [
  { id: "feedback-dialog--tall-form", also: [] },
  { id: "feedback-dialog--tall-form-error", also: ["alert"] },
  { id: "feedback-dialog--focus-at-the-bottom", also: [] },
] as const) {
  test(`${id}: the footer stays on screen`, async ({ page }) => {
    const modal = await open(page, id);
    await expect(modal.getByRole("button", { name: "Accept" })).toBeInViewport({ ratio: 1 });
    await expect(modal.getByRole("button", { name: "Cancel" })).toBeInViewport({ ratio: 1 });
    for (const role of also) await expect(modal.getByRole(role)).toBeInViewport({ ratio: 1 });
  });
}
