import { expect, test, type Locator, type Page } from "@playwright/test";
import { referenceTheme } from "./reference-theme.js";
import { inOrder } from "../scripts/inOrder.js";

/**
 * AppShell on a phone: the nav and the subnav are behind one Menu button, every link in them can be
 * reached, and the page never scrolls sideways.
 *
 * One test per story, never one test looping over the stories: each story then has its own test
 * budget (one slow story cannot spend the next one's), and a failure names the story.
 */

/** Each story, with how many links its nav (7) and subnav hold: the menu must list them all. */
const stories = [
  { id: "layout-appshell--long-page", links: 7 + 6 },
  { id: "layout-appshell--short-page", links: 7 },
  { id: "layout-appshell--overflowing-subnav", links: 7 + 16 },
  { id: "layout-appshell--phone-menu", links: 7 + 6 },
  { id: "layout-appshell--header-slots", links: 7 },
  // Its menuControls sit below the nav in the menu; the links are the nav's.
  { id: "layout-appshell--menu-controls", links: 4 },
  // Its controls overflow the row; the Menu stays on screen beside them.
  { id: "layout-appshell--crowded-controls", links: 7 },
];

const open = async (page: Page, id: string) => {
  await page.goto(`/iframe.html?id=${id}&viewMode=story&globals=theme:${referenceTheme}`);
  // The Menu is the browser's popover: one panel holding the nav, the subnav and menuControls,
  // drawn only while open below `md`. Its links are the header's navigation links.
  const menu = page.getByRole("banner");
  await menuButton(menu).waitFor();
  return menu;
};

const menuButton = (menu: Locator) => menu.getByRole("button", { name: "Menu", exact: true });

/** The nav's and the subnav's links: in the panel, so hidden until it opens below `md`. */
const menuLinks = (menu: Locator) => menu.getByRole("navigation").getByRole("link");

/**
 * The Menu's own links, the nav's: the panel holds them and is drawn only while open, so they show
 * exactly when the Menu is open.
 */
const mainLinks = (menu: Locator) =>
  menu.getByRole("navigation", { name: "Main" }).getByRole("link");

const noSidewaysScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

/** How far the widest nav in the open Menu scrolls sideways (0: every link wraps into view). */
const navOverflow = (menu: Locator) =>
  menu
    .getByRole("navigation")
    .evaluateAll((navs) => Math.max(0, ...navs.map((nav) => nav.scrollWidth - nav.clientWidth)));

/**
 * A finger can reach it: Playwright's trial click scrolls it into view and passes only once it is
 * visible, stable and the topmost element at its centre, without clicking.
 */
const reach = (target: Locator) => target.click({ trial: true });

for (const { id, links } of stories) {
  test(`${id}: every link is behind the Menu button`, async ({ page }) => {
    const menu = await test.step("open the story", async () => open(page, id));

    await test.step("closed: the links are not on screen", async () => {
      await expect(menuLinks(menu).first()).toBeHidden();
    });

    await test.step("open the Menu: every nav and subnav link is there and can be reached", async () => {
      await menuButton(menu).click();
      await expect(mainLinks(menu).first()).toBeVisible();
      const all = menuLinks(menu);
      await expect(all).toHaveCount(links);
      expect(await navOverflow(menu), `${id}: a nav in the Menu scrolls sideways`).toBe(0);
      // Order matters: each link is scrolled to and reached before the next.
      await inOrder(await all.all(), reach);
    });
  });

  test(`${id}: the page does not scroll sideways`, async ({ page }) => {
    const menu = await test.step("open the story", async () => open(page, id));

    await test.step("closed: nothing scrolls sideways", async () => {
      expect(await noSidewaysScroll(page), `${id}: sideways scroll, closed`).toBeLessThanOrEqual(0);
    });

    await test.step("open: nothing scrolls sideways", async () => {
      await menuButton(menu).click();
      await expect(mainLinks(menu).first()).toBeVisible();
      expect(await noSidewaysScroll(page), `${id}: sideways scroll, open`).toBeLessThanOrEqual(0);
    });
  });
}

test("the Menu button works from the keyboard: Enter and Space open it", async ({ page }) => {
  const menu = await test.step("open the long page", async () =>
    open(page, "layout-appshell--long-page"));
  const button = menuButton(menu);

  await test.step("Enter opens it", async () => {
    await button.focus();
    await page.keyboard.press("Enter");
    await expect(mainLinks(menu).first()).toBeVisible();
  });
  await test.step("close it with Escape", async () => {
    await page.keyboard.press("Escape");
    await expect(mainLinks(menu).first()).toBeHidden();
  });
  await test.step("Space opens it", async () => {
    await page.keyboard.press("Space");
    await expect(mainLinks(menu).first()).toBeVisible();
  });
});

test("the Menu button works from the keyboard: Tab enters the links", async ({ page }) => {
  const menu = await test.step("open the long page", async () =>
    open(page, "layout-appshell--long-page"));

  await test.step("open the Menu with Space", async () => {
    await menuButton(menu).focus();
    await page.keyboard.press("Space");
    await expect(mainLinks(menu).first()).toBeVisible();
  });
  await test.step("Tab through every link, nav then subnav", async () => {
    await page.keyboard.press("Tab");
    await expect(menu.getByRole("link", { name: "Overview", exact: true })).toBeFocused();
    // Order matters: each Tab lands before the next.
    await inOrder(
      Array.from({ length: 12 }, () => "Tab"),
      async (key) => page.keyboard.press(key),
    );
    await expect(menu.getByRole("link", { name: "Audit", exact: true })).toBeFocused();
  });
});

test("the Menu button works from the keyboard: Escape closes it and returns to the button", async ({
  page,
}) => {
  const menu = await test.step("open the long page", async () =>
    open(page, "layout-appshell--long-page"));
  const button = menuButton(menu);

  await test.step("open the Menu with Enter and Tab into it", async () => {
    await button.focus();
    await page.keyboard.press("Enter");
    await expect(mainLinks(menu).first()).toBeVisible();
    await page.keyboard.press("Tab");
    await expect(menuLinks(menu).first()).toBeFocused();
  });
  await test.step("Escape closes it and the button has focus", async () => {
    await page.keyboard.press("Escape");
    await expect(mainLinks(menu).first()).toBeHidden();
    await expect(button).toBeFocused();
  });
});

test("menuControls are in the Menu, each operable", async ({ page }) => {
  const menu = await test.step("open the story", async () =>
    open(page, "layout-appshell--menu-controls"));
  const project = page.getByLabel("Project");
  const environment = page.getByLabel("Environment");
  const signOut = page.getByRole("button", { name: "Sign out" });

  await test.step("closed: the controls are hidden", async () => {
    await expect(project).toBeHidden();
  });
  await test.step("open the Menu: each control can be reached", async () => {
    await menuButton(menu).click();
    await expect(mainLinks(menu).first()).toBeVisible();
    // Order matters: each control is checked and reached before the next.
    await inOrder([project, environment, signOut], async (control) => {
      await expect(control).toBeVisible();
      await reach(control);
    });
  });
  await test.step("pick a project and an environment, and sign out", async () => {
    await project.selectOption("api");
    await expect(project).toHaveValue("api");
    await environment.selectOption("staging");
    await expect(environment).toHaveValue("staging");
    await expect(signOut).toBeEnabled();
    await signOut.click();
  });
});

test("menuControls are at the foot of the Menu, after the nav", async ({ page }) => {
  const menu = await test.step("open the story", async () =>
    open(page, "layout-appshell--menu-controls"));

  await test.step("open the Menu", async () => {
    await menuButton(menu).click();
    await expect(mainLinks(menu).first()).toBeVisible();
  });
  await test.step("the controls come after the nav's links, in the same panel", async () => {
    const last = menuLinks(menu).last();
    await expect(last).toBeVisible();
    expect(
      await last.evaluate(
        (el, control) => !!(el.compareDocumentPosition(control) & Node.DOCUMENT_POSITION_FOLLOWING),
        await page.getByLabel("Project").elementHandle(),
      ),
    ).toBe(true);
    expect(await noSidewaysScroll(page)).toBeLessThanOrEqual(0);
  });
});

test("controls that overflow the row clip", async ({ page }) => {
  const menu = await test.step("open the crowded story", async () =>
    open(page, "layout-appshell--crowded-controls"));
  await test.step("open the Menu: the page does not scroll sideways", async () => {
    await menuButton(menu).click();
    await expect(mainLinks(menu).first()).toBeVisible();
    expect(await noSidewaysScroll(page)).toBeLessThanOrEqual(0);
  });
});

test("controls that overflow the row leave the Menu button on screen, and it opens the nav", async ({
  page,
}) => {
  const menu = await test.step("open the crowded story", async () =>
    open(page, "layout-appshell--crowded-controls"));
  await test.step("click the Menu button", async () => {
    // No `force`: the click lands only if the Menu button is on screen and on top.
    await menuButton(menu).click();
    await expect(mainLinks(menu).first()).toBeVisible();
  });
  await test.step("every link can be reached", async () => {
    // Order matters: each link is scrolled to and reached before the next.
    await inOrder(await menuLinks(menu).all(), reach);
  });
});
