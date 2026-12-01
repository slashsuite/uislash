import { expect, test, type Page } from "@playwright/test";
import { referenceTheme } from "./reference-theme.js";

// A button ListRow is a div with its button stretched over it, so a link in `trailing` sits above
// that button: a tap on the row runs the row's action, a tap on the link follows the link only.

async function open(page: Page) {
  await page.goto(
    `/iframe.html?id=data-listrow--button-row-with-link&viewMode=story&globals=theme:${referenceTheme}`,
  );
  await page.getByRole("button", { name: "Grace" }).waitFor();
}

test("a tap on the row selects it", async ({ page }) => {
  const row = page.getByRole("button", { name: "Grace" });
  const status = page.getByText(/^Selected: /);
  await test.step("open the story", async () => {
    await open(page);
    await expect(status).toHaveText("Selected: none");
  });
  await test.step("tap the row's label", async () => {
    // The label's own text is under the stretched button: a real mouse click on it is a click on
    // the row. `force` skips Playwright's own check that the text is the topmost element, since the
    // point of the test is that the row's button is.
    await page.getByText("Grace", { exact: true }).click({ force: true });
  });
  await test.step("the row is selected", async () => {
    await expect(status).toHaveText("Selected: Grace");
    await expect(row).toHaveAttribute("aria-current", "true");
  });
});

test("a tap on its trailing link follows the link only", async ({ page }) => {
  const row = page.getByRole("button", { name: "Grace" });
  const status = page.getByText(/^Selected: /);
  await test.step("open the story", async () => {
    await open(page);
  });
  await test.step("the link is not part of the row button", async () => {
    // The trailing link is not part of the row button's name, and no link sits inside a button.
    await expect(row).toHaveAccessibleName("Grace");
    await expect(page.getByRole("button").getByRole("link")).toHaveCount(0);
    await expect(page.getByRole("link").getByRole("button")).toHaveCount(0);
  });
  await test.step("select the first row", async () => {
    await page.getByText("Grace", { exact: true }).click({ force: true });
  });
  await test.step("tap the second row's link", async () => {
    // The second row's link: it is lifted above its row's button, so the click lands on it.
    await page.getByRole("link", { name: "View" }).nth(1).click();
  });
  await test.step("the link is followed and the selection stays", async () => {
    await expect(page).toHaveURL(/#\/shop-ada$/);
    await expect(status).toHaveText("Selected: Grace");
  });
});

test("Tab reaches both the row and its trailing link", async ({ page }) => {
  const row = page.getByRole("button", { name: "Grace" });
  const view = page.getByRole("link", { name: "View" }).first();
  const status = page.getByText(/^Selected: /);
  await test.step("open the story", async () => {
    await open(page);
  });
  await test.step("Tab reaches the row button", async () => {
    await page.keyboard.press("Tab");
    await expect(row).toBeFocused();
  });
  await test.step("Tab reaches its trailing link", async () => {
    await page.keyboard.press("Tab");
    await expect(view).toBeFocused();
  });
  await test.step("Tab reaches the next row and Enter selects it", async () => {
    await page.keyboard.press("Tab");
    const ada = page.getByRole("button", { name: "Ada" });
    await expect(ada).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(status).toHaveText("Selected: Ada");
  });
});
