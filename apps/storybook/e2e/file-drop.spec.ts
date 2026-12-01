import { expect, test, type Page } from "@playwright/test";

// FileDrop's file input covers its whole zone, invisible, so whatever a pointer does anywhere in the
// zone (a click, a file dragged onto it) lands on the input itself, not on the label around it. A
// label would forward a click to its input too, so the check is on the first click the page hears:
// its target is the input. Playwright cannot drag a file from the OS, so the drop's landing is shown
// by the same hit, and the file arrives through the input's own chooser.

const story = "/iframe.html?id=forms-filedrop--do-chosen&viewMode=story";
const prompt = "Drop a bank statement here or click to choose";

/** The element type each click on the page lands on, in order, from the next click on. */
const recordClicks = (page: Page) =>
  page.evaluate(() => {
    const hits: string[] = [];
    Object.assign(window, { hits });
    document.addEventListener(
      "click",
      (event) => hits.push(event.target instanceof Element ? event.target.localName : ""),
      { capture: true },
    );
  });

/** What `recordClicks` heard, as the page holds it. */
const clicks = (page: Page) => page.evaluate((): unknown => Reflect.get(window, "hits"));

for (const [where, position] of [
  ["its centre", undefined],
  ["a corner of its padding", { x: 3, y: 3 }],
] as const) {
  /** Clicks the zone at `where` and returns the chooser it opened. */
  const clickZone = async (page: Page) => {
    const chooser = page.waitForEvent("filechooser");
    await page.getByText(prompt, { exact: true }).click(position === undefined ? {} : { position });
    return chooser;
  };

  test(`a click at ${where} lands on the input`, async ({ page }) => {
    await test.step("open the story and listen for clicks", async () => {
      await page.goto(story);
      // The zone is the label: the prompt is its text. A file input has no role, so it is found by that name.
      const input = page.getByLabel(prompt, { exact: true });
      await expect(input).toHaveAttribute("type", "file");
      await recordClicks(page);
    });
    const picked = await test.step(`click the zone at ${where}`, async () => clickZone(page));
    await test.step("the click landed on the input, which opened a single-file chooser", async () => {
      expect(await clicks(page)).toEqual(["input"]);
      expect(picked.isMultiple()).toBe(false);
    });
  });

  test(`a file chosen after a click at ${where} is named in the zone`, async ({ page }) => {
    await test.step("open the story", async () => {
      await page.goto(story);
    });
    const picked = await test.step(`click the zone at ${where}`, async () => clickZone(page));
    await test.step("choose a file", async () => {
      await picked.setFiles({
        name: "statement.csv",
        mimeType: "text/csv",
        buffer: Buffer.from("a,b"),
      });
    });
    await test.step("the zone names the file and the input holds it", async () => {
      await expect(page.getByText("statement.csv", { exact: true })).toBeVisible();
      const files = page
        .getByLabel("statement.csv", { exact: true })
        .evaluate((el) =>
          el instanceof HTMLInputElement ? [...(el.files ?? [])].map((f) => f.name) : [],
        );
      expect(await files).toEqual(["statement.csv"]);
    });
  });
}

test("files set on the zone's input show their name in the zone", async ({ page }) => {
  await test.step("open the story", async () => {
    await page.goto(story);
  });
  await test.step("set a file on the input", async () => {
    await page
      .getByLabel(prompt, { exact: true })
      .setInputFiles({ name: "march.csv", mimeType: "text/csv", buffer: Buffer.from("a,b") });
  });
  await test.step("the zone shows the file's name in place of the prompt", async () => {
    await expect(page.getByText("march.csv", { exact: true })).toBeVisible();
    await expect(page.getByText(prompt, { exact: true })).toBeHidden();
  });
});
