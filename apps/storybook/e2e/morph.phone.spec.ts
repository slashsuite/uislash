import { expect, test } from "@playwright/test";
import { referenceTheme } from "./reference-theme.js";
import { COUNT_TRANSITIONS, RECORD_CAPTURE, captured, morphBox, transitions } from "./morph.js";

/** Morph on the phone, whose short screen leaves a long list's far cards off it. */

test.describe("a long list", () => {
  test("names only the cards near the screen, and the page fade names no box", async ({ page }) => {
    await page.addInitScript(COUNT_TRANSITIONS);
    await page.addInitScript(RECORD_CAPTURE);
    await page.goto(
      `/iframe.html?id=feedback-morph--long-list&viewMode=story&globals=theme:${referenceTheme}`,
    );
    const first = page.getByRole("button", { name: "Open Market 1", exact: true });
    await expect(first).toBeVisible();
    // Only the cards near the screen are named: the first is, the thirtieth is not until it nears.
    await expect(morphBox(page, "long-1")).toHaveAttribute("data-morph-near", "");
    await expect(morphBox(page, "long-30")).not.toHaveAttribute("data-morph-near");
    await page
      .getByRole("button", { name: "Open Market 30", exact: true })
      .scrollIntoViewIfNeeded();
    await expect(morphBox(page, "long-30")).toHaveAttribute("data-morph-near", "");
    await page.evaluate(() => window.scrollTo(0, 0));

    await first.click();
    await expect(page.getByRole("heading", { name: "Market 1", exact: true })).toBeVisible();
    expect(await transitions(page)).toBe(1);
    await page.getByRole("button", { name: "Back" }).click();
    await expect(first).toBeVisible();
    expect(await transitions(page)).toBe(2);
    // The list remounted inside the transition, and only its near cards were captured named.
    const back = await captured(page);
    expect(back).toContain("hc-morph-long-1");
    expect(back).not.toContain("hc-morph-long-30");
    // The page's fade is the root transition, captured at the viewport's size: it names no box.
    expect(back).toContain("root");
    expect(back.filter((name) => name !== "root" && !name.startsWith("hc-morph-long-"))).toEqual(
      [],
    );
  });
});
