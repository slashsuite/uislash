import { expect, type Page } from "@playwright/test";
import { recordStoryErrors, storyFinished, storyErrors } from "./axe-story.js";
import { referenceTheme } from "./reference-theme.js";
import { suiteGroups } from "../src/layout/suite.js";

export const stories = [
  "adaptive-list",
  "adaptive-detail",
  "adaptive-local",
  "adaptive-xs-xs",
  "adaptive-xs-sm",
  "adaptive-sm-xs",
  "adaptive-sm-sm",
  "routes",
];
export const widths = [1024, 1180, 1280, 1440, 1920];
// The shell root carries the policy result and has no landmark of its own.
export const shell = (page: Page) => page.getByTestId("shell");
export const mode = (page: Page) => shell(page).getAttribute("data-sidebar-mode");
export const draft = (page: Page) => page.getByRole("region", { name: "Draft" });
export const viewport = (page: Page, width: number) => page.setViewportSize({ width, height: 800 });
export async function visit(page: Page, story: string, fault?: string) {
  await page.addInitScript(recordStoryErrors);
  const id = fault ? "fixtures-adaptive--broken" : "layout-appshell--" + story;
  await page.goto(
    `/iframe.html?id=${id}&viewMode=story&globals=theme:${referenceTheme}&fault=${fault ?? ""}`,
  );
  await page.waitForFunction(storyFinished);
  expect(await page.evaluate(storyErrors)).toEqual([]);
  await expect(shell(page)).toHaveAttribute("data-sidebar-mode", /expanded|rail|overlay/);
}

export async function fits(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    ),
    "horizontal scroll",
  ).toBeLessThanOrEqual(0);
}
export async function drawnMode(page: Page) {
  const rail = page.getByRole("complementary", { name: "Site" });
  const drawn = await rail.evaluateAll((nodes) => nodes.map((node) => node.clientWidth));
  const current = await mode(page);
  const sizes = new Map([
    ["expanded", [224]],
    ["rail", [64]],
    ["overlay", []],
  ]);
  expect(drawn, "rail disagrees with mode").toEqual(sizes.get(current ?? ""));
  return current;
}
export function box(element: Element) {
  return new Promise<{ left: number; right: number; width: number; top: number; height: number }>(
    (resolve) => {
      const observer = new IntersectionObserver(([entry]) => {
        if (!entry) return;
        observer.disconnect();
        const { left, right, width, top, height } = entry.boundingClientRect;
        resolve({ left, right, width, top, height });
      });
      observer.observe(element);
    },
  );
}
export async function readable(page: Page) {
  const area = await draft(page).evaluate(box);
  const row = await page.getByRole("main").evaluate(box);

  const panels = await Promise.all(
    (await page.getByRole("complementary").all()).map((panel) => panel.evaluate(box)),
  );
  const beside = panels.some((p) => p.right <= area.left || p.left >= area.right);
  if (beside) expect(area.width, "undersized main").toBeGreaterThanOrEqual(640);
  else expect(area.width, "main does not fill row").toBeCloseTo(row.width, 0);
}

// Each action depends on the preceding focus, route or viewport.
export function sequence<T>(items: readonly T[], action: (item: T) => Promise<void>) {
  return items.reduce<Promise<void>>(
    (previous, item) => previous.then(() => action(item)),
    Promise.resolve(),
  );
}
export async function links(page: Page, open: boolean) {
  if (open) {
    await sequence(suiteGroups, async ({ label, current }) => {
      if (!current) await page.getByText(label, { exact: true }).filter({ visible: true }).click();
    });
  }
  const hrefs = await page
    .getByRole("link", { includeHidden: true })
    .evaluateAll((nodes) =>
      nodes
        .filter(
          (n) =>
            n instanceof HTMLElement &&
            n.tabIndex >= 0 &&
            !n.matches(":disabled, [inert] *") &&
            n.checkVisibility({ visibilityProperty: true }),
        )
        .map((n) => n.getAttribute("href")),
    );
  for (const group of suiteGroups)
    for (const { href } of group.items) {
      const count = hrefs.filter((h) => h === href).length;
      expect(count, "duplicate focus " + href).toBeLessThanOrEqual(1);
      if (open) expect(count, href).toBe(1);
    }
}
export async function remember(page: Page) {
  const input = page.getByRole("textbox", { name: "Draft note" });
  await input.fill("Keep this note");
  const original = await input.evaluateHandle((node) => node);
  return async () => {
    expect(await input.evaluate((node, old) => node === old, original), "lost node").toBe(true);
    expect(await input.inputValue(), "lost value").toBe("Keep this note");
  };
}

// Start before changing the viewport, so even changes in the first resize delivery count.
function observe(root: Element) {
  let changes = 0,
    revision = 0;
  const mutation = new MutationObserver((records) => {
    revision++;
    changes += records.filter((r) => r.attributeName === "data-sidebar-mode").length;
  });
  mutation.observe(root, { subtree: true, attributes: true });
  const grids = Array.from(root.querySelectorAll("main *")).filter(
    (el) => el.computedStyleMap().get("display")?.toString() === "grid",
  );
  // The layouts use either explicit tracks or repeat(N, ...) for equal columns.
  const trackList = "grid-template-columns";
  function columns(grid: Element) {
    const template = grid.computedStyleMap().get(trackList)?.toString() ?? "none";
    const repeat = /^repeat\((\d+),/.exec(template);
    if (repeat) return Number(repeat[1]);
    return template.replace(/\([^()]*\)/g, "").split(/\s+/).length;
  }
  const states = grids.map((grid) => ({ grid, count: columns(grid), changes: 0 }));
  function sample() {
    for (const state of states) {
      const next = columns(state.grid);
      if (next !== state.count) {
        state.count = next;
        state.changes++;
        revision++;
      }
    }
  }
  const resize = new ResizeObserver(sample);
  for (const grid of grids) resize.observe(grid);
  return async () => {
    const start = performance.now();
    let quiet = 0;
    function frame(): Promise<void> {
      const before = revision;
      return new Promise(requestAnimationFrame).then(() => {
        sample();
        if (performance.now() - start > 1000) throw Error("layout did not settle");
        quiet = revision === before ? quiet + 1 : 0;
        return quiet < 2 ? frame() : undefined;
      });
    }
    await frame();
    mutation.disconnect();
    resize.disconnect();
    return Math.max(changes, ...states.map((s) => s.changes));
  };
}
export async function step(page: Page, width: number) {
  const finish = await shell(page).evaluateHandle(observe);
  await viewport(page, width);
  const changes = await finish.evaluate((run) => run());
  await finish.dispose();
  expect(changes, "oscillation at " + width).toBeLessThanOrEqual(1);
}
