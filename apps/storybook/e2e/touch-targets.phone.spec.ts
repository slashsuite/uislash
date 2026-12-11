import { expect, test, type Locator, type Page } from "@playwright/test";
import { referenceTheme } from "./reference-theme.js";

/**
 * What a finger reaches on a phone: small controls answer a tap within 44px, the days and the
 * dropdowns of an open calendar are drawn that tall, and the calendar still fits a 320px screen.
 */

// No entrance to wait out: a box read once a control shows is the resting one.
test.use({ reducedMotion: "reduce" });

const open = async (page: Page, id: string) => {
  await page.goto(`/iframe.html?id=${id}&viewMode=story&globals=theme:${referenceTheme}`);
  expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches), "a finger").toBe(true);
};

const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", typeof name === "string" ? { name, exact: true } : { name });

/**
 * Aims a tap at a point from the control's top left corner, and fails unless the control is what it
 * would hit. `trial` stops short of the tap.
 */
const reaches = (control: Locator, x: number, y: number) =>
  control.tap({ trial: true, position: { x, y } });

/** The points 21px above and below the centre of a control `height` px tall inside its border. */
const reaches44 = async (control: Locator, height: number) => {
  await reaches(control, 12, height / 2 - 21);
  await reaches(control, 12, height / 2 + 21);
};

/** The open calendar's own dialog: inside a modal it is the inner one, so the last. */
const calendar = (page: Page) =>
  page
    .getByRole("dialog")
    .filter({ has: page.getByRole("grid") })
    .last();

for (const [what, id, name, height] of [
  ["a Dialog's close button", "feedback-dialog--default", "Close", 24],
  ["a Drawer's close button", "feedback-drawer--default", "Close", 36],
  ["AppShell's Menu button", "layout-appshell--long-page", "Menu", 36],
  ["a DateField's calendar button", "forms-datefield--filled", /^Calendar/, 28],
  ["a DateTimeField's calendar button", "forms-datetimefield--calendar", /^Calendar/, 28],
  ["a DateRangePicker's calendar button", "forms-daterangepicker--default", /^Calendar/, 28],
  ["a search field's clear button", "forms-input--search-with-value", "Clear search", 24],
] as const) {
  test(`${what} answers a tap within 44px`, async ({ page }) => {
    await test.step("open the story", () => open(page, id));
    await test.step("21px above and below its centre is still the button", () =>
      reaches44(button(page, name), height));
  });
}

test("a toast's dismiss button answers a tap within 44px", async ({ page }) => {
  await test.step("save, which shows a toast", async () => {
    await open(page, "feedback-toast--do-saved");
    await button(page, "Save").click();
  });
  await test.step("21px above and below its centre is still the button", () =>
    reaches44(button(page, "Dismiss"), 24));
});

for (const [picker, id] of [
  ["DateField", "forms-datefield--open"],
  ["DateRangePicker", "forms-daterangepicker--open"],
] as const) {
  for (const name of [/^Previous/, /^Next/, "Clear"]) {
    test(`${String(name)} in an open ${picker} answers a tap within 44px`, async ({ page }) => {
      const control = calendar(page)
        .getByRole("button", typeof name === "string" ? { name, exact: true } : { name })
        .first();
      await test.step("open the story", () => open(page, id));
      await test.step("21px above and below its centre is still the button", () =>
        reaches44(control, 28));
    });
  }

  test(`an open ${picker}'s days and dropdowns are 44px tall`, async ({ page }) => {
    await test.step("open the story at 390px wide", async () => {
      await page.setViewportSize({ width: 390, height: 844 });
      await open(page, id);
      await expect(calendar(page)).toBeVisible();
    });
    await test.step("a day answers 44px across and 44px down", async () => {
      const day = page.getByRole("gridcell").getByRole("button", { disabled: false }).first();
      await reaches(day, 43, 22);
      await reaches(day, 20, 43);
    });
    await test.step("both dropdowns answer 44px down", async () => {
      // From inside the 1px border, so 42 is the box's last row.
      await reaches(calendar(page).getByRole("combobox", { name: "Month" }), 20, 42);
      await reaches(calendar(page).getByRole("combobox", { name: "Year" }), 20, 42);
    });
  });
}

/** The points 21px left, right, above and below the centre of a 44px day. */
const reachesAround = async (day: Locator) => {
  await reaches(day, 22 - 21, 22);
  await reaches(day, 22 + 21, 22);
  await reaches(day, 22, 22 - 21);
  await reaches(day, 22, 22 + 21);
};

for (const [picker, id, modalName] of [
  ["DateField", "forms-datefield--in-dialog", "Mark as paid"],
  ["DateRangePicker", "forms-daterangepicker--in-dialog", "Filter the timeline"],
] as const) {
  test(`a ${picker}'s days in a Dialog answer 44 by 44 at 390px`, async ({ page }) => {
    await test.step("open the calendar from the Dialog at 390px wide", async () => {
      await page.setViewportSize({ width: 390, height: 844 });
      await open(page, id);
      await page
        .getByRole("dialog", { name: modalName })
        .getByRole("button", { name: /^Calendar/ })
        .click();
      await expect(calendar(page)).toBeVisible();
    });
    // A probe 21px past the centre of a 44px day lands on the next day when the day is narrower.
    const days = calendar(page).getByRole("gridcell").getByRole("button", { disabled: false });
    await test.step("21px from the first day's centre, every way, is still that day", () =>
      reachesAround(days.first()));
    await test.step("21px from a mid-month day's centre, every way, is still that day", () =>
      reachesAround(days.nth(10)));
    await test.step("21px from the last day's centre, every way, is still that day", () =>
      reachesAround(days.last()));
  });
}

for (const [name, role] of [
  ["Full, date", "spinbutton"],
  ["Full, search", "searchbox"],
  ["Small date", "spinbutton"],
  ["Small search", "searchbox"],
  ["Small range", "spinbutton"],
] as const) {
  test(`a Dialog with one field opens on it and does not scroll: ${name}`, async ({ page }) => {
    const field = page.getByRole("dialog", { name: "One field" }).getByRole(role).first();
    await test.step("open the Dialog", async () => {
      await open(page, "forms-datefield--only-field-in-dialog");
      await button(page, name).tap();
    });
    await test.step("the field has the focus", () => expect(field).toBeFocused());
    await test.step("its body does not scroll, either way", async () => {
      // testid: a Dialog's scrolling body has no role or text of its own.
      const moved = await page.getByTestId("dialog-body").evaluate((body) => {
        body.scrollBy(50, 50);
        return { across: body.scrollLeft, down: body.scrollTop };
      });
      expect(moved).toEqual({ across: 0, down: 0 });
    });
  });
}

/** The calendar's own controls are on the screen, and nothing scrolls sideways to reach them. */
const fitsAcross = async (page: Page) => {
  const control = (name: RegExp) => calendar(page).getByRole("button", { name }).first();
  await expect(control(/^Previous/)).toBeInViewport({ ratio: 1 });
  await expect(control(/^Next/)).toBeInViewport({ ratio: 1 });
  expect(
    await page.evaluate(() => {
      window.scrollTo(50, 0);
      return window.scrollX;
    }),
    "the page does not scroll sideways",
  ).toBe(0);
};

test.describe("at 320px wide", () => {
  test.use({ viewport: { width: 320, height: 568 } });

  test("a DateField's calendar fits the screen", async ({ page }) => {
    await test.step("open the calendar", async () => {
      await open(page, "forms-datefield--filled");
      await button(page, /^Calendar/).click();
    });
    await test.step("it lies within the screen's width", () => fitsAcross(page));
  });

  test("the calendar of a DateField in a Dialog fits the screen", async ({ page }) => {
    const modal = page.getByRole("dialog", { name: "Mark as paid" });
    await test.step("open the calendar", async () => {
      await open(page, "forms-datefield--in-dialog");
      await modal.getByRole("button", { name: /^Calendar/ }).click();
    });
    await test.step("it lies within the screen's width", () => fitsAcross(page));
    await test.step("its frame ends before the screen does: a tap beside it closes it", async () => {
      await page.touchscreen.tap(318, 400);
      await expect(page.getByRole("grid")).toBeHidden();
    });
  });

  test("the calendar of a DateRangePicker in a Dialog fits the screen", async ({ page }) => {
    await test.step("open the calendar", async () => {
      await open(page, "forms-daterangepicker--in-dialog");
      await page
        .getByRole("dialog", { name: "Filter the timeline" })
        .getByRole("button", { name: /^Calendar/ })
        .click();
    });
    await test.step("it lies within the screen's width", () => fitsAcross(page));
  });

  test("Clear is in reach on a short screen, in a Dialog", async ({ page }) => {
    const modal = page.getByRole("dialog", { name: "Mark as paid" });
    const clear = calendar(page).getByRole("button", { name: "Clear", exact: true });
    await test.step("open the calendar", async () => {
      await open(page, "forms-datefield--in-dialog");
      await modal.getByRole("button", { name: /^Calendar/ }).click();
    });
    await test.step("a tap on Clear closes the calendar", async () => {
      await clear.tap();
      await expect(page.getByRole("grid")).toBeHidden();
    });
  });
});
