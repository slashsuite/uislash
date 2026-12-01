import { expect, type Page } from "@playwright/test";
import { referenceTheme } from "./reference-theme.js";

/** What morph.spec.ts and morph.phone.spec.ts share: the Default story and the transition probes. */
export const STORY = "feedback-morph--default";

// Counts calls to document.startViewTransition and hands back what the original returned.
export const COUNT_TRANSITIONS = () => {
  if (typeof document.startViewTransition !== "function") return;
  const own = document.startViewTransition.bind(document);
  Reflect.set(window, "__transitions", 0);
  document.startViewTransition = (...args: Parameters<typeof own>) => {
    Reflect.set(window, "__transitions", Number(Reflect.get(window, "__transitions")) + 1);
    return own(...args);
  };
};

// Keeps, for the last view transition, a promise of the names the browser captured in the new
// state: once `ready` settles the pseudo-elements exist, and each `::view-transition-new(<name>)`
// is one element the browser captured under that name.
export const RECORD_CAPTURE = () => {
  if (typeof document.startViewTransition !== "function") return;
  const own = document.startViewTransition.bind(document);
  document.startViewTransition = (...args: Parameters<typeof own>) => {
    const transition = own(...args);
    Reflect.set(
      window,
      "__captured",
      transition.ready.then(
        () =>
          document.documentElement
            .getAnimations({ subtree: true })
            .map((a) => (a.effect instanceof KeyframeEffect ? a.effect.pseudoElement : null))
            .filter((p): p is string => p?.startsWith("::view-transition-new(") ?? false)
            .map((p) => p.slice("::view-transition-new(".length, -1)),
        () => [],
      ),
    );
    return transition;
  };
};

export const captured = (page: Page) =>
  page.evaluate(async (): Promise<string[]> => {
    const names: unknown = await Reflect.get(window, "__captured");
    return Array.isArray(names) ? names.filter((n): n is string => typeof n === "string") : [];
  });

export const open = async (page: Page) => {
  await page.goto(`/iframe.html?id=${STORY}&viewMode=story&globals=theme:${referenceTheme}`);
  await expect(page.getByRole("button", { name: "Open Shop B" })).toBeVisible();
};

/**
 * A Morph's own box. It wraps the card or the detail with no role or name of its own, so the story's
 * test id is the only way to it; only its `data-morph-near` state is read, never its look.
 */
export const morphBox = (page: Page, testId: string) => page.getByTestId(testId);

export const transitions = (page: Page) =>
  page.evaluate((): number | undefined => {
    const count: unknown = Reflect.get(window, "__transitions");
    return typeof count === "number" ? count : undefined;
  });
