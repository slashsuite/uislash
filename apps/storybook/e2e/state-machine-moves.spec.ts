import { expect, test, type Page } from "@playwright/test";

/**
 * StateMachine's moves, in the Move Along Arrows story: three items change state at once and one
 * item left behind takes a freed slot. The story's own play moves them; each test lands that and
 * moves them back itself, so each move starts after one has landed. Each move is read off its own
 * animation, held or finished by the test, so nothing here waits on a clock. Where a run goes
 * (along the arrow's bends, or straight across) is `runPath`'s unit test; how it looks is the
 * visual check's.
 */
const STORY = "/iframe.html?id=data-statemachine--move-along-arrows&viewMode=story";
const WERE = [
  "Spring launch post, in In review",
  "Pricing page rewrite, in In review",
  "Old changelog, in Draft",
];
const ARRIVED = [
  "Spring launch post, in Published",
  "Pricing page rewrite, in Draft",
  "Old changelog, in Rejected",
];

/**
 * The moves under way, held where they are (with the hiding of each place a dot runs to): each
 * move's kind.
 */
const holdMoves = (page: Page) =>
  page.evaluate(() =>
    document
      .getAnimations()
      .flatMap((a) =>
        a instanceof CSSAnimation && a.animationName.startsWith("hc-sm-") ? [a] : [],
      )
      .map((move) => {
        move.pause();
        return move.animationName;
      })
      .flatMap((name) =>
        name === "hc-sm-arrive" ? [] : [{ kind: name === "hc-sm-travel" ? "run" : "slide" }],
      ),
  );

/** How many runs are drawn, finished or not. */
const countRuns = (page: Page) =>
  page.evaluate(
    () =>
      document
        .getAnimations()
        .filter((a) => a instanceof CSSAnimation && a.animationName === "hc-sm-travel").length,
  );

/** Every move run to its end at once. */
const finishMoves = (page: Page) =>
  page.evaluate(() => {
    for (const move of document.getAnimations()) move.finish();
  });

/** The story with its play's moves landed: the three items in their new boxes. */
const open = async (page: Page) => {
  await page.goto(STORY);
  await expect(page.getByRole("button", { name: "Move them back" })).toBeVisible();
  await finishMoves(page);
  await Promise.all(ARRIVED.map((name) => expect(page.getByRole("img", { name })).toBeVisible()));
};

/** The story landed, then its items sent back, their moves held where they are. */
const startMovingBack = async (page: Page) => {
  await open(page);
  await page.getByRole("button", { name: "Move them back" }).click();
  return holdMoves(page);
};

test("three dots run back to their boxes", async ({ page }) => {
  const moves = await test.step("open the story and move them back", async () =>
    startMovingBack(page));
  await test.step("three dots run", async () => {
    expect(moves.filter((m) => m.kind === "run")).toHaveLength(3);
  });
  await test.step("while a dot runs, its place in the new box waits empty", async () => {
    await Promise.all(WERE.map((name) => expect(page.getByRole("img", { name })).toBeHidden()));
    await expect(page.getByRole("img", { name: "Team interview, in In review" })).toBeVisible();
  });
});

test("one dot slides out of the way", async ({ page }) => {
  const moves = await test.step("open the story and move them back", async () =>
    startMovingBack(page));
  await test.step("one dot slides", async () => {
    expect(moves.filter((m) => m.kind === "slide")).toHaveLength(1);
  });
});

test("each dot lands", async ({ page }) => {
  await test.step("open the story and move them back", async () => {
    await startMovingBack(page);
  });
  await test.step("finish the moves", async () => {
    await finishMoves(page);
  });
  await test.step("each dot is in its box and no run is left on the line", async () => {
    await Promise.all(WERE.map((name) => expect(page.getByRole("img", { name })).toBeVisible()));
    // A run that has landed is gone, so a dot never sits on the line.
    await expect.poll(() => countRuns(page)).toBe(0);
  });
});

test("under reduced motion every dot is in its new place at once, with no run or slide", async ({
  page,
}) => {
  await test.step("open the story under reduced motion", async () => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(STORY);
    await Promise.all(ARRIVED.map((name) => expect(page.getByRole("img", { name })).toBeVisible()));
  });
  await test.step("move them back", async () => {
    await page.getByRole("button", { name: "Move them back" }).click();
  });
  await test.step("every dot is in its old place with no slide", async () => {
    await Promise.all(WERE.map((name) => expect(page.getByRole("img", { name })).toBeVisible()));
    const moves = await holdMoves(page);
    expect(moves.filter((m) => m.kind === "slide")).toHaveLength(0);
  });
});
