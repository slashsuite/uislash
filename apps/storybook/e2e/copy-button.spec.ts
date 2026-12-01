import { expect, test, type Page } from "@playwright/test";

const story = (id: string) => `/iframe.html?id=${id}&viewMode=story`;

/** The CopyButton story with no clipboard, its Copy button pressed. */
async function copyWithNoClipboard(page: Page) {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: undefined });
  });
  await page.goto(story("actions-copybutton--default"));
  const button = page.getByRole("button", { name: "Copy", exact: true });
  await button.click();
  return button;
}

/** End the two-second run now rather than wait it out. */
const finishAnimations = (page: Page) =>
  page.evaluate(() => document.getAnimations().forEach((run) => run.finish()));

test("a missing clipboard does not throw", async ({ page }) => {
  const errors: string[] = [];
  await test.step("press Copy with no clipboard", async () => {
    page.on("pageerror", (error) => errors.push(error.message));
    const button = await copyWithNoClipboard(page);
    await expect(button.getByText("Failed", { exact: true })).toBeVisible();
  });
  await test.step("the run ends and nothing threw", async () => {
    await finishAnimations(page);
    await expect(page.getByRole("status")).toHaveText("");
    expect(errors).toEqual([]);
  });
});

test("a missing clipboard shows the failure", async ({ page }) => {
  const button = await test.step("press Copy with no clipboard", async () =>
    copyWithNoClipboard(page));
  await test.step("the label reads Failed", async () => {
    await expect(button.getByText("Failed", { exact: true })).toBeVisible();
    await expect(button.getByText("Copy", { exact: true })).toBeHidden();
    await expect(button.getByText("Copied", { exact: true })).toBeHidden();
  });
  await test.step("the run ends: the label comes back", async () => {
    await finishAnimations(page);
    await expect(button.getByText("Copy", { exact: true })).toBeVisible();
  });
});

test("a missing clipboard announces the failure", async ({ page }) => {
  await test.step("press Copy with no clipboard", async () => {
    await copyWithNoClipboard(page);
  });
  await test.step("the status announces Failed", async () => {
    await expect(page.getByRole("status")).toHaveText("Failed");
  });
  await test.step("the run ends: the region empties", async () => {
    await finishAnimations(page);
    await expect(page.getByRole("status")).toHaveText("");
  });
});
