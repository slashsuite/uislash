import { expect, test, type Browser, type Locator, type Page } from "@playwright/test";
import { referenceTheme } from "./reference-theme.js";

/**
 * `subnavPlacement="row"` on a page that never hydrates, as a site rendered to static HTML is: the
 * `SuiteHeader` story's markup, captured with a `ResizeObserver` that never reports (so the nav is
 * never measured or folded, as before hydration), then served again with script off. The row step is CSS alone: from
 * `md` every link and the theme toggle are on screen with no Menu, in one row from 1440px and in two
 * below it. Which row the pages are in is read from the focus order, not from geometry.
 */
const story = `/iframe.html?id=layout-appshell--suite-header&viewMode=story&globals=theme:${referenceTheme}`;

/** The story's markup as the server renders it, unfolded. */
async function capture(page: Page): Promise<string> {
  // Storybook itself needs a ResizeObserver, so it gets one that never reports: the nav is never
  // measured, and the markup stays the server's.
  await page.addInitScript(() => {
    Object.assign(window, {
      ResizeObserver: class {
        observe(): void {}
        unobserve(): void {}
        disconnect(): void {}
      },
    });
  });
  await page.goto(story);
  await page.getByRole("banner").waitFor();
  return page.content();
}

/** That markup served with script off at `width`. */
async function neverHydrated(browser: Browser, html: string, width: number, baseURL: string) {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    viewport: { width, height: 900 },
    baseURL,
  });
  await context.route("**/never-hydrated.html", (route) =>
    route.fulfill({ contentType: "text/html", body: html }),
  );
  const page = await context.newPage();
  await page.goto("/never-hydrated.html");
  await page.getByRole("banner").waitFor();
  return { context, page };
}

const toggle = (banner: Locator) => banner.getByRole("button", { name: /^Switch to \w+ theme$/ });

/** What Tab reaches after the last tool: the pages in the one row from the row step, else the toggle. */
const overview = (banner: Locator) =>
  banner.getByRole("navigation", { name: "PixelSlash" }).getByRole("link", { name: "Overview" });
const widths = [
  { width: 768, next: toggle, after: "the toggle" },
  { width: 1024, next: toggle, after: "the toggle" },
  { width: 1280, next: toggle, after: "the toggle" },
  { width: 1440, next: overview, after: "the first page, in the one row" },
];

for (const { width, next, after } of widths) {
  test(`at ${width} with script off every header control is on screen, with no Menu`, async ({
    page,
    browser,
    baseURL,
  }) => {
    const html = await test.step("capture the story's unfolded markup", async () => capture(page));
    const { context, page: still } = await test.step("serve it with script off", async () =>
      neverHydrated(browser, html, width, baseURL ?? ""));
    const banner = still.getByRole("banner");
    await test.step("no Menu, and the brand, six tools, five pages and toggle are all on screen", async () => {
      await expect(banner.getByRole("button", { name: "Menu", exact: true })).toBeHidden();
      await expect(banner.getByRole("link")).toHaveCount(12);
      const links = await banner.getByRole("link").all();
      await Promise.all(links.map((link) => expect(link).toBeInViewport({ ratio: 1 })));
      await expect(toggle(banner)).toBeInViewport({ ratio: 1 });
    });
    await test.step(`Tab from the last tool lands on ${after}`, async () => {
      await banner
        .getByRole("navigation", { name: "Tools" })
        .getByRole("link", { name: "ToggleSlash" })
        .focus();
      await still.keyboard.press("Tab");
      await expect(next(banner)).toBeFocused();
    });
    await context.close();
  });
}
