import { expect, test, type Locator, type Page } from "@playwright/test";

const story = (id: string) => `/iframe.html?id=${id}&viewMode=story`;

/** Escape, or a press of the named button inside the modal. */
const escape = (page: Page) => page.keyboard.press("Escape");
const press = (name: string) => (_page: Page, modal: Locator) =>
  modal.getByRole("button", { name }).click();

// A <dialog> animates out only while it is still in the DOM, so the library calls `onClose` (where
// the parent unmounts it) after the exit transition has ended. Esc, the footer button and the close
// button all go through the <dialog>'s own close.
for (const [id, name, closer, close] of [
  ["feedback-dialog--default", "Delete build", "Esc", escape],
  ["feedback-dialog--default", "Delete build", "Cancel", press("Cancel")],
  ["feedback-drawer--default", "HC-65 · Tabs", "Esc", escape],
  ["feedback-drawer--default", "HC-65 · Tabs", "Close", press("Close")],
] as const) {
  test(`${id} stays on screen while it animates out, then unmounts (${closer})`, async ({
    page,
  }) => {
    const modal = page.getByRole("dialog");
    // Once closed the dialog leaves the accessibility tree while it animates out; this still finds it.
    const dialog = page.getByRole("dialog", { includeHidden: true });
    await test.step("open the story and let the dialog finish coming in", async () => {
      await page.goto(story(id));
      await expect(modal).toBeVisible();
      // The enter transition has finished: every animation on the dialog has settled.
      await modal.evaluate((el) =>
        Promise.all(el.getAnimations({ subtree: true }).map((animation) => animation.finished)),
      );
      await expect(modal).toHaveAccessibleName(name);
    });

    await test.step(`close it (${closer}) and catch it halfway out`, async () => {
      // No clock: each exit transition is paused halfway as it starts, read there, then finished.
      await modal.evaluate((el) =>
        el.addEventListener("transitionrun", (event) => {
          if (event.target !== el) return;
          for (const animation of el.getAnimations({ subtree: true })) {
            if (animation.playState !== "running") continue;
            animation.pause();
            const { delay = 0, duration } = animation.effect?.getComputedTiming() ?? {};
            animation.currentTime = delay + (typeof duration === "number" ? duration : 0) / 2;
          }
        }),
      );
      await close(page, modal);
    });

    await test.step("closed, it is still on the page, partway through its exit", async () => {
      // Closed, so the page is no longer inert, but the element is still there, partway through its exit.
      await expect
        .poll(() =>
          dialog.evaluate(
            (el) =>
              el.getAnimations({ subtree: true }).filter((a) => a.playState === "paused").length,
          ),
        )
        .toBeGreaterThan(0);
      await expect(dialog).toHaveCount(1);
      expect(await dialog.evaluate((el) => el instanceof HTMLDialogElement && el.open)).toBe(false);
    });

    await test.step("once the exit ends, it unmounts", async () => {
      // Let the exit end, so `exitTransitions` resolves and `onClose` runs.
      await dialog.evaluate((el) => {
        for (const a of el.getAnimations({ subtree: true })) a.finish();
      });
      // Then onClose ran and the story unmounted it.
      await expect(dialog).toHaveCount(0);
    });
  });
}

test("Dialog: with reduced motion, Esc closes it and nothing on it transitions", async ({
  page,
}) => {
  await test.step("open the dialog with reduced motion, noting each transition it starts", async () => {
    // A transition that starts on the dialog or its backdrop, coming in or going out, is noted
    // as it starts; under reduced motion there must be none.
    await page.addInitScript(() => {
      const started: string[] = [];
      Reflect.set(window, "dialogTransitions", started);
      document.addEventListener(
        "transitionrun",
        (event) => {
          if (event.target instanceof HTMLDialogElement)
            started.push(`${event.pseudoElement || "dialog"} ${event.propertyName}`);
        },
        true,
      );
    });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(story("feedback-dialog--default"));
    await expect(page.getByRole("dialog")).toBeVisible();
  });
  await test.step("press Esc: the dialog is gone and the focus is back on its button", async () => {
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog", { includeHidden: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Open" })).toBeFocused();
  });
  await test.step("no transition started on the dialog or its backdrop", async () => {
    expect(await page.evaluate((): unknown => Reflect.get(window, "dialogTransitions"))).toEqual(
      [],
    );
  });
});

test("Dialog: opened by its button, Esc gives the focus back to the button", async ({ page }) => {
  await test.step("open the dialog", async () => {
    await page.goto(story("feedback-dialog--default"));
    await expect(page.getByRole("dialog")).toBeVisible();
  });
  await test.step("press Esc: the focus is back on the button", async () => {
    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: "Open" })).toBeFocused();
  });
});
