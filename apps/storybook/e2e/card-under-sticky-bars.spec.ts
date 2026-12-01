import { expect, test, type Locator, type Page } from "@playwright/test";

// A Card's own link, button and badge are lifted above its stretched link (`liftInteractive`), and
// the card is `isolate`, so they rank inside the card. AppShell's sticky header (z-10) and a
// StickyBar (z-5) therefore stay on top where a scrolled card runs under them. Asserted with
// elementFromPoint, the way a pointer reaches the page: the bar, not the card's control, is hit.

const story = "/iframe.html?id=content-card--under-sticky-bars&viewMode=story";

/**
 * The rectangle of `target` on screen, read only to aim a real pointer or a hit test at it; no test
 * asserts a size or a position.
 */
const rect = (target: Locator) =>
  target.evaluate((el) => {
    const { left, top, width, height } = el.getBoundingClientRect(); // look-ok: aims a pointer or hit test, what a click there reaches
    return { x: left, y: top, width, height };
  });

/** The centre of `target` on screen, where a pointer or a hit test goes. */
async function centre(target: Locator): Promise<{ x: number; y: number }> {
  const { x, y, width, height } = await rect(target);
  return { x: x + width / 2, y: y + height / 2 };
}

/** Scrolls the page so the centre of `target` sits `y` px below the top of the viewport. */
async function scrollTo(page: Page, target: Locator, y: number): Promise<void> {
  const at = await centre(target);
  await page.evaluate((by) => window.scrollBy(0, by), at.y - y);
}

/** Whether the element at `point` is `target` or inside it: what a click there reaches. */
const reaches = (target: Locator, point: { x: number; y: number }) =>
  target.evaluate((el, p) => {
    const hit = document.elementFromPoint(p.x, p.y);
    return hit !== null && el.contains(hit);
  }, point);

const controls: { name: string; at: (page: Page) => Locator }[] = [
  { name: "link", at: (page) => page.getByRole("link", { name: "Open the build", exact: true }) },
  { name: "button", at: (page) => page.getByRole("button", { name: "Accept", exact: true }) },
  // The badge's own link: the stretched card link is named by the whole card, so it does not match.
  { name: "CardBadge", at: (page) => page.getByRole("link", { name: "Flaky", exact: true }) },
];

for (const { name, at } of controls) {
  test(`a Card's ${name} scrolled under AppShell's header: the header is hit`, async ({ page }) => {
    const control = at(page);
    await test.step("open the story", async () => {
      await page.goto(story);
      await expect(control).toBeVisible();
    });
    await test.step(`scroll the ${name} under the header: a click there reaches the header`, async () => {
      await scrollTo(page, control, 28);
      expect(await reaches(page.getByRole("banner"), await centre(control))).toBe(true);
    });
  });

  test(`a Card's ${name} scrolled under a StickyBar: the StickyBar is hit`, async ({ page }) => {
    const control = at(page);
    // The StickyBar is a plain bar with no landmark role, so no role or name reaches it.
    const bar = page.getByTestId("sticky-bar");
    await test.step("open the story", async () => {
      await page.goto(story);
      await expect(bar).toBeVisible();
    });
    await test.step(`scroll the ${name} under the StickyBar: a click there reaches the bar`, async () => {
      await scrollTo(page, control, (await centre(bar)).y);
      expect(await reaches(bar, await centre(control))).toBe(true);
    });
  });
}

/**
 * Click at the centre of `target` with the mouse, after checking the centre is its own. The page is
 * reset to the top first, so the header does not cover it.
 */
async function clickAt(page: Page, target: Locator): Promise<void> {
  await page.evaluate(() => window.scrollTo(0, 0));
  const point = await centre(target);
  expect(await reaches(target, point), `point ${JSON.stringify(point)} is not the target`).toBe(
    true,
  );
  await page.mouse.click(point.x, point.y);
}

test("a Card's own link and button stay clickable", async ({ page }) => {
  await test.step("open the story", async () => {
    await page.goto(story);
  });
  await test.step("the button takes the click and the page stays", async () => {
    const start = page.url();
    const button = page.getByRole("button", { name: "Accept", exact: true });
    expect(await reaches(button, await centre(button))).toBe(true);
    await button.click();
    expect(page.url()).toBe(start);
  });
  await test.step("a click on the card's own link follows that link", async () => {
    await clickAt(page, page.getByRole("link", { name: "Open the build", exact: true }));
    await expect(page).toHaveURL(/#open$/);
  });
});

test("a click on the rest of a Card follows the card link", async ({ page }) => {
  await test.step("open the story", async () => {
    await page.goto(story);
  });
  await test.step("a click on the body text follows the card link", async () => {
    // Plain body text is not interactive, so a click on it reaches the card's stretched link.
    await clickAt(page, page.getByRole("link", { name: "Build 41", exact: true }));
    await expect(page).toHaveURL(/#build-41$/);
  });
});

test("a calendar opened from a date field in a Card is a popover over the card below it", async ({
  page,
}) => {
  const popover = page.getByRole("dialog", { name: /^Calendar/ });
  await test.step("open the calendar", async () => {
    await page.goto("/iframe.html?id=forms-datefield--calendar-in-card&viewMode=story");
    await page.getByRole("button", { name: /^Calendar/ }).click();
    await expect(page.getByRole("grid")).toBeVisible();
  });

  await test.step("a click where it covers the card below reaches the calendar", async () => {
    const below = page.getByRole("article", { name: "Below" });
    const popBox = await rect(popover);
    const belowBox = await rect(below);
    const left = Math.max(popBox.x, belowBox.x);
    const right = Math.min(popBox.x + popBox.width, belowBox.x + belowBox.width);
    const top = Math.max(popBox.y, belowBox.y);
    const bottom = Math.min(popBox.y + popBox.height, belowBox.y + belowBox.height);
    // The popover must cover part of the card below, or the check proves nothing.
    expect(bottom).toBeGreaterThan(top);
    expect(await reaches(popover, { x: (left + right) / 2, y: (top + bottom) / 2 })).toBe(true);
  });
});
