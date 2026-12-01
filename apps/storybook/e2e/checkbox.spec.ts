import { expect, test, type Page } from "@playwright/test";
import { referenceTheme } from "./reference-theme.js";

async function open(page: Page, story: string) {
  await page.goto(`/iframe.html?id=${story}&viewMode=story&globals=theme:${referenceTheme}`);
  await page.getByRole("checkbox").first().waitFor();
}

test("a click on an unticked Checkbox in a Card toggles it", async ({ page }) => {
  await open(page, "forms-checkbox--in-card");
  const box = page.getByRole("checkbox", { name: "Weekly summary" });
  await expect(box).not.toBeChecked();
  await box.click();
  await expect(box).toBeChecked();
  await box.click();
  await expect(box).not.toBeChecked();
});

test("a click on a ticked box in a Card or table row toggles it", async ({ page }) => {
  await open(page, "forms-checkbox--in-card");
  for (const name of ["Email me when a shop I follow posts", "Select Hack Cove Finds"]) {
    const box = page.getByRole("checkbox", { name });
    await expect(box).toBeChecked();
    await box.click();
    await expect(box).not.toBeChecked();
    await box.click();
    await expect(box).toBeChecked();
  }
});

test("Checkbox: clicking the label or pressing Space toggles it", async ({ page }) => {
  await open(page, "forms-checkbox--unchecked");
  const box = page.getByRole("checkbox", { name: "Open now" });
  await page.getByText("Open now", { exact: true }).click();
  await expect(box).toBeChecked();
  await box.focus();
  await page.keyboard.press("Space");
  await expect(box).not.toBeChecked();
});

test("Checkbox: Tab moves keyboard focus onto it", async ({ page }) => {
  await open(page, "forms-checkbox--unchecked");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("checkbox", { name: "Open now" })).toBeFocused();
});
