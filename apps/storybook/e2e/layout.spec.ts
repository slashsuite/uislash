import { expect, test, type Page } from "@playwright/test";

/**
 * How the page layouts look (the title x, the form column, the rail, the canvas, the centred card)
 * is the PixelSlash shot's job. What stays here is the rail's fold from md; the phone's half is
 * layout.phone.spec.ts.
 */
const storyUrl = (id: string) => `/iframe.html?id=${id}&viewMode=story&globals=theme:default`;

const open = async (page: Page, width: number) => {
  await page.setViewportSize({ width, height: 800 });
  await page.goto(storyUrl("page-layouts-sidebarlayout--long-rail"));
  await page.getByRole("heading", { level: 1 }).waitFor();
  return {
    nav: page.getByRole("navigation", { name: "Sections" }),
    summary: page.getByText("All sections"),
  };
};

for (const width of [768, 1280]) {
  test(`at ${width}px a SidebarLayout with railLabel shows the rail and no summary`, async ({
    page,
  }) => {
    const { nav, summary } = await test.step("open the story", () => open(page, width));
    await test.step("the rail shows and the summary does not", async () => {
      await expect(summary).toBeHidden();
      await expect(nav).toBeVisible();
    });
  });
}
