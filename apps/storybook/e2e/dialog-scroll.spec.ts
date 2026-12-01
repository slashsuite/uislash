import { expect, test, type Locator, type Page } from "@playwright/test";

/**
 * A windowed Dialog is capped to the viewport and scrolls its body, so a tall one keeps its title
 * and its footer on screen. Run here at a desktop height (720px), and on the phone in
 * dialog-scroll.phone.spec.ts.
 */
const desktop = { width: 1280, height: 720 };

const open = async (page: Page, id: string, size: typeof desktop) => {
  await page.setViewportSize({ width: size.width, height: size.height });
  await page.goto(`/iframe.html?id=${id}&viewMode=story`);
  const modal = page.getByRole("dialog");
  await expect(modal).toBeVisible();
  // The slide-in has finished: every animation on the dialog has settled, so it is where it will stay.
  await modal.evaluate((el) =>
    Promise.all(el.getAnimations({ subtree: true }).map((animation) => animation.finished)),
  );
  return modal;
};

/** The body's own tab stop: a group named by the dialog's title, there only while it holds one. */
const bodyStop = (modal: Locator, title: string) => modal.getByRole("group", { name: title });

test("Tall, 720px high: the footer button is fully on screen", async ({ page }) => {
  const modal = await test.step("open the story", () =>
    open(page, "feedback-dialog--tall", desktop));
  const accept = modal.getByRole("button", { name: "Accept" });
  const last = modal.getByText(/^14\./);

  await test.step("the title and the footer button are fully on screen", async () => {
    await expect(modal.getByRole("heading", { name: "Terms of service" })).toBeInViewport({
      ratio: 1,
    });
    await expect(accept).toBeInViewport({ ratio: 1 });
  });

  await test.step("scroll the body to its last line", async () => {
    await last.scrollIntoViewIfNeeded();
  });

  await test.step("the footer button and the title are still fully on screen", async () => {
    await expect(accept).toBeInViewport({ ratio: 1 });
    await expect(modal.getByRole("heading", { name: "Terms of service" })).toBeInViewport({
      ratio: 1,
    });
  });

  await test.step("a real click on the footer button closes the dialog", async () => {
    await accept.click();
    await expect(modal).toBeHidden();
  });
});

test("Tall, 720px high: the body's last line is reached by scrolling the body", async ({
  page,
}) => {
  const modal = await test.step("open the story", () =>
    open(page, "feedback-dialog--tall", desktop));
  const last = modal.getByText(/^14\./);

  await test.step("the last line is below the body's edge", async () => {
    await expect(last).not.toBeInViewport({ ratio: 1 });
  });

  await test.step("scroll the body to its last line", async () => {
    await last.scrollIntoViewIfNeeded();
    await expect(last).toBeInViewport({ ratio: 1 });
  });
});

// Each story with what must stay fully on screen beside the footer's buttons: the error's alert.
for (const { id, also } of [
  { id: "feedback-dialog--tall-form", also: [] },
  { id: "feedback-dialog--tall-form-error", also: ["alert"] },
  { id: "feedback-dialog--focus-at-the-bottom", also: [] },
] as const) {
  test(`${id}, 720px high: the footer stays on screen`, async ({ page }) => {
    const modal = await test.step("open the story", () => open(page, id, desktop));
    await test.step("the footer is fully on screen", async () => {
      await expect(modal.getByRole("button", { name: "Accept" })).toBeInViewport({ ratio: 1 });
      await expect(modal.getByRole("button", { name: "Cancel" })).toBeInViewport({ ratio: 1 });
      await Promise.all(
        also.map((role) => expect(modal.getByRole(role)).toBeInViewport({ ratio: 1 })),
      );
    });
  });
}

test("a tall body of plain text is reached by Tab", async ({ page }) => {
  const modal = await test.step("open the story", () =>
    open(page, "feedback-dialog--tall", desktop));
  const body = bodyStop(modal, "Terms of service");

  await test.step("the body is a tab stop", async () => {
    await expect(body).toHaveAttribute("tabindex", "0");
  });

  await test.step("Shift+Tab from the footer reaches the body, and Tab leaves it", async () => {
    // The footer's first button has first focus (the body had no tab stop when the dialog opened),
    // and the body is the stop before it.
    await modal.getByRole("button", { name: "Cancel" }).focus();
    await page.keyboard.press("Shift+Tab");
    await expect(body).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(modal.getByRole("button", { name: "Cancel" })).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(body).toBeFocused();
  });
});

test("a tall body of plain text scrolls with ArrowDown", async ({ page }) => {
  const modal = await test.step("open the story", () =>
    open(page, "feedback-dialog--tall", desktop));
  const body = bodyStop(modal, "Terms of service");

  await test.step("tab back from the footer to the body", async () => {
    await modal.getByRole("button", { name: "Cancel" }).focus();
    await page.keyboard.press("Shift+Tab");
  });

  const top = () => body.evaluate((el) => el.scrollTop);
  await test.step("ArrowDown scrolls the body", async () => {
    expect(await top()).toBe(0);
    await page.keyboard.press("ArrowDown");
    await expect.poll(top).toBeGreaterThan(0);
  });
});

test("a tall form still opens with focus on its first field", async ({ page }) => {
  const modal = await test.step("open the story", () =>
    open(page, "feedback-dialog--tall-form", desktop));
  await test.step("the first field has focus", async () => {
    await expect(modal.getByLabel("Name")).toBeFocused();
  });
});

test("a tall form's body takes no tab stop", async ({ page }) => {
  const modal = await test.step("open the story", () =>
    open(page, "feedback-dialog--tall-form", desktop));
  await test.step("the body is not a tab stop", async () => {
    await expect(bodyStop(modal, "New segment")).toHaveCount(0);
  });
});

test("a short dialog's body takes no tab stop", async ({ page }) => {
  const modal = await test.step("open the story", () =>
    open(page, "feedback-dialog--default", desktop));
  await test.step("the body is not a tab stop", async () => {
    await expect(bodyStop(modal, "Delete build")).toHaveCount(0);
  });
});

test("a short dialog keeps its first focus where it is", async ({ page }) => {
  const modal = await test.step("open the story", () =>
    open(page, "feedback-dialog--default", desktop));
  await test.step("Cancel has focus", async () => {
    await expect(modal.getByRole("button", { name: "Cancel" })).toBeFocused();
  });
});

test("a body that grows past the cap gains the tab stop, and loses it when it fits again", async ({
  page,
}) => {
  const modal = await test.step("open the story", () =>
    open(page, "feedback-dialog--tall", desktop));
  const body = bodyStop(modal, "Terms of service");
  await test.step("the tall body is a tab stop", async () => {
    await expect(body).toHaveAttribute("tabindex", "0");
  });
  await test.step("make the window tall enough to fit it: the tab stop goes", async () => {
    await page.setViewportSize({ width: 1280, height: 4000 });
    await expect(bodyStop(modal, "Terms of service")).toHaveCount(0);
  });
  await test.step("shrink the window again: the tab stop is back", async () => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await expect(body).toHaveAttribute("tabindex", "0");
  });
});
