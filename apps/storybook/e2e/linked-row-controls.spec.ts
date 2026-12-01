import { expect, test, type Locator, type Page } from "@playwright/test";

// A linked ListRow's link and a TableRow's `TextLink stretch` are stretched over the whole row, and
// the row's own links and buttons are lifted above them (`liftInteractive`). Only a real pointer
// shows which one a click reaches, so each control is clicked the way a person does: Playwright's
// click fails if anything else would receive it at that point. (Card and the button ListRow are
// covered by card-under-sticky-bars.spec.ts and list-row-button.spec.ts.)

const story = (id: string) => `/iframe.html?id=data-listrow--${id}&viewMode=story`;

/** Each of `controls` notes `name` in the page's `hits` when a click reaches it. */
async function recordClicks(page: Page, controls: Record<string, Locator>): Promise<void> {
  await page.evaluate(() => Object.assign(window, { hits: [] }));
  await Promise.all(
    Object.entries(controls).map(([name, control]) =>
      control.evaluate((el, label) => {
        el.addEventListener("click", () => {
          const hits: unknown = Reflect.get(window, "hits");
          if (Array.isArray(hits)) hits.push(label);
        });
      }, name),
    ),
  );
}

/** What `recordClicks` heard, as the page holds it. */
const clicks = (page: Page) => page.evaluate((): unknown => Reflect.get(window, "hits"));

const listRowLink = (page: Page) => page.getByRole("link", { name: /^Grace Hopper/ });
const tableRow = (page: Page) => page.getByRole("row", { name: /Q-1042/ });

test.describe("a linked ListRow with a link and a button in trailing", () => {
  test("the inner button takes the click, and the row's link does not follow", async ({ page }) => {
    const accept = page.getByRole("button", { name: "Accept", exact: true });
    const start = await test.step("open the story and listen for clicks", async () => {
      await page.goto(story("list-row-with-controls"));
      const url = page.url();
      await recordClicks(page, { accept, row: listRowLink(page) });
      return url;
    });
    await test.step("click the button", async () => {
      await accept.click();
    });
    await test.step("only the button heard it and the page did not move", async () => {
      expect(await clicks(page)).toEqual(["accept"]);
      expect(page.url()).toBe(start);
    });
  });

  test("the inner link follows its own href, not the row's", async ({ page }) => {
    await test.step("open the story", async () => {
      await page.goto(story("list-row-with-controls"));
    });
    await test.step("click the inner link", async () => {
      await page.getByRole("link", { name: "Notes", exact: true }).click();
    });
    await test.step("the page is at the link's href", async () => {
      await expect(page).toHaveURL(/#grace-notes$/);
    });
  });

  test("the row's label is under the row link: a click on it follows the row", async ({ page }) => {
    await test.step("open the story", async () => {
      await page.goto(story("list-row-with-controls"));
    });
    await test.step("click the row's label", async () => {
      // `force` skips Playwright's check that the text is topmost: the point is that the row link is.
      await page.getByText("Grace Hopper", { exact: true }).click({ force: true });
    });
    await test.step("the page is at the row's href", async () => {
      await expect(page).toHaveURL(/#grace$/);
    });
  });

  test("Tab reaches the row link, then its link, then its button", async ({ page }) => {
    await test.step("open the story", async () => {
      await page.goto(story("list-row-with-controls"));
      await page.getByRole("link", { name: "Notes", exact: true }).waitFor();
    });
    await test.step("Tab reaches the row link", async () => {
      await page.keyboard.press("Tab");
      await expect(listRowLink(page)).toBeFocused();
    });
    await test.step("Tab reaches the inner link", async () => {
      await page.keyboard.press("Tab");
      await expect(page.getByRole("link", { name: "Notes", exact: true })).toBeFocused();
    });
    await test.step("Tab reaches the button", async () => {
      await page.keyboard.press("Tab");
      await expect(page.getByRole("button", { name: "Accept", exact: true })).toBeFocused();
    });
  });
});

test.describe("a TableRow with a stretched TextLink, a second link and a button", () => {
  test("the inner button takes the click, and the row's link does not follow", async ({ page }) => {
    const resend = tableRow(page).getByRole("button", { name: "Resend", exact: true });
    const start = await test.step("open the story and listen for clicks", async () => {
      await page.goto(story("table-row-with-controls"));
      const url = page.url();
      const link = tableRow(page).getByRole("link", { name: "Q-1042", exact: true });
      await recordClicks(page, { resend, link });
      return url;
    });
    await test.step("click the button", async () => {
      await resend.click();
    });
    await test.step("only the button heard it and the page did not move", async () => {
      expect(await clicks(page)).toEqual(["resend"]);
      expect(page.url()).toBe(start);
    });
  });

  test("the second link follows its own href, not the row's", async ({ page }) => {
    await test.step("open the story", async () => {
      await page.goto(story("table-row-with-controls"));
    });
    await test.step("click the second link", async () => {
      await tableRow(page).getByRole("link", { name: "Naledi Dlamini", exact: true }).click();
    });
    await test.step("the page is at the link's href", async () => {
      await expect(page).toHaveURL(/#Q-1042-client$/);
    });
  });

  test("a click on the row away from its controls follows the row's href", async ({ page }) => {
    await test.step("open the story", async () => {
      await page.goto(story("table-row-with-controls"));
    });
    await test.step("click the actions cell's padding", async () => {
      // The actions cell's start corner is padding (its button sits at the end); only the stretched
      // link reaches there. `force` skips Playwright's check that the cell is topmost: the point is
      // that the row link is.
      await tableRow(page)
        .getByRole("cell")
        .last()
        .click({ force: true, position: { x: 2, y: 2 } });
    });
    await test.step("the page is at the row's href", async () => {
      await expect(page).toHaveURL(/#Q-1042$/);
    });
  });
});
