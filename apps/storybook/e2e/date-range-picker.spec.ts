import { expect, type Locator, type Page, test } from "@playwright/test";

// A British browser: the picker follows the browser's locale, so the days come first (DD/MM/YYYY).
test.use({ locale: "en-GB" });

const story = (page: Page, id: string) =>
  page.goto(`/iframe.html?id=forms-daterangepicker--${id}&viewMode=story&globals=theme:default`);

const segment = (page: Page, part: "day" | "month" | "year", side: "Start" | "End") =>
  page.getByRole("spinbutton", { name: new RegExp(`^${part}, ${side} date`, "i") });

const sideText = (page: Page, side: "Start" | "End") =>
  page.getByRole("group", { name: `${side} date` });

/**
 * What a form around the picker would post, read as data by each field's name: the posted values
 * are hidden inputs, which a user never sees, so they are read the way the form submission reads them.
 */
const posted = (page: Page, name: string) =>
  page.evaluate((field) => {
    const input = document.getElementsByName(field)[0];
    return input instanceof HTMLInputElement ? input.value : null;
  }, name);

const caption = (page: Page) => page.getByText(/^(From .* to .*\.|No period yet\.)$/);

/** Clears the range from the calendar, then types October 2026 into both sides. */
const typeBothSides = async (page: Page) => {
  await test.step("open the story and clear the range", async () => {
    await story(page, "do-presets");
    await page.getByRole("button", { name: /^Calendar/ }).click();
    await page.getByRole("button", { name: "Clear" }).click();
    await expect(caption(page)).toHaveText("No period yet.");
  });
  await test.step("type both sides", async () => {
    await segment(page, "day", "Start").click();
    await page.keyboard.type("01102026");
    await segment(page, "day", "End").click();
    await page.keyboard.type("31102026");
  });
};

/** Types an end day before the start and leaves the field. */
const typeEndBeforeStart = async (page: Page) => {
  await test.step("open the story", async () => {
    await story(page, "do-presets");
    await expect(caption(page)).toHaveText("From 2026-10-01 to 2026-10-31.");
  });
  await test.step("type an end before the start and leave the field", async () => {
    await segment(page, "day", "End").click();
    await page.keyboard.type("15092026");
    await page.keyboard.press("Tab");
  });
};

/** Opens the calendar with a click and returns its grid. */
const openCalendar = (page: Page) =>
  test.step("open the calendar", async () => {
    await story(page, "do-presets");
    await page.getByRole("button", { name: /^Calendar/ }).click();
    const grid = page.getByRole("grid");
    await expect(grid).toBeVisible();
    return grid;
  });

/** Clicks the 10th, then the 20th, in the calendar. */
const pickTenToTwenty = async (page: Page) => {
  const grid = await openCalendar(page);
  await test.step("click the 10th, then the 20th", async () => {
    await grid
      .getByRole("gridcell", { name: /\b10\b/ })
      .first()
      .click();
    await grid
      .getByRole("gridcell", { name: /\b20\b/ })
      .first()
      .click();
  });
  return grid;
};

/** Clicks one day in the calendar, then presses Escape. */
const escapeHalfPicked = async (page: Page) => {
  const grid = await openCalendar(page);
  await test.step("click the 12th, then press Escape", async () => {
    await grid
      .getByRole("gridcell", { name: /\b12\b/ })
      .first()
      .click();
    await page.keyboard.press("Escape");
  });
  return grid;
};

/** Presses the "Last 7 days" preset in the calendar. */
const pickPreset = async (page: Page) => {
  const grid = await openCalendar(page);
  await test.step("press Last 7 days", async () => {
    await page.getByRole("button", { name: "Last 7 days" }).click();
  });
  return grid;
};

// DoPresets holds the range in its own state and prints it, and posts it under `from` and `to`.
test.describe("DateRangePicker", () => {
  test("typing both sides reports the range", async ({ page }) => {
    await typeBothSides(page);
    await test.step("the caption shows the range", async () => {
      await expect(caption(page)).toHaveText("From 2026-10-01 to 2026-10-31.");
    });
  });

  test("typing both sides posts each side", async ({ page }) => {
    await typeBothSides(page);
    await test.step("each side is posted", async () => {
      await expect.poll(() => posted(page, "from")).toBe("2026-10-01");
      await expect.poll(() => posted(page, "to")).toBe("2026-10-31");
    });
  });

  test("an end before the start reports null", async ({ page }) => {
    await typeEndBeforeStart(page);
    await test.step("no period is reported or posted", async () => {
      await expect(caption(page)).toHaveText("No period yet.");
      await expect.poll(() => posted(page, "from")).toBe("");
    });
  });

  test("an end before the start marks the field invalid", async ({ page }) => {
    await typeEndBeforeStart(page);
    await test.step("the field says why and is invalid", async () => {
      // The first copy is drawn under the field; the second is the hidden polite live region's.
      await expect(page.getByText("The end date is before the start date.").first()).toBeVisible();
      await expect(segment(page, "day", "End")).toHaveAttribute("aria-invalid", "true");
    });
  });
});

test.describe("DateRangePicker calendar", () => {
  test("two clicks in the calendar pick the range", async ({ page }) => {
    await pickTenToTwenty(page);
    await test.step("the caption shows the range", async () => {
      await expect(caption(page)).toHaveText("From 2026-10-10 to 2026-10-20.");
    });
  });

  test("two clicks in the calendar close it", async ({ page }) => {
    const grid = await pickTenToTwenty(page);
    await test.step("the calendar is closed", async () => {
      await expect(grid).toBeHidden();
    });
  });

  test("the keyboard alone picks a range in the calendar", async ({ page }) => {
    const grid = await test.step("open the calendar with Enter", async () => {
      await story(page, "do-presets");
      await page.getByRole("button", { name: /^Calendar/ }).focus();
      await page.keyboard.press("Enter");
      const opened = page.getByRole("grid");
      await expect(opened).toBeVisible();
      return opened;
    });
    await test.step("pick two days with the arrows and Enter", async () => {
      // The grid opens on the range's start, 1 October 2026.
      await page.keyboard.press("ArrowRight");
      await page.keyboard.press("Enter");
      // React Aria moves focus one day on after the first Enter, to 3 October, to show a range is open.
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("Enter");
    });
    await test.step("the calendar closes on the picked range", async () => {
      await expect(grid).toBeHidden();
      await expect(caption(page)).toHaveText("From 2026-10-02 to 2026-10-10.");
    });
  });

  test("Escape closes the calendar", async ({ page }) => {
    const grid = await escapeHalfPicked(page);
    await test.step("the calendar is closed", async () => {
      await expect(grid).toBeHidden();
    });
  });

  test("Escape in the calendar leaves the range unchanged", async ({ page }) => {
    await escapeHalfPicked(page);
    await test.step("the caption still shows the old range", async () => {
      await expect(caption(page)).toHaveText("From 2026-10-01 to 2026-10-31.");
    });
  });

  test("a preset reports its range", async ({ page }) => {
    await pickPreset(page);
    await test.step("the caption and both sides show the preset's range", async () => {
      await expect(caption(page)).toHaveText("From 2026-10-25 to 2026-10-31.");
      await expect(sideText(page, "Start")).toHaveText("25/10/2026");
      await expect(sideText(page, "End")).toHaveText("31/10/2026");
    });
  });

  test("a preset closes the calendar", async ({ page }) => {
    const grid = await pickPreset(page);
    await test.step("the calendar is closed", async () => {
      await expect(grid).toBeHidden();
    });
  });
});

/** Opens the in-dialog story's calendar; returns the dialog and the grid. */
const openInDialog = (page: Page) =>
  test.step("open the calendar in the dialog", async () => {
    await story(page, "in-dialog");
    const modal = page.getByRole("dialog", { name: "Filter the timeline" });
    await expect(modal).toBeVisible();
    await modal.getByRole("button", { name: /^Calendar/ }).click();
    const grid = page.getByRole("grid");
    await expect(grid).toBeVisible();
    return { modal, grid };
  });

// A modal <dialog> makes everything outside it inert, and react-aria portals the calendar to
// <body>: the calendar must still open above the dialog and pick a range.
test(`DateRangePicker in a Dialog opens its calendar above it`, async ({ page }) => {
  const { grid } = await openInDialog(page);
  await test.step("the whole calendar is on screen", async () => {
    await expect(grid).toBeInViewport({ ratio: 1 });
  });
});

test(`DateRangePicker in a Dialog picks a range in its calendar`, async ({ page }) => {
  const { modal, grid } = await openInDialog(page);
  await test.step("click the 5th, then the 15th", async () => {
    await grid.getByRole("gridcell", { name: /\b5\b/ }).first().click();
    await grid
      .getByRole("gridcell", { name: /\b15\b/ })
      .first()
      .click();
  });
  await test.step("the range is picked and the dialog stays", async () => {
    await expect(grid).toBeHidden();
    await expect(sideText(page, "Start")).toHaveText("05/10/2026");
    await expect(sideText(page, "End")).toHaveText("15/10/2026");
    await expect(modal).toBeVisible();
  });
});

/**
 * The arrow drawn over a dropdown: its width, 0 when it is hidden, and its gap to the dropdown's edge.
 * It is decorative, so it has no role or name to find it by.
 */
const arrowOf = (page: Page, name: "Month" | "Year") =>
  page.getByRole("combobox", { name, exact: true }).evaluate((select) => {
    const arrow = select.parentElement?.querySelector("svg")?.getBoundingClientRect(); // look-ok: the arrow must clear the edge, which no story can assert
    return {
      width: arrow?.width ?? 0,
      gap: select.getBoundingClientRect().right - (arrow?.right ?? Infinity), // look-ok: as above
    };
  });

const edges = (control: Locator) =>
  control.evaluate((el) => {
    const { left, right, width, height } = el.getBoundingClientRect(); // look-ok: a header wider than the days widens the whole calendar
    return { left, right, width, height };
  });

test.describe("DateRangePicker calendar header with a mouse", () => {
  for (const name of ["Month", "Year"] as const) {
    test(`the ${name} dropdown's arrow is at least 8px from its edge`, async ({ page }) => {
      await openCalendar(page);
      const arrow = await arrowOf(page, name);
      expect(arrow.width, "the arrow shows").toBeGreaterThan(0);
      expect(arrow.gap).toBeGreaterThanOrEqual(8);
    });
  }

  test("the dropdowns are as tall as the previous button", async ({ page }) => {
    await openCalendar(page);
    const previous = await edges(page.getByRole("button", { name: /^Previous/ }).first());
    const month = await edges(page.getByRole("combobox", { name: "Month", exact: true }));
    const year = await edges(page.getByRole("combobox", { name: "Year", exact: true }));
    expect(month.height).toBe(previous.height);
    expect(year.height).toBe(previous.height);
  });

  test("the header is no wider than the days in September", async ({ page }) => {
    const grid = await openCalendar(page);
    await page.getByRole("combobox", { name: "Month", exact: true }).selectOption("September");
    const previous = await edges(page.getByRole("button", { name: /^Previous/ }).first());
    const next = await edges(page.getByRole("button", { name: /^Next/ }).first());
    // Seven days, not the grid: a wider header stretches the grid with it.
    const day = await edges(grid.getByRole("gridcell").getByRole("button").first());
    expect(next.right - previous.left).toBeLessThanOrEqual(7 * day.width);
  });
});
