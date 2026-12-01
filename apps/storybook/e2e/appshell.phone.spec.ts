import { expect, test, type Locator, type Page } from "@playwright/test";
import { referenceTheme } from "./reference-theme.js";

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
  { id: "layout-appshell--menu-controls", links: 7 },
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

/** Whether the panel the Menu button targets is shown, as the browser keeps it (`:popover-open`). */
const isOpen = (menu: Locator) =>
  menuButton(menu).evaluate(
    (button) =>
      button instanceof HTMLButtonElement &&
      !!button.popoverTargetElement?.matches(":popover-open"),
  );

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
  test(`${id}: every link is behind the Menu button and the page does not scroll sideways`, async ({
    page,
  }) => {
    const menu = await open(page, id);
    const button = menuButton(menu);

    // Closed: the links are not on screen, and nothing scrolls sideways.
    await expect(menuLinks(menu).first()).toBeHidden();
    expect(await noSidewaysScroll(page), `${id}: sideways scroll, closed`).toBeLessThanOrEqual(0);

    // Open: every nav and subnav link is there and can be reached.
    await button.click();
    await expect.poll(() => isOpen(menu)).toBe(true);
    const all = menuLinks(menu);
    await expect(all).toHaveCount(links);
    expect(await navOverflow(menu), `${id}: a nav in the Menu scrolls sideways`).toBe(0);
    for (const link of await all.all()) await reach(link);
    expect(await noSidewaysScroll(page), `${id}: sideways scroll, open`).toBeLessThanOrEqual(0);
  });
}

test("the Menu button works from the keyboard: Enter and Space open it, Tab enters the links, Escape closes it and returns to the button", async ({
  page,
}) => {
  const menu = await open(page, "layout-appshell--long-page");
  const button = menuButton(menu);

  await button.focus();
  await page.keyboard.press("Enter");
  await expect.poll(() => isOpen(menu)).toBe(true);
  await page.keyboard.press("Tab");
  await expect(menuLinks(menu).first()).toBeFocused();
  await page.keyboard.press("Escape");
  await expect.poll(() => isOpen(menu)).toBe(false);
  await expect(button).toBeFocused();

  await page.keyboard.press("Space");
  await expect.poll(() => isOpen(menu)).toBe(true);
  // Tab through every link: each is focusable, in the order nav then subnav.
  const names: string[] = [];
  for (let i = 0; i < 13; i++) {
    await page.keyboard.press("Tab");
    names.push(await page.evaluate(() => document.activeElement?.textContent ?? ""));
  }
  expect(names[0]).toBe("Overview");
  expect(names.at(-1)).toBe("Audit");
});

test("menuControls are at the foot of the Menu, each operable, after the nav", async ({ page }) => {
  const menu = await open(page, "layout-appshell--menu-controls");
  const button = menuButton(menu);

  const project = page.getByLabel("Project");
  const environment = page.getByLabel("Environment");
  const signOut = page.getByRole("button", { name: "Sign out" });
  await expect(project).toBeHidden();

  await button.click();
  await expect.poll(() => isOpen(menu)).toBe(true);
  for (const control of [project, environment, signOut]) {
    await expect(control).toBeVisible();
    await reach(control);
  }
  await project.selectOption("api");
  await expect(project).toHaveValue("api");
  await environment.selectOption("staging");
  await expect(environment).toHaveValue("staging");
  await expect(signOut).toBeEnabled();
  await signOut.click();

  // The controls come after the nav's links, in the same panel.
  const last = menuLinks(menu).last();
  await expect(last).toBeVisible();
  expect(
    await last.evaluate(
      (el, control) => !!(el.compareDocumentPosition(control) & Node.DOCUMENT_POSITION_FOLLOWING),
      await project.elementHandle(),
    ),
  ).toBe(true);
  expect(await noSidewaysScroll(page)).toBeLessThanOrEqual(0);
});

test("controls that overflow the row clip, and the Menu button stays on screen and opens the nav", async ({
  page,
}) => {
  const menu = await open(page, "layout-appshell--crowded-controls");
  // No `force`: the click lands only if the Menu button is on screen and on top.
  await menuButton(menu).click();
  await expect.poll(() => isOpen(menu)).toBe(true);
  for (const link of await menuLinks(menu).all()) await reach(link);
  expect(await noSidewaysScroll(page)).toBeLessThanOrEqual(0);
});
