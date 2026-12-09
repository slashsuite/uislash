import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { isRecord } from "../scripts/visual-index.js";
import { visualSkipped } from "../scripts/visual-shots.js";
import { axeSkips } from "./axe-skips.js";
import { referenceTheme } from "./reference-theme.js";

/**
 * Axe on every story, once, in the reference theme. The rule set is WCAG 2.0, 2.1 and 2.2 A and AA,
 * and nothing else: a story's iframe is a fragment of a page, so the best-practice rules about a
 * whole page (`region`, `landmark-one-main`, `page-has-heading-one`) do not apply to it.
 */
const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

/** The stories PixelSlash shoots once (the All themes pages), which draw every theme on one page. */
const ALL_THEMES_TAG = "pixelslash-once";

type Story = { id: string; tags: string[] };

/** Every story in the built Storybook, read when the file loads, since tests cannot be declared later. */
function stories(): Story[] {
  const path = join(import.meta.dirname, "..", "storybook-static", "index.json");
  if (!existsSync(path)) throw new Error(`${path} is missing: build Storybook first`);
  const index: unknown = JSON.parse(readFileSync(path, "utf8"));
  const entries = isRecord(index) && isRecord(index["entries"]) ? index["entries"] : {};
  return Object.values(entries).flatMap((entry) =>
    isRecord(entry) && entry["type"] === "story" && typeof entry["id"] === "string"
      ? [{ id: entry["id"], tags: Array.isArray(entry["tags"]) ? entry["tags"].map(String) : [] }]
      : [],
  );
}

const all = stories();
const excluded = all
  .filter((story) => visualSkipped.includes(story.id) || story.tags.includes(ALL_THEMES_TAG))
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
  expect(excluded).toHaveLength(20);
});

test("every axe skip names a story in the index and a ticket", () => {
  const ids = new Set(all.map((story) => story.id));
  for (const skip of axeSkips) {
    expect(skip.story === "*" || ids.has(skip.story), `${skip.story} is not a story`).toBe(true);
    expect(skip.reason, `${skip.story} ${skip.rule}`).toMatch(/[A-Z]+-\d+/);
  }
});

/**
 * Whether the story in the page has finished. Storybook's preview walks its current render through
 * phases (preparing, loading, rendering, playing, played, completing, completed, afterEach) and ends
 * at "finished" once the play function has run; "errored" is a story that threw. Runs in the page.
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
    await page.goto(`/iframe.html?id=${id}&viewMode=story&globals=theme:${referenceTheme}`);
    await page.waitForFunction(storyFinished);
    const { violations } = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
    const skips = axeSkips.filter((skip) => skip.story === id || skip.story === "*");
    const found = violations.map((violation) => ({
      rule: violation.id,
      targets: violation.nodes.map((node) => node.target.join(" ")),
    }));
    expect(found.filter((v) => !skips.some((skip) => skip.rule === v.rule))).toEqual([]);
    const stale = skips
      .filter((skip) => skip.story === id && !found.some((v) => v.rule === skip.rule))
      .map((skip) => skip.rule);
    expect(stale, "skips whose rule no longer fails here").toEqual([]);
  });
}
