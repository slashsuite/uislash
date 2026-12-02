import { expect, test, type Page } from "@playwright/test";
import { referenceTheme } from "./reference-theme.js";

async function radii(page: Page, story: string) {
  await page.goto(`/iframe.html?id=${story}&viewMode=story&globals=theme:${referenceTheme}`);
  const options = page.getByRole("radio");
  await options.first().waitFor();
  const first = await options.first().evaluate((el) => getComputedStyle(el).borderTopLeftRadius);
  const last = await options.last().evaluate((el) => getComputedStyle(el).borderTopRightRadius);
  return { first, last };
}

for (const width of [1280, 390]) {
  for (const story of [
    "forms-segmentedcontrol--with-titles",
    "forms-segmentedcontrol--with-disabled-reason",
  ]) {
    test(`SegmentedControl: ${story} keeps both rounded ends at ${width} wide`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 800 });
      const { first, last } = await radii(page, story);
      expect(first).not.toBe("0px");
      expect(last).not.toBe("0px");
    });
  }
}
