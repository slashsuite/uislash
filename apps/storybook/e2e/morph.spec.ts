import { expect, test } from "@playwright/test";
import { referenceTheme } from "./reference-theme.js";
import {
  COUNT_TRANSITIONS,
  RECORD_CAPTURE,
  captured,
  morphBox,
  open,
  transitions,
} from "./morph.js";

/**
 * Morph in the Default story: the browser captures each card in the grid under its own
 * view-transition name and the detail under the name of the card that opened it (read from the
 * transition's own pseudo-elements, not from a style), the change runs through one view transition
 * each way, under reduced motion it runs none, and where the browser has no View Transitions the
 * page still swaps. The part has no colour, so the reference theme is enough. The long list, which
 * needs a short screen, is morph.phone.spec.ts.
 */

test("each card has its own name, and the detail takes the pressed card's", async ({ page }) => {
  await test.step("open the story", async () => {
    await page.addInitScript(RECORD_CAPTURE);
    await open(page);
  });

  await test.step("open Shop B", async () => {
    await page.getByRole("button", { name: "Open Shop B" }).click();
    await expect(page.getByRole("heading", { name: "Shop B" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Open Shop A" })).toHaveCount(0);
  });
  await test.step("the detail is captured under Shop B's card name", async () => {
    // The browser captured the detail under Shop B's card name, so the card grows into it.
    expect(await captured(page)).toEqual(expect.arrayContaining(["hc-morph-shop-b"]));
  });

  await test.step("go back", async () => {
    await page.getByRole("button", { name: "Back" }).click();
    await expect(page.getByRole("button", { name: "Open Shop B" })).toBeVisible();
  });
  await test.step("every card is captured under a name of its own", async () => {
    // Back in the grid, every card was captured under a name of its own, Shop B's the same as before.
    expect(await captured(page)).toEqual(
      expect.arrayContaining(["hc-morph-shop-a", "hc-morph-shop-b", "hc-morph-shop-c"]),
    );
  });
});

test("the change runs one view transition each way", async ({ page }) => {
  await test.step("open the story", async () => {
    await page.addInitScript(COUNT_TRANSITIONS);
    await open(page);
  });
  await test.step("opening Shop B runs one view transition", async () => {
    await page.getByRole("button", { name: "Open Shop B" }).click();
    await expect(page.getByRole("heading", { name: "Shop B" })).toBeVisible();
    expect(await transitions(page)).toBe(1);
  });
  await test.step("going back runs one more", async () => {
    await page.getByRole("button", { name: "Back" }).click();
    await expect(page.getByRole("button", { name: "Open Shop B" })).toBeVisible();
    expect(await transitions(page)).toBe(2);
  });
});

test("under reduced motion the page swaps with no transition", async ({ page }) => {
  await test.step("open the story under reduced motion", async () => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.addInitScript(COUNT_TRANSITIONS);
    await open(page);
  });
  await test.step("open Shop B", async () => {
    await page.getByRole("button", { name: "Open Shop B" }).click();
    await expect(page.getByRole("heading", { name: "Shop B" })).toBeVisible();
  });
  await test.step("no view transition ran", async () => {
    expect(await transitions(page)).toBe(0);
  });
});

test("where the browser has no View Transitions the page still swaps", async ({ page }) => {
  await test.step("open the story with no View Transitions", async () => {
    await page.addInitScript(() => {
      Reflect.deleteProperty(Document.prototype, "startViewTransition");
      Reflect.deleteProperty(document, "startViewTransition");
    });
    await open(page);
  });
  await test.step("open Shop B", async () => {
    await page.getByRole("button", { name: "Open Shop B" }).click();
    await expect(page.getByRole("heading", { name: "Shop B" })).toBeVisible();
  });
  await test.step("go back", async () => {
    await page.getByRole("button", { name: "Back" }).click();
    await expect(page.getByRole("button", { name: "Open Shop B" })).toBeVisible();
  });
});

for (const [story, name, when] of [
  ["back-restores-scroll", "restore", "in a layout effect"],
  ["back-restores-scroll-async", "restoreasync", "a few microtasks after the commit"],
] as const) {
  test(`Back after the list's scroll is restored ${when} shrinks into the card that was opened`, async ({
    page,
  }) => {
    const stall = page.getByRole("button", { name: "Open Stall 30", exact: true });
    await test.step("open the story and scroll to Stall 30", async () => {
      await page.addInitScript(RECORD_CAPTURE);
      await page.goto(
        `/iframe.html?id=feedback-morph--${story}&viewMode=story&globals=theme:${referenceTheme}`,
      );
      await stall.scrollIntoViewIfNeeded();
      await expect(morphBox(page, `${name}-30`)).toHaveAttribute("data-morph-near", "");
    });
    await test.step("open Stall 30", async () => {
      await stall.click();
      await expect(page.getByRole("heading", { name: "Stall 30", exact: true })).toBeVisible();
      expect(await captured(page)).toContain(`hc-morph-${name}-30`);
    });
    await test.step("go back", async () => {
      await page.getByRole("button", { name: "Back" }).click();
      await expect(stall).toBeInViewport();
    });
    await test.step("the card is captured under its name", async () => {
      // The card mounted far down and was scrolled on screen after its own layout effect, yet the
      // browser captured it under its name, so the detail shrinks into it.
      expect(await captured(page)).toContain(`hc-morph-${name}-30`);
    });
  });
}
