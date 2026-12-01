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

test("the builds show as rows", async ({ page }) => {
  await test.step("open the story", async () => {
    await page.goto(storyUrl("layout-show--default"));
  });
  await test.step("the builds list shows", async () => {
    await expect(page.getByRole("list", { name: "Builds" })).toBeVisible();
  });
});

test("no table is rendered", async ({ page }) => {
  await test.step("open the story", async () => {
    await page.goto(storyUrl("layout-show--default"));
    await page.getByRole("list", { name: "Builds" }).waitFor();
  });
  await test.step("no table is there", async () => {
    await expect(page.getByRole("table", { name: "Builds" })).toBeHidden();
    await expect(page.getByRole("table")).toHaveCount(0);
  });
});

test("a field inside a Show keeps its value when the width hides it and shows it again", async ({
  page,
}) => {
  const phone = phoneSize(page);
  const note = page.getByRole("textbox", { name: "Note for a narrow screen" });
  await test.step("open the story and fill the note", async () => {
    await page.goto(storyUrl("layout-show--default"));
    await note.fill("Ship it on Friday");
  });
  await test.step("widen the page past the Show", async () => {
    await page.setViewportSize({ width: 1280, height: phone.height });
    await expect(note).toBeHidden();
  });
  await test.step("narrow it back and the note keeps its value", async () => {
    await page.setViewportSize(phone);
    await expect(note).toHaveValue("Ship it on Friday");
  });
});
