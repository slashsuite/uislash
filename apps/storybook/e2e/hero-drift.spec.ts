import { expect, test, type Page } from "@playwright/test";

// The Hero's glow drifts only under `prefers-reduced-motion: no-preference`: a media query, which
// jsdom does not evaluate. Read from what the page runs: the CSS animations named HERO_DRIFT.

const story = "/iframe.html?id=layout-hero--landing&viewMode=story";
/** The story with `pause="none"` and a `HeroPause` placed in a slot of its own. */
const placed = "/iframe.html?id=layout-hero--pause-placed&viewMode=story";

/**
 * The drift's keyframes name, `HERO_DRIFT` in Hero.tsx. It is not in the package index, and the spec
 * cannot import Hero.tsx (the tsconfig maps react to its types, which Playwright then loads).
 */
const HERO_DRIFT = "hc-hero-tide";

/** The play state of each of the Hero's drifts. */
const driftStates = (page: Page) =>
  page.evaluate(
    (name) =>
      document
        .getAnimations()
        .filter((run) => run instanceof CSSAnimation && run.animationName === name)
        .map((run) => run.playState),
    HERO_DRIFT,
  );

/** How many of the page's running animations are the Hero's drift. */
const drifts = async (page: Page) => (await driftStates(page)).length;

test("with no motion preference, each of the glow's three ribbons drifts", async ({ page }) => {
  await test.step("open the story with no motion preference", async () => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto(story);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });
  await test.step("three drifts run", async () => {
    expect(await drifts(page)).toBe(3);
  });
});

test("under reduced motion the glow stands still: no drift runs", async ({ page }) => {
  await test.step("open the story under reduced motion", async () => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(story);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });
  await test.step("no drift runs", async () => {
    expect(await drifts(page)).toBe(0);
  });
});

test("turning reduced motion on stops the drift", async ({ page }) => {
  await test.step("open the story with no motion preference", async () => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto(story);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(await drifts(page)).toBe(3);
  });
  await test.step("turn reduced motion on", async () => {
    await page.emulateMedia({ reducedMotion: "reduce" });
  });
  await test.step("no drift runs", async () => {
    await expect.poll(() => drifts(page)).toBe(0);
  });
});

test("turning reduced motion off starts the drift again", async ({ page }) => {
  await test.step("open the story with no motion preference", async () => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto(story);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });
  await test.step("turn reduced motion on", async () => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect.poll(() => drifts(page)).toBe(0);
  });
  await test.step("turn reduced motion off", async () => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
  });
  await test.step("the three drifts run again", async () => {
    await expect.poll(() => drifts(page)).toBe(3);
  });
});

for (const [where, url] of [
  ["the corner control", story],
  ["a HeroPause placed elsewhere on the page", placed],
] as const) {
  test(`checking ${where} holds the three drifts still`, async ({ page }) => {
    await test.step("open the story with no motion preference", async () => {
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await page.goto(url);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect.poll(() => driftStates(page)).toEqual(["running", "running", "running"]);
    });
    await test.step("check Pause the background motion from the keyboard", async () => {
      // The checkbox is visually hidden under its icon, so it is checked as a keyboard user does.
      const pause = page.getByRole("checkbox", { name: "Pause the background motion" });
      await pause.focus();
      await page.keyboard.press("Space");
      await expect(pause).toBeChecked();
    });
    await test.step("the three drifts are paused", async () => {
      await expect.poll(() => driftStates(page)).toEqual(["paused", "paused", "paused"]);
    });
  });
}
