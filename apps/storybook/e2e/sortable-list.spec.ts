import { expect, type Locator, type Page, test } from "@playwright/test";
import { inOrder } from "../scripts/inOrder.js";

const story = (id: string) => `/iframe.html?id=${id}&viewMode=story`;

/** The moves a story's list reported, in order (the story writes them on its caption, as data). */
async function moves(page: Page, index = 0): Promise<unknown> {
  const raw = await page
    .getByText(/^(No moves yet\.|\d+ moved\.)$/)
    .nth(index)
    .getAttribute("data-moves");
  return JSON.parse(raw ?? "[]");
}

const list = (page: Page, name = "Task queue") => page.getByRole("grid", { name });

/** The item titles under one section heading, top to bottom, read from their handles. */
async function sectionTitles(grid: Locator, section: string): Promise<string[]> {
  return grid
    .getByRole("rowgroup", { name: section })
    .getByRole("button", { name: /^Reorder / })
    .evaluateAll((handles) =>
      handles.map((h) => (h.getAttribute("aria-label") ?? "").replace(/^Reorder /, "")),
    );
}

/** The count a section's heading shows. */
const count = (grid: Locator, section: string) =>
  grid.getByRole("rowgroup", { name: section }).getByRole("rowheader");

const row = (grid: Locator, title: string) => grid.getByRole("row", { name: title, exact: true });

/**
 * Drags a row by its grip handle, the only place a pointer drag starts. react-aria leaves the
 * handle's button to the keyboard (it takes no pointer events, and a box over it takes the press),
 * so the pointer goes to the button's spot without the hit check, then presses and moves as
 * `dragTo` does.
 */
async function dragByGrip(
  grid: Locator,
  title: string,
  target: Locator,
  targetPosition?: { x: number; y: number },
) {
  await grid.getByRole("button", { name: `Reorder ${title}`, exact: true }).hover({ force: true });
  await grid.page().mouse.down();
  await target.hover(targetPosition ? { position: targetPosition } : {});
  await grid.page().mouse.up();
}

const URGENT = [
  "Restore the nightly backup",
  "Renew the TLS certificate",
  "Fix the failing payment webhook",
] as const;

/** Presses each key in turn. */
async function press(page: Page, keys: string[]) {
  // Order matters: a key goes only once the one before it has landed.
  await inOrder(keys, async (key) => page.keyboard.press(key));
}

/** The Default story's item titles, top to bottom: Urgent, then High. */
const ROWS = [
  ...URGENT,
  "Ship the invoice export",
  "Answer the landlord about the lease",
  "Book the car service",
  "Review the quote template",
  "Archive last year's receipts",
] as const;

/**
 * The keyboard move, as the docs write it: focus on the list's first row, ArrowDown to the row,
 * ArrowRight to its "Reorder" handle, Enter to pick it up. Each ArrowUp or ArrowDown then moves the
 * drop line one gap, across section headings too, and Enter drops. A key sent before focus has
 * moved for the last one can land on the wrong element, so each step waits for where focus lands.
 */
async function pickUp(page: Page, rowIndex: number) {
  const grid = list(page);
  // Focus the first row as the other keyboard specs do, rather than counting on a first Tab.
  await row(grid, ROWS[0]).focus();
  await expect(row(grid, ROWS[0])).toBeFocused();
  // Order matters: each ArrowDown waits for focus to land before the next.
  await inOrder(
    Array.from({ length: rowIndex }, (_, n) => ROWS[n + 1] ?? ""),
    async (name) => {
      await page.keyboard.press("ArrowDown");
      await expect(row(grid, name)).toBeFocused();
    },
  );
  await page.keyboard.press("ArrowRight");
  await expect(grid.getByRole("button", { name: `Reorder ${ROWS[rowIndex] ?? ""}` })).toBeFocused();
  await startDrag(page, ROWS[rowIndex] ?? "");
}

/** Enter on the focused handle of `title`'s row, then wait until that row is dragging. */
async function startDrag(page: Page, title: string) {
  await page.keyboard.press("Enter");
  await expect(row(list(page), title)).toHaveAttribute("data-dragging");
  // The row is marked before react-aria's drag manager takes the keyboard; it moves focus to the
  // list it drops into when it does, and a key pressed before that is lost.
  await expect(list(page)).toBeFocused();
}

async function open(page: Page, id = "data-sortablelist--default") {
  await page.goto(story(id));
  await list(page, id.endsWith("two-lists") ? "Home queue" : "Task queue").waitFor();
}

test("SortableList: dragging the third row above the first reports one move and the story reorders", async ({
  page,
}) => {
  const grid = await test.step("open the story", async () => {
    await open(page);
    return list(page);
  });
  await test.step("drag the third row above the first by its grip", async () => {
    await dragByGrip(grid, URGENT[2], row(grid, URGENT[0]), { x: 200, y: 4 });
  });
  await test.step("one move is reported and the rows reorder", async () => {
    await expect
      .poll(() => moves(page))
      .toEqual([{ id: "t3", section: "urgent", target: { id: "t1", position: "before" } }]);
    expect(await sectionTitles(grid, "Urgent")).toEqual([URGENT[2], URGENT[0], URGENT[1]]);
  });
});

test("SortableList: a drag into another section reports that section and raises its count", async ({
  page,
}) => {
  const grid = list(page);
  await test.step("open the story", async () => {
    await open(page);
    await expect(count(grid, "High")).toHaveText("High5");
  });
  await test.step("drag the first urgent row into High", async () => {
    await dragByGrip(grid, URGENT[0], row(grid, "Answer the landlord about the lease"), {
      x: 200,
      y: 4,
    });
  });
  await test.step("the move names High and the counts follow", async () => {
    await expect
      .poll(() => moves(page))
      .toEqual([{ id: "t1", section: "high", target: { id: "t5", position: "before" } }]);
    await expect(count(grid, "High")).toHaveText("High6");
    await expect(count(grid, "Urgent")).toHaveText("Urgent2");
    expect((await sectionTitles(grid, "High"))[1]).toBe(URGENT[0]);
  });
});

test("SortableList: a drag that starts on the row, not its handle, moves nothing", async ({
  page,
}) => {
  const grid = await test.step("open the story", async () => {
    await open(page);
    return list(page);
  });
  await test.step("drag a row by its body", async () => {
    await row(grid, URGENT[2]).dragTo(row(grid, URGENT[0]), { targetPosition: { x: 200, y: 4 } });
  });
  await test.step("only the later handle drag is reported", async () => {
    // A refused drag fires nothing, so there is no event to wait for: a handle drag after it lands,
    // and must be the only move reported.
    await dragByGrip(grid, URGENT[1], row(grid, URGENT[0]), { x: 200, y: 4 });
    await expect
      .poll(() => moves(page))
      .toEqual([{ id: "t2", section: "urgent", target: { id: "t1", position: "before" } }]);
    expect(await sectionTitles(grid, "Urgent")).toEqual([URGENT[1], URGENT[0], URGENT[2]]);
  });
});

test("SortableList: a drop on the empty section's Drop here row reports the section and no target", async ({
  page,
}) => {
  const grid = await test.step("open the story", async () => {
    await open(page);
    return list(page);
  });
  await test.step("drop a row on Drop here", async () => {
    await dragByGrip(grid, URGENT[1], row(grid, "Drop here"));
  });
  await test.step("the move names Low and no target", async () => {
    await expect.poll(() => moves(page)).toEqual([{ id: "t2", section: "low" }]);
    expect(await sectionTitles(grid, "Low")).toEqual([URGENT[1]]);
    await expect(row(grid, "Drop here")).toHaveCount(0);
  });
});

test("SortableList: two lists on one page never take each other's items", async ({ page }) => {
  const { home, work } = await test.step("open the two-lists story", async () => {
    await open(page, "data-sortablelist--two-lists");
    return { home: list(page, "Home queue"), work: list(page, "Work queue") };
  });
  await test.step("drag across the lists both ways", async () => {
    await dragByGrip(work, "Plan the sprint", row(home, URGENT[0]), { x: 100, y: 4 });
    await dragByGrip(home, URGENT[1], row(work, "Plan the sprint"), { x: 100, y: 4 });
  });
  await test.step("only the in-list drag is reported", async () => {
    // A drop that is refused fires nothing, so there is no event to wait for: the next in-list drag
    // proves the page settled, and the earlier ones must still have reported nothing.
    await dragByGrip(work, "Write the release notes", row(work, "Plan the sprint"), {
      x: 100,
      y: 4,
    });
    await expect
      .poll(() => moves(page, 1))
      .toEqual([{ id: "w2", section: "work", target: { id: "w1", position: "before" } }]);
    expect(await moves(page, 0)).toEqual([]);
  });
});

test("SortableList: from the keyboard, the second item moves to first", async ({ page }) => {
  const grid = await test.step("open the story", async () => {
    await open(page);
    return list(page);
  });
  await test.step("pick up the second item and move it up twice", async () => {
    // The drop line starts after the item picked up; two steps up is before the first.
    await pickUp(page, 1);
    await press(page, ["ArrowUp", "ArrowUp", "Enter"]);
  });
  await test.step("it is reported and shown first", async () => {
    await expect
      .poll(() => moves(page))
      .toEqual([{ id: "t2", section: "urgent", target: { id: "t1", position: "before" } }]);
    expect(await sectionTitles(grid, "Urgent")).toEqual([URGENT[1], URGENT[0], URGENT[2]]);
  });
});

for (const [name, keys] of [
  ["Escape", ["Escape"]],
  // Tab does not leave the list during a move: it cycles the page's drop areas (here only this
  // one), and only Enter or Escape ends the move.
  ["Tab, then Escape", ["Tab", "Escape"]],
] as const) {
  test(`SortableList: ${name} mid-move leaves the order as it was`, async ({ page }) => {
    const grid = await test.step("open the story", async () => {
      await open(page);
      return list(page);
    });
    await test.step(`pick up the second item, move it, then press ${name}`, async () => {
      await pickUp(page, 1);
      await press(page, ["ArrowUp", "ArrowUp", ...keys]);
    });
    await test.step("focus is back on the handle and the order is unchanged", async () => {
      const handle = grid.getByRole("button", { name: `Reorder ${URGENT[1]}` });
      await expect(handle).toBeFocused();
      await expect(row(grid, URGENT[1])).not.toHaveAttribute("data-dragging");
      expect(await sectionTitles(grid, "Urgent")).toEqual([...URGENT]);
    });
    await test.step("a finished move after it is the only one reported", async () => {
      // A cancelled move fires nothing, so there is no event to wait for: a finished move after it
      // lands, and must be the only one reported.
      await startDrag(page, URGENT[1]);
      await press(page, ["ArrowUp", "ArrowUp", "Enter"]);
      await expect
        .poll(() => moves(page))
        .toEqual([{ id: "t2", section: "urgent", target: { id: "t1", position: "before" } }]);
    });
  });
}

test("SortableList: from the keyboard, an item moves into the next section", async ({ page }) => {
  const grid = await test.step("open the story", async () => {
    await open(page);
    return list(page);
  });
  await test.step("pick up the last urgent item and move it down once", async () => {
    // The last item of Urgent: one step down crosses the High heading, to before High's first item.
    await pickUp(page, 2);
    await press(page, ["ArrowDown", "Enter"]);
  });
  await test.step("it is reported in High, first", async () => {
    await expect
      .poll(() => moves(page))
      .toEqual([{ id: "t3", section: "high", target: { id: "t4", position: "before" } }]);
    await expect(count(grid, "High")).toHaveText("High6");
    expect((await sectionTitles(grid, "High"))[0]).toBe(URGENT[2]);
  });
});

test("SortableList: from the keyboard, a drop on the empty section reports the section and no target", async ({
  page,
}) => {
  const grid = await test.step("open the story", async () => {
    await open(page);
    return list(page);
  });
  await test.step("pick up the last High item and move it down once", async () => {
    // The last item of High (row 8): one step down is the empty Low section's Drop here row.
    await pickUp(page, 7);
    await press(page, ["ArrowDown", "Enter"]);
  });
  await test.step("the move names Low and no target", async () => {
    await expect.poll(() => moves(page)).toEqual([{ id: "t8", section: "low" }]);
    expect(await sectionTitles(grid, "Low")).toEqual(["Archive last year's receipts"]);
  });
});
