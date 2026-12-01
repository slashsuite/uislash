import { expect, test, type Page } from "@playwright/test";
import { referenceTheme } from "./reference-theme.js";
import { COUNT_TRANSITIONS, RECORD_CAPTURE, captured, morphBox, transitions } from "./morph.js";

/** Morph on the phone, whose short screen leaves a long list's far cards off it. */

/** Opens the long list with the transition counter and the capture recorder installed. */
async function open(page: Page) {
  await page.addInitScript(COUNT_TRANSITIONS);
  await page.addInitScript(RECORD_CAPTURE);
  await page.goto(
    `/iframe.html?id=feedback-morph--long-list&viewMode=story&globals=theme:${referenceTheme}`,
  );
  const first = page.getByRole("button", { name: "Open Market 1", exact: true });
  await expect(first).toBeVisible();
  return first;
}

/** Opens the first card and comes back, each way through one transition. */
async function openAndBack(page: Page, first: ReturnType<Page["getByRole"]>) {
  await first.click();
  await expect(page.getByRole("heading", { name: "Market 1", exact: true })).toBeVisible();
  expect(await transitions(page)).toBe(1);
  await page.getByRole("button", { name: "Back" }).click();
  await expect(first).toBeVisible();
  expect(await transitions(page)).toBe(2);
}

test.describe("a long list", () => {
  test("names only the cards near the screen", async ({ page }) => {
    const first = await test.step("open the story", async () => open(page));
    await test.step("only the cards near the screen are named", async () => {
      await expect(morphBox(page, "long-1")).toHaveAttribute("data-morph-near", "");
      await expect(morphBox(page, "long-30")).not.toHaveAttribute("data-morph-near");
    });
    await test.step("scroll the thirtieth card near", async () => {
      await page
        .getByRole("button", { name: "Open Market 30", exact: true })
        .scrollIntoViewIfNeeded();
      await expect(morphBox(page, "long-30")).toHaveAttribute("data-morph-near", "");
      await page.evaluate(() => window.scrollTo(0, 0));
    });
    await test.step("open the first card and go back", async () => openAndBack(page, first));
    await test.step("only the near cards were captured named", async () => {
      // The list remounted inside the transition, and only its near cards were captured named.
      const back = await captured(page);
      expect(back).toContain("hc-morph-long-1");
      expect(back).not.toContain("hc-morph-long-30");
    });
  });

  test("the page fade names no box", async ({ page }) => {
    const first = await test.step("open the story", async () => open(page));
    await test.step("open the first card and go back", async () => openAndBack(page, first));
    await test.step("the root transition names no box", async () => {
      // The page's fade is the root transition, captured at the viewport's size: it names no box.
      const back = await captured(page);
      expect(back).toContain("root");
      expect(back.filter((name) => name !== "root" && !name.startsWith("hc-morph-long-"))).toEqual(
        [],
      );
    });
  });
});
