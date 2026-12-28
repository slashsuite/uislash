import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { toHex } from "@slashsuite/themes-shared/colour";
import { colourOf, highContrastCss } from "@slashsuite/themes-shared/contrast";
import { utilitiesOf } from "@slashsuite/themes-shared/utilities";
import { themeScope } from "@slashsuite/themes-shared/scope";
import { themes } from "./reference-theme.js";

// Check the actual colours axe measured. Browser defaults can pass contrast without a stylesheet.
function expectThemeColours(
  result: Awaited<ReturnType<AxeBuilder["analyze"]>>,
  rule: string,
  css: string,
) {
  const utilities = utilitiesOf(css);
  const nodes = result.passes.find((pass) => pass.id === rule)?.nodes;
  const button = nodes?.find((node) => node.target[0] === "button");
  expect(button?.any[0]?.data).toMatchObject({
    fgColor: toHex(colourOf(utilities, "text-violet-50").rgb),
    bgColor: toHex(colourOf(utilities, "bg-violet-600").rgb),
  });
}

// Isolate one stylesheet so neither Tailwind defaults nor another theme can supply the colours.
for (const { id, css } of themes) {
  const scope = themeScope(css);
  if (!scope) throw new Error(`${id}.css has no scope`);
  const more = highContrastCss(css);
  if (!more) throw new Error(`${id}.css has no high contrast block`);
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
    await expect(page.getByRole("button", { name: "Save" })).toBeVisible();

    const standard = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(standard.violations).toEqual([]);
    expect(standard.incomplete.filter((rule) => rule.id === "color-contrast")).toEqual([]);
    expectThemeColours(standard, "color-contrast", css);

    await page.emulateMedia({ contrast: "more" });
    expect(await page.evaluate(() => matchMedia("(prefers-contrast: more)").matches)).toBe(true);
    const enhanced = await new AxeBuilder({ page })
      .withRules(["color-contrast-enhanced"])
      .analyze();
    expect(enhanced.violations).toEqual([]);
    expect(enhanced.incomplete).toEqual([]);
    expectThemeColours(enhanced, "color-contrast-enhanced", more);
  });
}
