import { join } from "node:path";
import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { indexEntries, isRecord, ONCE_TAG } from "../scripts/visual-index.js";
import { visualSkipped } from "../scripts/visual-shots.js";
import { axeSkips } from "./axe-skips.js";
import { referenceTheme } from "./reference-theme.js";

/**
 * Axe on every story, once, in the reference theme. The rule set is WCAG 2.0, 2.1 and 2.2 A and AA,
 * and nothing else: a story's iframe is a fragment of a page, so the best-practice rules about a
 * whole page (`region`, `landmark-one-main`, `page-has-heading-one`) do not apply to it.
 */
const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

type Story = { id: string; tags: string[] };

/** Every story in the built Storybook, read when the file loads, since tests cannot be declared later. */
function stories(): Story[] {
  return indexEntries(join(import.meta.dirname, "..", "storybook-static")).flatMap((entry) =>
    isRecord(entry) && entry["type"] === "story" && typeof entry["id"] === "string"
      ? [{ id: entry["id"], tags: Array.isArray(entry["tags"]) ? entry["tags"].map(String) : [] }]
      : [],
  );
}

const all = stories();
const excluded = all
  .filter((story) => visualSkipped.includes(story.id) || story.tags.includes(ONCE_TAG))
  .map((story) => story.id);
const checked = all.filter((story) => !excluded.includes(story.id));

test("axe leaves out only the one-page Overviews and the All themes stories", () => {
  expect(excluded.toSorted()).toEqual(
    [
      ...visualSkipped,
      ...all
        .filter((story) => story.id.startsWith("overview-all-themes-sections--"))
        .map((s) => s.id),
    ].toSorted(),
  );
});

test("every axe skip names a story in the index and a ticket", () => {
  // Against the checked stories: a skip on a left-out story would never run its stale check.
  const ids = new Set(checked.map((story) => story.id));
  for (const skip of axeSkips) {
    expect(skip.story === "*" || ids.has(skip.story), `${skip.story} is not a story`).toBe(true);
    expect(skip.reason, `${skip.story} ${skip.rule}`).toMatch(/[A-Z]+-\d+/);
  }
});

/**
 * Runs in the page before Storybook loads: records each error event the preview sends on its channel
 * (a play function that threw, a story that threw, unhandled errors while playing) on
 * `globalThis.axeStoryErrors`. A play function's throw is not drawn as Storybook's error screen, so
 * the channel is the one place it shows.
 */
function recordStoryErrors(): void {
  const errors: string[] = [];
  Reflect.set(globalThis, "axeStoryErrors", errors);
  const events = [
    "playFunctionThrewException",
    "storyThrewException",
    "storyErrored",
    "unhandledErrorsWhilePlaying",
  ];
  let channel: unknown;
  Reflect.defineProperty(globalThis, "__STORYBOOK_ADDONS_CHANNEL__", {
    configurable: true,
    get: () => channel,
    set: (next: unknown) => {
      channel = next;
      const on: unknown =
        typeof next === "object" && next !== null ? Reflect.get(next, "on") : undefined;
      for (const event of events)
        if (typeof on === "function") Reflect.apply(on, next, [event, () => errors.push(event)]);
    },
  });
}

/**
 * Whether the story in the page has finished. Storybook's preview walks its current render through
 * phases (preparing, loading, rendering, playing, played, completing, completed, afterEach) and ends
 * at "finished" once the play function has run, or at "errored" when the story threw. Runs in the page.
 */
function storyFinished(): boolean {
  const preview: unknown = Reflect.get(globalThis, "__STORYBOOK_PREVIEW__");
  const render: unknown =
    typeof preview === "object" && preview !== null
      ? Reflect.get(preview, "currentRender")
      : undefined;
  const phase: unknown =
    typeof render === "object" && render !== null ? Reflect.get(render, "phase") : undefined;
  return phase === "finished" || phase === "errored";
}

for (const { id } of checked) {
  test(`axe: ${id}`, async ({ page }) => {
    await page.addInitScript(recordStoryErrors);
    await page.goto(`/iframe.html?id=${id}&viewMode=story&globals=theme:${referenceTheme}`);
    await page.waitForFunction(storyFinished);
    expect(
      await page.evaluate((): unknown => Reflect.get(globalThis, "axeStoryErrors")),
      "story threw",
    ).toEqual([]);
    const { violations } = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
    const skips = axeSkips.filter((skip) => skip.story === id || skip.story === "*");
    const found = violations.map((violation) => ({
      rule: violation.id,
      targets: violation.nodes.map((node) => node.target.join(" ")),
    }));
    expect(found.filter((v) => !skips.some((skip) => skip.rule === v.rule))).toEqual([]);
    const stale = skips
      .filter((skip) => skip.story === id && skip.fonts !== true)
      .filter((skip) => !found.some((v) => v.rule === skip.rule))
      .map((skip) => skip.rule);
    expect(stale, "skips whose rule no longer fails here").toEqual([]);
  });
}
