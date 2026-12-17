import { inOrder } from "../scripts/inOrder.js";
import { expect, test, type Page } from "@playwright/test";
import { suiteGroups } from "../src/layout/suite.js";
import {
  box,
  drawnMode,
  fits,
  links,
  mode,
  readable,
  remember,
  shell,
  step,
  stories,
  viewport,
  visit,
  widths,
} from "./adaptive.js";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const dialog = (page: Page) => page.getByRole("dialog", { name: "Site" });
const preference = (page: Page) => page.evaluate(() => localStorage.getItem("suite.sidebar"));
function expected(route: string, width: number, preferred = "expanded") {
  if (route.includes("/")) return "overlay";
  const minimum =
    new Map([
      ["Detail", 984],
      ["Local", 904],
    ]).get(route) ?? 952;
  const row = width - 48;
  if (row < minimum + 104) return "overlay";
  return preferred === "rail" || row < minimum + 264 ? "rail" : "expanded";
}
function routeFor(story: string) {
  if (story === "adaptive-detail") return "Detail";
  if (story === "adaptive-local") return "Local";
  return story.includes("-xs") || story.includes("-sm") ? "three/columns" : "List";
}
async function navigation(page: Page, current: string) {
  const preserved = await remember(page);
  await links(page, current === "expanded");
  if (current === "expanded") return;
  await button(page, current === "rail" ? "PixelSlash" : "Expand navigation").click();
  await expect(dialog(page)).toBeVisible();
  await links(page, true);
  await preserved();
  await page.keyboard.press("Escape");
  await expect(dialog(page)).toBeHidden();
  await links(page, false);
  await preserved();
}

for (const story of stories) {
  for (const width of widths) {
    test(`${story} at ${width} keeps room for content and a single navigation`, async ({
      page,
    }) => {
      await viewport(page, width);
      await visit(page, story);
      const current = expected(routeFor(story), width);
      await expect(shell(page)).toHaveAttribute("data-sidebar-mode", current);
      await fits(page);
      await readable(page);
      expect(await drawnMode(page)).toBe(current);
      await navigation(page, current);
    });
  }
  test(`${story} stays stable through a round trip`, async ({ page }) => {
    await viewport(page, 1920);
    await visit(page, story);
    const initial = await mode(page);
    const preserved = await remember(page);
    await inOrder(
      Array.from({ length: 112 }, (_, i) => i + 1),
      async (i) => {
        await step(page, 1024 + Math.abs(56 - i) * 16);
        await preserved();
      },
    );
    expect(await mode(page)).toBe(initial);
  });
}

for (const width of widths) {
  test(`route constraints at ${width} preserve navigation preference and focus`, async ({
    page,
  }) => {
    await viewport(page, 1440);
    await visit(page, "routes");
    await button(page, "Collapse navigation").click();
    await step(page, width);
    await inOrder(
      ["Detail", "xs/xs", "Local", "sm/xs", "List", "xs/sm", "sm/sm", "Detail", "List"],
      async (name) => {
        const link = page
          .getByRole("navigation", { name: "Pages" })
          .getByRole("link", { name, exact: true });
        await link.click();
        await expect(link).toHaveAttribute("aria-current", "page");
        await expect(link).toBeFocused();
        await expect(shell(page)).toHaveAttribute(
          "data-sidebar-mode",
          expected(name, width, "rail"),
        );
        expect(await preference(page)).toBe("rail");
        await fits(page);
      },
    );
  });
}
test("Tab visits each rail tool and Escape restores its opener without moving main", async ({
  page,
}) => {
  await viewport(page, 1180);
  await visit(page, "adaptive-list");
  await page.getByRole("link", { name: "Slash Suite" }).focus();
  await page.keyboard.press("Tab");
  await expect(button(page, "Expand navigation")).toBeFocused();
  const main = page.getByRole("main");
  await inOrder(suiteGroups, async ({ label }) => {
    await page.keyboard.press("Tab");
    const opener = button(page, label);
    await expect(opener).toBeFocused();
    await expect(
      page.getByRole("tooltip", { includeHidden: true }).filter({ hasText: label }),
    ).toBeVisible();
    const before = await main.evaluate(box);
    await page.keyboard.press("Enter");
    await expect(dialog(page).getByRole("link").first()).toBeFocused();
    expect(await main.evaluate(box)).toEqual(before);
    await page.keyboard.press("Escape");
    await expect(opener).toBeFocused();
  });
});
test("reload and temporary overlay restore both choices", async ({ page }) => {
  await viewport(page, 1440);
  await visit(page, "adaptive-list");
  await inOrder(
    [
      ["Collapse", "rail"],
      ["Expand", "expanded"],
    ] as const,
    async ([action, choice]) => {
      await button(page, action + " navigation").click();
      expect(await preference(page)).toBe(choice);
      await page.reload();
      await expect(shell(page)).toHaveAttribute("data-sidebar-mode", choice);
      await step(page, 1024);
      expect(await drawnMode(page)).toBe("overlay");
      await step(page, 1440);
      expect(await drawnMode(page)).toBe(choice);
    },
  );
});
