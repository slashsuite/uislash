import { expect, test, type Locator, type Page } from "@playwright/test";
import { referenceTheme } from "./reference-theme.js";

const storyUrl = (id: string) =>
  `/iframe.html?id=${id}&viewMode=story&globals=theme:${referenceTheme}`;

/**
 * Clicks the end chevron while it shows, at most `left` times (seven tabs in 320px need fewer).
 * After each click it lets one frame render: the browser fires the row's scroll event before that
 * frame's callbacks, so the next look at the chevron reads the row after the scroll, not before.
 */
async function clickEndWhileVisible(page: Page, end: Locator, left: number): Promise<void> {
  if (left === 0 || !(await end.isVisible())) return;
  await end.click();
  await page.evaluate(
    () =>
      new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))),
  );
  await clickEndWhileVisible(page, end, left - 1);
}

// With reduced motion the chevron scrolls at once, so each click's scroll has landed before the next.
test.use({ reducedMotion: "reduce" });

test.describe("an overflowing Tabs row shows a chevron at each side that has more", () => {
  test("the end chevron scrolls the row until the start one shows", async ({ page }) => {
    // The chevrons are aria-hidden (the arrow keys already reach every tab), so they have no role to find.
    const start = page.getByTestId("tabs-more-start");
    const end = page.getByTestId("tabs-more-end");
    await test.step("open the story", async () => {
      await page.goto(storyUrl("navigation-tabs--too-wide"));
    });
    await test.step("only the end chevron shows", async () => {
      await expect(end).toBeVisible();
      await expect(start).toBeHidden();
    });
    await test.step("click the end chevron until it hides", async () => {
      await clickEndWhileVisible(page, end, 6);
      await expect(end).toBeHidden();
      await expect(start).toBeVisible();
    });
  });

  test("a tap on the end chevron leaves the focus off it", async ({ page }) => {
    // The chevrons are aria-hidden (the arrow keys already reach every tab), so they have no role to find.
    const end = page.getByTestId("tabs-more-end");
    await test.step("open the story", async () => {
      await page.goto(storyUrl("navigation-tabs--too-wide"));
      await expect(end).toBeVisible();
    });
    await test.step("tap it: the focus is not on it", async () => {
      await end.tap();
      await expect(end).not.toBeFocused();
    });
  });

  test("a row that fits shows neither", async ({ page }) => {
    await test.step("open the story", async () => {
      await page.goto(storyUrl("navigation-tabs--default"));
    });
    await test.step("no chevron shows", async () => {
      await expect(page.getByRole("tab").first()).toBeVisible();
      // The chevrons are aria-hidden, so they have no role to find.
      await expect(page.getByTestId("tabs-more-end")).toBeHidden();
      await expect(page.getByTestId("tabs-more-start")).toBeHidden();
    });
  });
});
