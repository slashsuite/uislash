import { expect, test, type Page } from "@playwright/test";

const story = (id: string) => `/iframe.html?id=${id}&viewMode=story`;

test("Switch: Space and Enter toggle it, and getByRole finds it by name", async ({ page }) => {
  const flag = page.getByRole("switch", { name: "Live in staging" });
  await test.step("open the story", async () => {
    await page.goto(story("forms-switch--off"));
    await expect(flag).toHaveAttribute("aria-checked", "false");
  });
  await test.step("Space turns it on", async () => {
    await flag.focus();
    await page.keyboard.press("Space");
    await expect(flag).toHaveAttribute("aria-checked", "true");
  });
  await test.step("Enter turns it off and it keeps focus", async () => {
    await page.keyboard.press("Enter");
    await expect(flag).toHaveAttribute("aria-checked", "false");
    await expect(flag).toBeFocused();
  });
});

test("Switch: clicking the visible label toggles it once", async ({ page }) => {
  const flag = await test.step("open the story", async () => {
    await page.goto(story("forms-switch--off"));
    return page.getByRole("switch", { name: "Live in staging" });
  });
  await test.step("click the label: it turns on", async () => {
    await page.getByText("Live in staging", { exact: true }).click();
    await expect(flag).toHaveAttribute("aria-checked", "true");
  });
  await test.step("click the label again: it turns off", async () => {
    await page.getByText("Live in staging", { exact: true }).click();
    await expect(flag).toHaveAttribute("aria-checked", "false");
  });
});

/** The Saving story, its switch focused and a save started with Space. */
const startSave = async (page: Page) => {
  await page.goto(story("forms-switch--saving"));
  const flag = page.getByRole("switch", { name: "Live in staging" });
  await flag.focus();
  await page.keyboard.press("Space");
  await expect(flag).toHaveAttribute("aria-busy", "true");
  return flag;
};

test("Switch: focus stays on it through a busy cycle", async ({ page }) => {
  const flag = await test.step("open the story and press Space", async () => startSave(page));
  await test.step("it keeps focus while busy", async () => {
    await expect(flag).toBeFocused();
  });
  // The save lands only when the caller says so: no clock. A dispatched click leaves focus where it is.
  const land = page.getByRole("button", { name: "Save lands" });
  await test.step("the save lands", async () => {
    await land.dispatchEvent("click");
    await expect(flag).not.toHaveAttribute("aria-busy", "true");
    await expect(flag).toHaveAttribute("aria-checked", "true");
    await expect(flag).toBeFocused();
  });
  await test.step("idle again, the next flip goes through", async () => {
    await page.keyboard.press("Space");
    await expect(flag).toHaveAttribute("aria-busy", "true");
    await land.dispatchEvent("click");
    await expect(flag).not.toHaveAttribute("aria-busy", "true");
    await expect(flag).toHaveAttribute("aria-checked", "false");
    await expect(flag).toBeFocused();
  });
});

test("Switch: a busy click does nothing", async ({ page }) => {
  const flag = await test.step("open the story and press Space", async () => startSave(page));
  await test.step("it holds the old value while the save is in flight", async () => {
    // Still the old value while the save is in flight, and keys and clicks are ignored.
    await expect(flag).toHaveAttribute("aria-checked", "false");
  });
  await test.step("press Enter and click it", async () => {
    await page.keyboard.press("Enter");
    await flag.click({ force: true });
  });
  await test.step("it is still busy with the old value", async () => {
    await expect(flag).toHaveAttribute("aria-busy", "true");
    await expect(flag).toHaveAttribute("aria-checked", "false");
  });
});

test("Switch: a disabled switch is native-disabled and ignores a click on its label", async ({
  page,
}) => {
  const flag = page.getByRole("switch", { name: "Live in staging" });
  await test.step("open the story", async () => {
    await page.goto(story("forms-switch--disabled"));
    await expect(flag).toBeDisabled();
  });
  await test.step("click its label", async () => {
    await page.getByText("Live in staging", { exact: true }).click({ force: true });
  });
  await test.step("it stays off", async () => {
    await expect(flag).toHaveAttribute("aria-checked", "false");
  });
});
