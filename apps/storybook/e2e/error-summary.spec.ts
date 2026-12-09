import { expect, test, type Page } from "@playwright/test";
import { referenceTheme } from "./reference-theme.js";

async function open(page: Page) {
  await page.goto(
    `/iframe.html?id=forms-errorsummary--in-form-layout&viewMode=story&globals=theme:${referenceTheme}`,
  );
  await page.getByRole("heading", { name: "There is a problem" }).waitFor();
}

test("the summary has the focus when the form opens with errors", async ({ page }) => {
  await open(page);
  await expect(page.getByRole("region", { name: "There is a problem" })).toBeFocused();
});

test("clicking a summary link focuses its field", async ({ page }) => {
  await open(page);
  await page.getByRole("link", { name: "Enter a postcode" }).click();
  await expect(page.getByRole("textbox", { name: "Postcode" })).toBeFocused();
});

test("Enter on a summary link focuses its field", async ({ page }) => {
  await open(page);
  await page.getByRole("link", { name: "Enter an email address with an @" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("textbox", { name: "Email" })).toBeFocused();
});
