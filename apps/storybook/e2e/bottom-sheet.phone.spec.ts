import { expect, test, type Locator, type Page } from "@playwright/test";
import { referenceTheme } from "./reference-theme.js";
import { inOrder } from "../scripts/inOrder.js";

/**
 * BottomSheet over a dummy full-screen view, on a phone: the handle steps the snaps from the keyboard, the view
 * behind stays usable, a drag of the handle lands on a snap, and a scroll in the body never scrolls
 * the page. The story prints `Snap n of 3` from `onSnapChange`; every assertion reads that line or a
 * role, never a class or a pixel. Reduced motion switches the settle off, so a box read after a snap
 * change is the resting one (no wait on a transition).
 */
const story = (id: string) =>
  `/iframe.html?id=feedback-bottomsheet--${id}&viewMode=story&globals=theme:${referenceTheme}`;

async function open(page: Page, id: string) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(story(id));
  const sheet = page.getByRole("region", { name: "Shops" });
  await sheet.waitFor();
  const handle = sheet.getByRole("button", { name: "Shops", exact: true });
  return { sheet, handle };
}

const snapLine = (page: Page, n: number) => page.getByText(`Snap ${n} of 3`);

/** The centre of `target` on screen, read only to aim a real pointer or touch at it. */
const centre = (target: Locator) =>
  target.evaluate((el) => {
    const { left, top, width, height } = el.getBoundingClientRect(); // look-ok: aims a real pointer or touch at the handle
    return { x: left + width / 2, y: top + height / 2 };
  });

/** Drag the handle's centre to `y` with the mouse (real pointer events in every engine). */
async function dragTo(page: Page, handle: Locator, y: number) {
  const { x, y: from } = await centre(handle);
  await page.mouse.move(x, from);
  await page.mouse.down();
  await page.mouse.move(x, y, { steps: 12 });
  await page.mouse.up();
}

test.describe("keyboard", () => {
  test("Tab reaches the handle", async ({ page }) => {
    const { handle } = await test.step("open the story", async () => open(page, "default"));
    await test.step("Tab from the view's last pin reaches the handle", async () => {
      // The view's last pin comes before the sheet: one Tab from it reaches the handle.
      await page.getByRole("button", { name: "Pin C" }).focus();
      await page.keyboard.press("Tab");
      await expect(handle).toBeFocused();
    });
  });

  test("Enter and Space step the sheet up", async ({ page }) => {
    const { handle } = await test.step("open the story", async () => open(page, "default"));
    await test.step("focus the handle at the first snap", async () => {
      await expect(snapLine(page, 1)).toBeVisible();
      await handle.focus();
    });
    await test.step("Enter steps it to the second snap", async () => {
      await page.keyboard.press("Enter");
      await expect(handle).toHaveAttribute("aria-expanded", "true");
      await expect(snapLine(page, 2)).toBeVisible();
    });
    await test.step("Space steps it to the third", async () => {
      await page.keyboard.press("Space");
      await expect(snapLine(page, 3)).toBeVisible();
    });
  });

  test("Escape returns the sheet to the first snap", async ({ page }) => {
    const { handle } = await test.step("open the story", async () => open(page, "default"));
    await test.step("step the sheet up twice from the handle", async () => {
      await handle.focus();
      await page.keyboard.press("Enter");
      await expect(snapLine(page, 2)).toBeVisible();
      await page.keyboard.press("Space");
      await expect(snapLine(page, 3)).toBeVisible();
    });
    await test.step("Escape returns it to the first, the focus still on the handle", async () => {
      await page.keyboard.press("Escape");
      await expect(snapLine(page, 1)).toBeVisible();
      await expect(handle).toHaveAttribute("aria-expanded", "false");
      await expect(handle).toBeFocused();
    });
  });
});

test("is not modal: a pin behind the open sheet can be focused and pressed", async ({ page }) => {
  const { handle } = await test.step("open the sheet", async () => open(page, "default"));
  await test.step("step the sheet up", async () => {
    await handle.click();
    await expect(snapLine(page, 2)).toBeVisible();
  });
  await test.step("a pin behind it takes the focus and the press", async () => {
    const pin = page.getByRole("button", { name: "Pin A" });
    await pin.focus();
    await expect(pin).toBeFocused();
    await pin.click();
    await expect(page.getByText("Pins pressed: 1")).toBeVisible();
  });
});

test.describe("drag", () => {
  test("a drag of the handle lands on the snap it is released nearest", async ({ page }) => {
    const { handle } = await test.step("open the sheet", async () => open(page, "default"));
    const bottom = page.viewportSize()?.height ?? 0;
    await test.step("drag it to the top: the last snap", async () => {
      await dragTo(page, handle, 1);
      await expect(snapLine(page, 3)).toBeVisible();
    });
    await test.step("drag it to the bottom: the first snap", async () => {
      await dragTo(page, handle, bottom - 1);
      await expect(snapLine(page, 1)).toBeVisible();
    });
    await test.step("drag it to the middle: the second snap", async () => {
      await dragTo(page, handle, bottom / 2);
      await expect(snapLine(page, 2)).toBeVisible();
    });
  });

  test("a touch drag of the handle to the top lands on the last snap", async ({ page }) => {
    const { handle } = await test.step("open the sheet", async () => open(page, "default"));
    await test.step("drag the handle to the top with a finger", async () => {
      const { x, y: from } = await centre(handle);
      const cdp = await page.context().newCDPSession(page);
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x, y: from }],
      });
      // Order matters: the finger moves one step at a time.
      await inOrder(
        Array.from({ length: 12 }, (_, n) => n + 1),
        async (i) =>
          cdp.send("Input.dispatchTouchEvent", {
            type: "touchMove",
            touchPoints: [{ x, y: from - ((from - 1) * i) / 12 }],
          }),
      );
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    });
    await test.step("it lands on the last snap", async () => {
      await expect(snapLine(page, 3)).toBeVisible();
    });
  });
});

/**
 * Open ScrollingPage with the sheet at its second snap. Returns the body's last shop (on screen
 * only once the body has scrolled to its end) and the centre of a shop near the body's middle,
 * where the pointer or finger goes.
 */
async function bodyAtSnap2(page: Page) {
  const { sheet, handle } = await open(page, "scrolling-page");
  await handle.click();
  await expect(snapLine(page, 2)).toBeVisible();
  const last = sheet.getByText("31 Long Street", { exact: true });
  await expect(last).not.toBeInViewport();
  return { last, ...(await centre(sheet.getByText("12 Long Street", { exact: true }))) };
}

const pageScroll = (page: Page) => page.evaluate(() => window.scrollY);

test.describe("scroll containment", () => {
  test("wheeling far past the body's end scrolls the body, never the page", async ({ page }) => {
    const { last, x, y } = await test.step("open a long page with the sheet up", async () =>
      bodyAtSnap2(page));
    await test.step("the page itself can scroll", async () => {
      expect(await page.evaluate(() => document.documentElement.scrollHeight > innerHeight)).toBe(
        true,
      );
    });
    await test.step("wheel down over the body to its end", async () => {
      await page.mouse.move(x, y);
      // Order matters: each wheel turn lands before the next.
      await inOrder(
        Array.from({ length: 6 }, () => 1500),
        async (delta) => page.mouse.wheel(0, delta),
      );
      await expect(last).toBeInViewport({ ratio: 1 });
    });
    await test.step("wheel on past its end: the body holds and the page never scrolls", async () => {
      // Order matters: each wheel turn lands before the next.
      await inOrder(
        Array.from({ length: 4 }, () => 1500),
        async (delta) => page.mouse.wheel(0, delta),
      );
      await expect(last).toBeInViewport({ ratio: 1 });
      expect(await pageScroll(page)).toBe(0);
    });
  });

  test("a touch fling over the body never scrolls the page", async ({ page }) => {
    const { last, x, y } = await test.step("open a long page with the sheet up", async () =>
      bodyAtSnap2(page));
    await test.step("swipe up over the body ten times", async () => {
      const cdp = await page.context().newCDPSession(page);
      // Ten swipes up (1500px, past the body's end), each a finger dragged 150px over the body in 10 moves, then lifted.
      // Order matters: each swipe, and each move in it, lands before the next.
      await inOrder(
        Array.from({ length: 10 }, (_, swipe) => swipe),
        async () => {
          await cdp.send("Input.dispatchTouchEvent", {
            type: "touchStart",
            touchPoints: [{ x, y: y + 75 }],
          });
          await inOrder(
            Array.from({ length: 10 }, (_, n) => n + 1),
            async (i) =>
              cdp.send("Input.dispatchTouchEvent", {
                type: "touchMove",
                touchPoints: [{ x, y: y + 75 - 15 * i }],
              }),
          );
          await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
        },
      );
    });
    await test.step("the body reached its end and the page never scrolled", async () => {
      await expect(last).toBeInViewport({ ratio: 1 });
      expect(await pageScroll(page)).toBe(0);
    });
  });
});

test("inlineFrom: below md it is a sheet with a handle", async ({ page }) => {
  const { handle } = await test.step("open the inline story on a phone", async () =>
    open(page, "inline"));
  await test.step("the handle shows", async () => {
    await expect(handle).toBeVisible();
  });
});
