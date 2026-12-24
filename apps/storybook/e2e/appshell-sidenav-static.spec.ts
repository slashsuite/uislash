import { expect, test, type Browser, type Locator, type Page } from "@playwright/test";
import { referenceTheme } from "./reference-theme.js";

/**
 * AppShell's `sidenav` on a page that never hydrates, as a site rendered to static HTML is: the
 * `SuiteSidebar` story's markup, captured with a `ResizeObserver` that never reports, then served
 * again with script off. From `lg` the rail is beside the page with the current tool open; below it
 * the groups are in the Menu. Groups open and close as native `<details>`, with no script. Then, with
 * script on, the rail sticks under the header and scrolls itself on a short screen.
 */
const story = `/iframe.html?id=layout-appshell--suite-sidebar&viewMode=story&globals=theme:${referenceTheme}`;

const tools = ["OmniSlash", "UISlash", "TaskSlash", "FlakeSlash", "PixelSlash", "ToggleSlash"];
const pixelPages = ["Overview", "How it works", "Compare", "Pricing", "Docs"];

/** The story's markup as the server renders it. */
async function capture(page: Page, url = story): Promise<string> {
  // Storybook itself needs a ResizeObserver, so it gets one that never reports.
  await page.addInitScript(() => {
    Object.assign(window, {
      ResizeObserver: class {
        observe(): void {}
        unobserve(): void {}
        disconnect(): void {}
      },
    });
  });
  await page.goto(url);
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

const toggle = (scope: Locator) => scope.getByRole("button", { name: /^Switch to \w+ theme$/ });
/** The tools' names, the text of each group's summary. */
const summaries = (scope: Locator | Page) => scope.getByText(new RegExp(`^(${tools.join("|")})$`));
const summary = (scope: Locator, tool: string) => scope.getByText(tool, { exact: true });
const group = (scope: Locator, tool: string) =>
  scope.getByRole("group").filter({ has: scope.page().getByText(tool, { exact: true }) });
/** The text of what has focus: a summary is focused, not the name inside it. */
const focusedText = (page: Page) =>
  page.evaluate(() => document.activeElement?.textContent?.trim() ?? "");
/** Every `id` in the markup. */
const ids = (html: string) => [...html.matchAll(/ id="([^"]+)"/g)].map((found) => found[1]);
/** Run `steps` one after another. */
const inTurn = (steps: (() => Promise<void>)[]) =>
  steps.reduce((done, step) => done.then(step), Promise.resolve());

for (const width of [1024, 1280, 1440]) {
  test(`at ${width} with script off the rail holds every tool, the current one open`, async ({
    page,
    browser,
    baseURL,
  }) => {
    const html = await test.step("capture the story's markup", async () => capture(page));
    const { context, page: still } = await test.step("serve it with script off", async () =>
      neverHydrated(browser, html, width, baseURL ?? ""));
    const banner = still.getByRole("banner");
    const brand = banner.getByRole("link", { name: "slashslash.build" });
    const rail = still.getByRole("complementary", { name: "Site" });
    const pixel = rail.getByRole("navigation", { name: "PixelSlash" });
    const tab = () => still.keyboard.press("Tab");
    await test.step("the banner holds the brand and the toggle, and no Menu", async () => {
      await expect(brand).toBeInViewport();
      await expect(toggle(banner)).toBeInViewport();
      await expect(banner.getByRole("button", { name: "Menu", exact: true })).toBeHidden();
    });
    await test.step("the rail has the six tools in order and PixelSlash's pages in view", async () => {
      await expect(summaries(rail)).toHaveText(tools);
      await Promise.all(
        pixelPages.map((name) =>
          expect(pixel.getByRole("link", { name, exact: true })).toBeInViewport({ ratio: 1 }),
        ),
      );
      await expect(pixel.getByRole("link", { name: "Overview" })).toHaveAttribute(
        "aria-current",
        "page",
      );
    });
    await test.step("Tab goes brand, toggle, the tools, PixelSlash's pages, then main", async () => {
      await brand.focus();
      await tab();
      await expect(toggle(banner)).toBeFocused();
      const toSummary = (tool: string) => async () => {
        await tab();
        await expect.poll(() => focusedText(still)).toBe(tool);
      };
      const toPage = (name: string) => async () => {
        await tab();
        await expect(pixel.getByRole("link", { name, exact: true })).toBeFocused();
      };
      await inTurn([
        ...tools.slice(0, 5).map(toSummary),
        ...pixelPages.map(toPage),
        toSummary("ToggleSlash"),
      ]);
      await tab();
      await expect(
        still.getByRole("main").getByRole("button", { name: "Start a build" }),
      ).toBeFocused();
    });
    await test.step("each other tool opens with Enter and its pages come into view", async () => {
      // Each tool's place in the Tab order from the brand, PixelSlash's five pages before ToggleSlash.
      const others: [string, number][] = [
        ["OmniSlash", 2],
        ["UISlash", 3],
        ["TaskSlash", 4],
        ["FlakeSlash", 5],
        ["ToggleSlash", 12],
      ];
      const opens =
        ([tool, place]: [string, number]) =>
        async () => {
          const first = group(rail, tool).getByRole("link").first();
          await expect(first).toBeHidden();
          await brand.focus();
          await inTurn(Array.from({ length: place }, () => tab));
          await expect.poll(() => focusedText(still)).toBe(tool);
          await still.keyboard.press("Enter");
          await expect(first).toBeInViewport();
          await still.keyboard.press("Enter");
          await expect(first).toBeHidden();
        };
      await inTurn(others.map(opens));
    });
    await test.step("no id is used twice", async () => {
      const found = ids(html);
      expect(new Set(found).size).toBe(found.length);
    });
    await context.close();
  });
}

for (const width of [390, 768]) {
  test(`at ${width} with script off the tools are in the Menu`, async ({
    page,
    browser,
    baseURL,
  }) => {
    const html = await test.step("capture the story's markup", async () => capture(page));
    const { context, page: still } = await test.step("serve it with script off", async () =>
      neverHydrated(browser, html, width, baseURL ?? ""));
    const banner = still.getByRole("banner");
    const menu = banner.getByRole("button", { name: "Menu", exact: true });
    await test.step("no rail, and the Menu button shows", async () => {
      await expect(still.getByRole("complementary", { name: "Site" })).toBeHidden();
      await expect(menu).toBeInViewport({ ratio: 1 });
    });
    await test.step("Enter opens the Menu with every tool and PixelSlash's pages", async () => {
      await menu.focus();
      await still.keyboard.press("Enter");
      await expect(summaries(banner).filter({ visible: true })).toHaveText(tools);
      const pixel = still.getByRole("navigation", { name: "PixelSlash" }).filter({ visible: true });
      await Promise.all(
        pixelPages.map((name) =>
          expect(pixel.getByRole("link", { name, exact: true })).toBeVisible(),
        ),
      );
    });
    await test.step("nothing scrolls sideways and no id is used twice", async () => {
      const wide = await still.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(wide).toBe(false);
      const found = ids(html);
      expect(new Set(found).size).toBe(found.length);
    });
    await context.close();
  });
}

test("with script on the rail sticks under the header as the page scrolls", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(story);
  const rail = page.getByRole("complementary", { name: "Site" });
  await rail.waitFor();
  await test.step("scroll the page 2000px", async () => {
    await page.evaluate(() => window.scrollTo(0, 2000));
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(2000);
  });
  await test.step("the first tool is still in view, under the header and not behind it", async () => {
    const first = summary(rail, "OmniSlash");
    await expect(first).toBeInViewport({ ratio: 1 });
    // A trial click fails when another element, such as the header, would take the click.
    await first.click({ trial: true });
  });
});

test("with script on a rail taller than a short screen scrolls itself to its last tool", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 500 });
  await page.goto(story);
  const rail = page.getByRole("complementary", { name: "Site" });
  const last = summary(rail, "ToggleSlash");
  await rail.waitFor();
  await test.step("the last tool starts below the fold", async () => {
    await expect(last).not.toBeInViewport({ ratio: 1 });
  });
  await test.step("a wheel over the rail scrolls it to the last tool", async () => {
    await summary(rail, "OmniSlash").hover();
    await page.mouse.wheel(0, 2000);
    await expect(last).toBeInViewport({ ratio: 1 });
  });
});

const sharedRail = story.replace("suite-sidebar", "shared-rail");

test("without script the shared rail opens every tool and still lets the reader close one", async ({
  page,
  browser,
  baseURL,
}) => {
  const html = await capture(page, sharedRail);
  const { context, page: still } = await neverHydrated(browser, html, 1024, baseURL ?? "");
  const rail = still.getByRole("complementary", { name: "Site" });
  await expect(rail.getByRole("navigation")).toHaveCount(tools.length);
  await summary(rail, "UISlash").click();
  await expect(rail.getByRole("navigation", { name: "UISlash" })).toBeHidden();
  await context.close();
});

// The divider consumes part of the width budget used by the sidebar fit policy.
const borderWidth = (main: Locator) => main.evaluate((element) => element.clientLeft);
const heightOf = (area: Locator) => area.evaluate((element) => element.clientHeight);
const widthOf = (area: Locator) => area.evaluate((element) => element.clientWidth);
const contentInset = (main: Locator) =>
  main.evaluate(
    (element) =>
      new Promise<number>((resolve) => {
        const observer = new ResizeObserver((entries) => {
          const entry = entries[0];
          if (!entry) return;
          observer.disconnect();
          resolve(entry.contentRect.x);
        });
        observer.observe(element);
      }),
  );

for (const width of [1024, 1440]) {
  test(`shared rail divider spans short and scrolled pages at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(sharedRail);
    const main = page.getByRole("main");
    const rail = page.getByRole("complementary", { name: "Site" });
    const header = page.getByRole("banner");
    const footer = page.getByRole("contentinfo");
    await rail.getByRole("button", { name: "Collapse navigation" }).waitFor();
    expect(await borderWidth(main)).toBe(1);
    expect(await heightOf(main)).toBeGreaterThanOrEqual(900 - (await heightOf(header)) - 1);
    expect(await contentInset(main)).toBe(32);
    expect(await widthOf(rail)).toBe(240);
    await expect(footer).not.toBeInViewport();
    await rail.getByRole("button", { name: "Collapse navigation" }).click();
    await rail.getByRole("button", { name: "Expand navigation" }).waitFor();
    expect(await borderWidth(main)).toBe(1);
    expect(await widthOf(rail)).toBe(80);
    await main.getByRole("button", { name: "Build history" }).click();
    await footer.scrollIntoViewIfNeeded();
    await expect(footer).toBeInViewport();
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    expect(await heightOf(main)).toBeGreaterThan(900);
    expect(await main.evaluate((el) => el.scrollHeight)).toBe(await heightOf(main));
    expect(await borderWidth(main)).toBe(1);
    await page.emulateMedia({ media: "print" });
    expect(await borderWidth(main)).toBe(0);
    await page.emulateMedia({ media: "screen" });
    await main.getByRole("button", { name: "Compare builds" }).click();
    await header.getByRole("button", { name: "Expand navigation" }).click();
    await expect(page.getByRole("dialog", { name: "Site" })).toBeVisible();
    expect(await borderWidth(main)).toBe(0);
  });
}

test("the phone Menu keeps the shared slots and current group without a divider", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto(sharedRail);
  const banner = page.getByRole("banner");
  await banner.getByRole("button", { name: "Menu", exact: true }).click();
  await expect(banner.getByText("Workspace")).toBeVisible();
  await expect(banner.getByRole("link", { name: "Settings" })).toBeVisible();
  await expect(banner.getByRole("navigation", { name: "PixelSlash" })).toBeVisible();
  await expect(banner.getByRole("navigation", { name: "UISlash" })).toBeHidden();
  expect(await borderWidth(page.getByRole("main"))).toBe(0);
});
