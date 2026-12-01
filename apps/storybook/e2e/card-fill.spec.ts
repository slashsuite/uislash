import { expect, test, type Page } from "@playwright/test";

// A `fill` Card takes its parent's height (a 400px box in the story) and only its body scrolls:
// a keyboard user tabbing to the last link scrolls the body, and the title stays in view.

test.use({ viewport: { width: 1280, height: 600 } });

/** Presses Tab until `name`'s link has focus, giving up after `max` presses. */
async function tabTo(page: Page, name: string, max = 40): Promise<void> {
  const link = page.getByRole("link", { name, exact: true });
  const pressUntilFocused = async (left: number): Promise<void> => {
    if (left === 0) throw new Error(`Tab never reached the link "${name}"`);
    await page.keyboard.press("Tab");
    if (await link.evaluate((el) => el.matches(":focus"))) return;
    return pressUntilFocused(left - 1);
  };
  return pressUntilFocused(max);
}

const cases = [
  { story: "content-card--fill", title: "Shops nearby", last: "Bric-a-brac" },
  { story: "content-card--fill-plain", title: "Notes", last: "read the hours" },
];

for (const { story, title, last } of cases) {
  test(`${story}: tabbing to the last link scrolls the body`, async ({ page }) => {
    const card = page.getByRole("article", { name: title });
    const link = card.getByRole("link", { name: last, exact: true });
    await test.step("open the story", async () => {
      await page.goto(`/iframe.html?id=${story}&viewMode=story`);
      await expect(card).toBeVisible();
      // Below the box's bottom edge before the body scrolls.
      await expect(link).not.toBeInViewport();
    });
    await test.step("tab to the last link", async () => {
      await tabTo(page, last);
    });
    await test.step("the link has focus and is in view", async () => {
      await expect(link).toBeFocused();
      await expect(link).toBeInViewport();
    });
  });

  test(`${story}: the title stays put when tabbing to the last link`, async ({ page }) => {
    const card = page.getByRole("article", { name: title });
    await test.step("open the story", async () => {
      await page.goto(`/iframe.html?id=${story}&viewMode=story`);
      await expect(card).toBeVisible();
    });
    await test.step("tab to the last link", async () => {
      await tabTo(page, last);
    });
    await test.step("the title is still in view", async () => {
      await expect(card.getByRole("heading", { name: title })).toBeInViewport();
    });
  });
}
