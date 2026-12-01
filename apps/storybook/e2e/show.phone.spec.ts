import { expect, test, type Page } from "@playwright/test";
import { referenceTheme } from "./reference-theme.js";

const storyUrl = (id: string) =>
  `/iframe.html?id=${id}&viewMode=story&globals=theme:${referenceTheme}`;

/** The phone project's viewport, put back after a test widens the page. */
const phoneSize = (page: Page) => {
  const size = page.viewportSize();
  if (!size) throw new Error("the phone project sets a viewport");
  return size;
};

test("the builds show as rows, and no table is rendered", async ({ page }) => {
  await page.goto(storyUrl("layout-show--default"));
  const rows = page.getByRole("list", { name: "Builds" });
  await expect(rows).toBeVisible();
  await expect(page.getByRole("table", { name: "Builds" })).toBeHidden();
  await expect(page.getByRole("table")).toHaveCount(0);
});

test("a field inside a Show keeps its value when the width hides it and shows it again", async ({
  page,
}) => {
  const phone = phoneSize(page);
  await page.goto(storyUrl("layout-show--default"));
  const note = page.getByRole("textbox", { name: "Note for a narrow screen" });
  await note.fill("Ship it on Friday");
  await page.setViewportSize({ width: 1280, height: phone.height });
  await expect(note).toBeHidden();
  await page.setViewportSize(phone);
  await expect(note).toHaveValue("Ship it on Friday");
});
