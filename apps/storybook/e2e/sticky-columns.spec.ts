import { expect, test, type Page } from "@playwright/test";

const storyUrl = (id: string) => `/iframe.html?id=${id}&viewMode=story&globals=theme:default`;

/** A desktop viewport: the rail and the aside stand beside the page from lg. */
const desktop = { width: 1280, height: 800 };

async function scrollToEnd(page: Page) {
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  // Wait for the scroll to land before reading positions.
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          Math.ceil(window.scrollY + window.innerHeight) >= document.documentElement.scrollHeight,
      ),
    )
    .toBe(true);
}

test("a SidebarLayout rail taller than the viewport scrolls itself and reaches its last link", async ({
  page,
}) => {
  const nav = page.getByRole("navigation", { name: "Sections" });
  const last = nav.getByRole("link", { name: "Section 60", exact: true });
  await test.step("open the story on a desktop", async () => {
    await page.setViewportSize(desktop);
    await page.goto(storyUrl("page-layouts-sidebarlayout--tall-rail"));
    await nav.waitFor();
  });
  await test.step("scroll to the page's end: the last link is below the fold", async () => {
    await scrollToEnd(page);
    // The rail is taller than the room: at the page's end its last link is still below the fold.
    await expect(last).not.toBeInViewport();
  });
  await test.step("a wheel over the rail scrolls it to its last link", async () => {
    await nav.getByRole("link", { name: "Section 1", exact: true }).hover();
    await page.mouse.wheel(0, 10_000);
    await expect(last).toBeInViewport();
  });
  await test.step("the page still scrolls on its own", async () => {
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(400);
  });
});

/** The rail's links, on a desktop, once the story has rendered. */
const railAt = async (page: Page, id: string) => {
  await page.setViewportSize(desktop);
  await page.goto(storyUrl(id));
  const nav = page.getByRole("navigation", { name: "Sections" });
  await nav.waitFor();
  return nav;
};

/**
 * The rail shows where you are: once the layout has hydrated, a rail that scrolls puts its current
 * link in view (the rail's scroller moves, never the page).
 */
test("a SidebarLayout rail with its current link low in the list scrolls it into view, not the page", async ({
  page,
}) => {
  const nav = await test.step("open the story on a desktop", async () =>
    railAt(page, "page-layouts-sidebarlayout--current-low"));
  await test.step("the current link is in view and the page did not move", async () => {
    const current = nav.getByRole("link", { name: "Section 45", exact: true });
    await expect(current).toHaveAttribute("aria-current", "page");
    // Section 45 starts far below the fold: in view means the rail scrolled to it.
    await expect(current).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => window.scrollY), "the page did not move").toBe(0);
  });
});

test("a SidebarLayout rail whose current link is at the top stays at the top", async ({ page }) => {
  const nav = await test.step("open the story on a desktop", async () =>
    railAt(page, "page-layouts-sidebarlayout--tall-rail"));
  await test.step("the current link is in view and the page did not move", async () => {
    const current = nav.getByRole("link", { name: "Section 1", exact: true });
    await expect(current).toHaveAttribute("aria-current", "page");
    await expect(current).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => window.scrollY), "the page did not move").toBe(0);
  });
});
