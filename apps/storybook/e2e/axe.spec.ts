import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { themeScope } from "@slashsuite/themes-shared/scope";
import { themes } from "./reference-theme.js";

// Isolate one stylesheet so neither Tailwind defaults nor another theme can supply the colours.
for (const { id, css } of themes) {
  const scope = themeScope(css);
  if (!scope) throw new Error(`${id}.css has no scope`);
  test(`accessibility of ${id}.css`, async ({ page }) => {
    await page.route("**/specimen", (route) =>
      route.fulfill({
        contentType: "text/html",
        body: `<!doctype html><html lang="en" class="${scope}">
        <title>Profile</title>
        <main class="bg-white text-slate-900">
          <h1>Profile</h1>
          <p class="bg-blue-50 text-blue-800">Your name is public.</p>
          <label>Name <input class="bg-white text-slate-900" value="Alex"></label>
          <button class="bg-violet-600 text-violet-50">Save</button>
        </main></html>`,
      }),
    );
    await page.goto("/specimen");
    await page.addStyleTag({ content: css });
    const main = page.getByRole("main");
    await expect(main).toBeVisible();
    expect(await page.evaluate((name) => document.documentElement.matches(`.${name}`), scope)).toBe(
      true,
    );
    await expect(page.getByRole("button", { name: "Save" })).toBeVisible();

    const standard = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(standard.violations).toEqual([]);
    expect(standard.incomplete.filter((rule) => rule.id === "color-contrast")).toEqual([]);
    expect(standard.passes.map((rule) => rule.id)).toContain("color-contrast");

    await page.emulateMedia({ contrast: "more" });
    expect(await page.evaluate(() => matchMedia("(prefers-contrast: more)").matches)).toBe(true);
    const enhanced = await new AxeBuilder({ page })
      .withRules(["color-contrast-enhanced"])
      .analyze();
    expect(enhanced.violations).toEqual([]);
    expect(enhanced.incomplete).toEqual([]);
    expect(enhanced.passes.map((rule) => rule.id)).toContain("color-contrast-enhanced");
  });
}
