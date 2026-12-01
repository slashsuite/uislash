import { expect, test, type Page } from "@playwright/test";

// The Hero's glow drifts only under `prefers-reduced-motion: no-preference`: a media query, which
// jsdom does not evaluate. Read from what the page runs: the CSS animations named HERO_DRIFT.

const story = "/iframe.html?id=layout-hero--landing&viewMode=story";

/**
 * The drift's keyframes name, `HERO_DRIFT` in Hero.tsx. It is not in the package index, and the spec
 * cannot import Hero.tsx (the tsconfig maps react to its types, which Playwright then loads).
 */
const HERO_DRIFT = "hc-hero-tide";

/** How many of the page's running animations are the Hero's drift. */
const drifts = (page: Page) =>
  page.evaluate(
    (name) =>
      document
        .getAnimations()
        .filter((run) => run instanceof CSSAnimation && run.animationName === name).length,
    HERO_DRIFT,
  );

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
