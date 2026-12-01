import { expect, test, type Page } from "@playwright/test";
import { inOrder } from "../scripts/inOrder.js";
import { referenceTheme } from "./reference-theme.js";

async function open(page: Page, story: string) {
  await page.goto(`/iframe.html?id=${story}&viewMode=story&globals=theme:${referenceTheme}`);
  await page.getByRole("checkbox").first().waitFor();
}

test("a click on an unticked Checkbox in a Card toggles it", async ({ page }) => {
  const box = page.getByRole("checkbox", { name: "Weekly summary" });
  await test.step("open the story", async () => {
    await open(page, "forms-checkbox--in-card");
    await expect(box).not.toBeChecked();
  });
  await test.step("a click ticks it", async () => {
    await box.click();
    await expect(box).toBeChecked();
  });
  await test.step("a second click unticks it", async () => {
    await box.click();
    await expect(box).not.toBeChecked();
  });
});

test("a click on a ticked box in a Card or table row toggles it", async ({ page }) => {
  await test.step("open the story", async () => {
    await open(page, "forms-checkbox--in-card");
  });
  // Order matters: each box is clicked twice and checked before the next.
  await inOrder(["Email me when a shop I follow posts", "Select Hack Cove Finds"], async (name) =>
    test.step(`click "${name}" twice`, async () => {
      const box = page.getByRole("checkbox", { name });
      await expect(box).toBeChecked();
      await box.click();
      await expect(box).not.toBeChecked();
      await box.click();
      await expect(box).toBeChecked();
    }),
  );
});

test("Checkbox: clicking the label toggles it", async ({ page }) => {
  const box = page.getByRole("checkbox", { name: "Open now" });
  await test.step("open the story", async () => {
    await open(page, "forms-checkbox--unchecked");
  });
  await test.step("click the label", async () => {
    await page.getByText("Open now", { exact: true }).click();
  });
  await test.step("the box is ticked", async () => {
    await expect(box).toBeChecked();
  });
});

test("Checkbox: pressing Space toggles it", async ({ page }) => {
  const box = page.getByRole("checkbox", { name: "Open now" });
  await test.step("open the story and tick the box", async () => {
    await open(page, "forms-checkbox--unchecked");
    await page.getByText("Open now", { exact: true }).click();
  });
  await test.step("press Space on the box", async () => {
    await box.focus();
    await page.keyboard.press("Space");
  });
  await test.step("the box is unticked", async () => {
    await expect(box).not.toBeChecked();
  });
});

test("Checkbox: Tab moves keyboard focus onto it", async ({ page }) => {
  await test.step("open the story", async () => {
    await open(page, "forms-checkbox--unchecked");
  });
  await test.step("press Tab", async () => {
    await page.keyboard.press("Tab");
  });
  await test.step("the box has focus", async () => {
    await expect(page.getByRole("checkbox", { name: "Open now" })).toBeFocused();
  });
});
