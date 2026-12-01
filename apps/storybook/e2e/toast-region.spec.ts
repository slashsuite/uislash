import { expect, test, type Page } from "@playwright/test";

const story = (id: string) => `/iframe.html?id=${id}&viewMode=story`;

// The hide is a CSS animation, eight seconds and a fade; the spec finishes it rather than waiting
// for it, which proves the keyframes run and their end reaches `onDismiss`.
const finishAnimations = async (page: Page) =>
  page.evaluate(() => {
    for (const animation of document.getAnimations()) animation.finish();
  });

/** Opens the saved-toast story under `reducedMotion`, saves, and finds the toast's parts. */
async function save(page: Page, reducedMotion: "no-preference" | "reduce") {
  await page.emulateMedia({ reducedMotion });
  await page.goto(story("feedback-toast--do-saved"));
  await page.getByRole("button", { name: "Save" }).click();
  const region = page.getByRole("region", { name: "Notifications" });
  return {
    status: region.getByRole("status"),
    // The status reads the toast as text, so the toast on screen is found by its own close button.
    toast: region.getByRole("button", { name: "Dismiss" }),
  };
}

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test(`a saved toast is announced in the status (${reducedMotion} motion)`, async ({ page }) => {
    const { status, toast } = await test.step("open the story and save", async () =>
      save(page, reducedMotion));
    await test.step("the status reads the toast and the toast shows", async () => {
      await expect(status).toContainText("Saved");
      await expect(toast).toBeVisible();
    });
  });

  test(`a saved toast leaves at its animation's end (${reducedMotion} motion)`, async ({
    page,
  }) => {
    const { status, toast } = await test.step("open the story and save", async () =>
      save(page, reducedMotion));
    await test.step("finish the animations", async () => {
      await toast.waitFor();
      await finishAnimations(page);
    });
    await test.step("the toast is gone and the status is empty", async () => {
      await expect(toast).toHaveCount(0);
      await expect(status).toHaveText("");
    });
  });
}

test("a toast with an action stays when the animations finish", async ({ page }) => {
  const toast = page.getByText("Update available", { exact: true });
  await test.step("open the story", async () => {
    await page.goto(story("feedback-toast--do-action"));
    await expect(toast).toBeVisible();
  });
  await test.step("finish the animations", async () => {
    await finishAnimations(page);
  });
  await test.step("the toast stays and its action is announced", async () => {
    await expect(toast).toBeVisible();
    await expect(page.getByRole("status")).toHaveText(/Update available\. .*Actions available/);
  });
});

test("Dismiss removes a toast with an action", async ({ page }) => {
  const toast = page.getByText("Update available", { exact: true });
  await test.step("open the story", async () => {
    await page.goto(story("feedback-toast--do-action"));
    await toast.waitFor();
  });
  await test.step("click Dismiss", async () => {
    await page.getByRole("button", { name: "Dismiss" }).click();
  });
  await test.step("the toast is gone", async () => {
    await expect(toast).toHaveCount(0);
  });
});
