import { expect, test, type Page } from "@playwright/test";

const story = (id: string) => `/iframe.html?id=${id}&viewMode=story`;

/** A tooltip that repeats its trigger's name is aria-hidden, so it is found among the hidden ones. */
const hiddenTip = (page: Page, text: string) =>
  page.getByRole("tooltip", { includeHidden: true }).filter({ hasText: text });

/** Opens the blocked Button's story and tabs to it; returns the button. */
const tabToBlockedSave = (page: Page) =>
  test.step("open the story and tab to Save", async () => {
    await page.goto(story("actions-button--do-disabled-reason"));
    const save = page.getByRole("button", { name: "Save" });
    await expect(save).toBeVisible();
    await page.keyboard.press("Tab");
    await expect(save).toBeFocused();
    return save;
  });

test("a blocked Button shows its reason on keyboard focus", async ({ page }) => {
  await tabToBlockedSave(page);
  await test.step("the reason shows, whole, on screen", async () => {
    const tip = page.getByRole("tooltip");
    await expect(tip).toBeVisible();
    await expect(tip).toHaveText("Pick a shop first");
    await expect(tip).toBeInViewport({ ratio: 1 });
  });
});

test("a blocked Button gives its reason as its description", async ({ page }) => {
  const save = await tabToBlockedSave(page);
  await test.step("the button is described by its reason and is disabled", async () => {
    await expect(save).toHaveAccessibleDescription("Pick a shop first");
    await expect(save).toHaveAttribute("aria-disabled", "true");
  });
});

test("Escape hides a blocked Button's reason", async ({ page }) => {
  const save = await tabToBlockedSave(page);
  const tip = page.getByRole("tooltip");
  await test.step("the reason shows", async () => {
    await expect(tip).toBeVisible();
  });
  await test.step("press Escape", async () => {
    await page.keyboard.press("Escape");
  });
  await test.step("the reason is hidden and Save keeps focus", async () => {
    await expect(tip).toBeHidden();
    await expect(save).toBeFocused();
  });
});

/** Opens the IconButton's story; returns the button and its tooltip. */
const openIconButton = (page: Page) =>
  test.step("open the story", async () => {
    await page.goto(story("actions-iconbutton--do-label"));
    const button = page.getByRole("button", { name: "Delete quote" });
    await expect(button).toBeVisible();
    // The tooltip repeats the name, so it is hidden from assistive tech: found by its role among the
    // hidden ones, and its text.
    return { button, tip: hiddenTip(page, "Delete quote") };
  });

test("an IconButton shows its label on hover", async ({ page }) => {
  const { button, tip } = await openIconButton(page);
  await test.step("hover the button: its label shows", async () => {
    await button.hover();
    // The half-second wait is a CSS animation delay; a web-first assertion waits it out.
    await expect(tip).toBeVisible();
  });
});

test("an IconButton hides its label when the pointer leaves", async ({ page }) => {
  const { button, tip } = await openIconButton(page);
  await test.step("hover the button until its label shows", async () => {
    await button.hover();
    await expect(tip).toBeVisible();
  });
  await test.step("move the pointer away: the label hides", async () => {
    await page.mouse.move(0, 0);
    await expect(tip).toBeHidden();
  });
});

test("an IconButton's hover tooltip closes on Escape with the pointer still over it", async ({
  page,
}) => {
  const { button, tip } = await openIconButton(page);
  await test.step("hover the button until its label shows", async () => {
    await button.hover();
    await expect(tip).toBeVisible();
  });
  await test.step("press Escape: the label hides and focus stays put", async () => {
    // The hover leaves focus where it was, so the key is caught on the document (WCAG 1.4.13).
    await page.keyboard.press("Escape");
    await expect(tip).toBeHidden();
    await expect(button).not.toBeFocused();
  });
});

// The tooltip stories hold the tooltip open by focusing the trigger in `play`, so their shots show it.
for (const [id, text] of [
  ["actions-button--disabled-reason-tooltip", "Pick a shop first"],
  ["actions-iconbutton--tooltip", "Settings"],
  ["content-pill--title-tooltip", "Accepted on 12 Oct by Ada Lovelace"],
  ["feedback-tooltip--default", "Each person who can sign in counts once a month"],
] as const) {
  test(`${id} holds its tooltip open`, async ({ page }) => {
    await test.step("open the story", async () => {
      await page.goto(story(id));
    });
    await test.step("the tooltip shows, whole, on screen", async () => {
      const tip = hiddenTip(page, text);
      await expect(tip).toBeVisible();
      await expect(tip).toBeInViewport({ ratio: 1 });
    });
  });
}

/** Opens the Tabs story and arrows from Overview to Billing; returns the tabs. */
const arrowToBilling = (page: Page) =>
  test.step("open the story and arrow from Overview to Billing, which takes focus", async () => {
    await page.goto(story("navigation-tabs--do-disabled-reason"));
    const overview = page.getByRole("tab", { name: "Overview" });
    const billing = page.getByRole("tab", { name: "Billing" });
    await overview.focus();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await expect(billing).toBeFocused();
    return { overview, billing };
  });

test("the arrow keys reach a Tabs option with a disabledReason", async ({ page }) => {
  const { billing } = await arrowToBilling(page);
  await test.step("Billing is disabled", async () => {
    await expect(billing).toHaveAttribute("aria-disabled", "true");
  });
});

test("the arrow keys reaching a Tabs option with a disabledReason choose nothing", async ({
  page,
}) => {
  const { overview } = await arrowToBilling(page);
  await test.step("Builds is still the chosen tab", async () => {
    await expect(overview).toHaveAttribute("aria-selected", "false");
    await expect(page.getByRole("tab", { name: "Builds" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });
});

test("the arrow keys reaching a Tabs option with a disabledReason show the reason", async ({
  page,
}) => {
  const { billing } = await arrowToBilling(page);
  await test.step("the reason is Billing's description and its tooltip", async () => {
    await expect(billing).toHaveAccessibleDescription("Only an owner sees billing");
    await expect(page.getByRole("tooltip")).toHaveText("Only an owner sees billing");
  });
});

/** Opens the Menu story and hovers its trigger until the name shows. */
const hoverMenuTrigger = (page: Page) =>
  test.step("open the story and hover the trigger", async () => {
    await page.goto(story("actions-menu--closed"));
    const trigger = page.getByRole("button", { name: "More actions" });
    const tip = hiddenTip(page, "More actions");
    await trigger.hover();
    return { trigger, tip };
  });

test("the Menu trigger shows its name on hover", async ({ page }) => {
  const { tip } = await hoverMenuTrigger(page);
  await test.step("the name shows", async () => {
    await expect(tip).toBeVisible();
  });
});

test("the Menu trigger hides its name when pressed", async ({ page }) => {
  const { trigger, tip } = await hoverMenuTrigger(page);
  await test.step("the name shows", async () => {
    await expect(tip).toBeVisible();
  });
  await test.step("press the trigger: the menu opens and the name hides", async () => {
    await trigger.click();
    await expect(page.getByRole("menu")).toBeVisible();
    await expect(tip).toBeHidden();
  });
});
