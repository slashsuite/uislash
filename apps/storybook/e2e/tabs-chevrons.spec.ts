import { expect, test } from "@playwright/test";
import { referenceTheme } from "./reference-theme.js";

const storyUrl = (id: string) =>
  `/iframe.html?id=${id}&viewMode=story&globals=theme:${referenceTheme}`;

// The chevrons are hidden from assistive tech, so a press scrolls the row and never leaves the
// focus on one; the phone spec checks the same for a tap.
test("a click on a Tabs row's end chevron scrolls it and leaves the focus off the chevron", async ({
  page,
}) => {
  // The chevrons are aria-hidden (the arrow keys already reach every tab), so they have no role to find.
  const end = page.getByTestId("tabs-more-end");
  const start = page.getByTestId("tabs-more-start");
  await test.step("open the story", async () => {
    await page.goto(storyUrl("navigation-tabs--too-wide"));
    await expect(end).toBeVisible();
  });
  await test.step("click the end chevron: the row scrolls and the focus is not on it", async () => {
    await end.click();
    await expect(start).toBeVisible();
    await expect(end).not.toBeFocused();
  });
});
