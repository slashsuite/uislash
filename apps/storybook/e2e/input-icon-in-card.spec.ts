import { expect, test, type Page } from "@playwright/test";
import { inOrder } from "../scripts/inOrder.js";
import { referenceTheme } from "./reference-theme.js";

// A Card lifts its fields above a stretched link (`liftInteractive`: `relative z-10`). A click on an
// `Input`'s leading icon still focuses its field, and a real click reaches the clear button.
const story = `/iframe.html?id=forms-input--icon-in-card&viewMode=story&globals=theme:${referenceTheme}`;

/** The three fields, each with a leading icon, in the order the story draws them. */
const fields = (page: Page) => [
  page.getByRole("textbox", { name: "Name", exact: true }),
  page.getByRole("searchbox", { name: "Search", exact: true }),
  page.getByRole("searchbox", { name: "Search, filled", exact: true }),
];

/**
 * The leading icons, in field order: each is an aria-hidden svg, so they are found among the hidden
 * images. The clear button's icon comes after them.
 */
const icons = (page: Page) =>
  page.getByRole("article", { name: "Filter stores" }).getByRole("img", { includeHidden: true });

test("a click on an Input's icon in a Card focuses the field", async ({ page }) => {
  await test.step("open the story", async () => {
    await page.goto(story);
    await expect(icons(page)).toHaveCount(4);
  });
  // Order matters: each icon is clicked and its field checked before the next.
  await inOrder(fields(page), async (field, i) =>
    test.step(`click icon ${i + 1} and its field has focus`, async () => {
      const icon = icons(page).nth(i);
      await expect(icon).toBeVisible();
      // A real mouse click at the icon's centre; `force` skips Playwright's check that the icon is
      // the topmost element there, since the field under it is meant to take the click.
      await icon.click({ force: true });
      await expect(field).toBeFocused();
    }),
  );
});

test("the clear button in a Card takes a real click and clears the field", async ({ page }) => {
  const clear = page.getByRole("button", { name: "Clear search" });
  await test.step("open the story", async () => {
    await page.goto(story);
    await expect(clear).toBeVisible();
  });
  await test.step("click the clear button", async () => {
    // No `force`: Playwright clicks only once the button is the topmost element at its centre.
    await clear.click();
  });
  await test.step("the field is empty and has focus", async () => {
    await expect(page.getByLabel("Search, filled")).toHaveValue("");
    await expect(page.getByLabel("Search, filled")).toBeFocused();
  });
});
