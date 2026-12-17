import { join } from "node:path";
import { indexEntries, isRecord, ONCE_TAG } from "../scripts/visual-index.js";
import { visualSkipped } from "../scripts/visual-shots.js";

/** What the axe specs share: the stories they check and how they wait on one in the page. */

type Story = { id: string; tags: string[] };

/** Every story in the built Storybook, read when the file loads, since tests cannot be declared later. */
function stories(): Story[] {
  return indexEntries(join(import.meta.dirname, "..", "storybook-static")).flatMap((entry) =>
    isRecord(entry) && entry["type"] === "story" && typeof entry["id"] === "string"
      ? [{ id: entry["id"], tags: Array.isArray(entry["tags"]) ? entry["tags"].map(String) : [] }]
      : [],
  );
}

export const allStories = stories();

/** The broken adaptive fixture, one-page Overviews and All themes stories: axe leaves them out in every theme. */
export const excludedStories = allStories
  .filter((story) => visualSkipped.includes(story.id) || story.tags.includes(ONCE_TAG))
  .map((story) => story.id);

/** Turns CSS transitions off, so a theme or media switch applies its colours at once. */
export const NO_TRANSITIONS = "*, *::before, *::after { transition: none !important; }";

export const checkedStories = allStories.filter((story) => !excludedStories.includes(story.id));

/**
 * Runs in the page before Storybook loads: records each error event the preview sends on its channel
 * (a play function that threw, a story that threw, unhandled errors while playing) on
 * `globalThis.axeStoryErrors`. A play function's throw is not drawn as Storybook's error screen, so
 * the channel is the one place it shows. It also keeps a count of the preview's `storyFinished`
 * events on `globalThis.axeStoriesFinished`, which a theme switch waits on.
 */
export function recordStoryErrors(): void {
  const errors: string[] = [];
  Reflect.set(globalThis, "axeStoryErrors", errors);
  Reflect.set(globalThis, "axeStoriesFinished", 0);
  const events = [
    "playFunctionThrewException",
    "storyThrewException",
    "storyErrored",
    "unhandledErrorsWhilePlaying",
  ];
  let channel: unknown;
  Reflect.defineProperty(globalThis, "__STORYBOOK_ADDONS_CHANNEL__", {
    configurable: true,
    get: () => channel,
    set: (next: unknown) => {
      channel = next;
      const on: unknown =
        typeof next === "object" && next !== null ? Reflect.get(next, "on") : undefined;
      if (typeof on !== "function") return;
      for (const event of events) Reflect.apply(on, next, [event, () => errors.push(event)]);
      Reflect.apply(on, next, [
        "storyFinished",
        () =>
          Reflect.set(
            globalThis,
            "axeStoriesFinished",
            Number(Reflect.get(globalThis, "axeStoriesFinished")) + 1,
          ),
      ]);
    },
  });
}

/**
 * Whether the story in the page has finished. Storybook's preview walks its current render through
 * phases (preparing, loading, rendering, playing, played, completing, completed, afterEach) and ends
 * at "finished" once the play function has run, or at "errored" when the story threw. Runs in the page.
 */
export function storyFinished(): boolean {
  const preview: unknown = Reflect.get(globalThis, "__STORYBOOK_PREVIEW__");
  const render: unknown =
    typeof preview === "object" && preview !== null
      ? Reflect.get(preview, "currentRender")
      : undefined;
  const phase: unknown =
    typeof render === "object" && render !== null ? Reflect.get(render, "phase") : undefined;
  return phase === "finished" || phase === "errored";
}

/** The errors the page has recorded so far (`recordStoryErrors`). Runs in the page. */
export function storyErrors(): string[] {
  const errors: unknown = Reflect.get(globalThis, "axeStoryErrors");
  return Array.isArray(errors) ? errors.map(String) : [];
}

/** How many `storyFinished` events the page has seen (`recordStoryErrors`). Runs in the page. */
export function finishedCount(): number {
  return Number(Reflect.get(globalThis, "axeStoriesFinished"));
}

/**
 * Asks the preview to switch the theme global, the way the toolbar does. The preview rerenders the
 * story under it and sends `storyFinished` when done; it does not run the play function again.
 * Runs in the page.
 */
export function switchTheme(theme: string): void {
  const channel: unknown = Reflect.get(globalThis, "__STORYBOOK_ADDONS_CHANNEL__");
  const emit: unknown =
    typeof channel === "object" && channel !== null ? Reflect.get(channel, "emit") : undefined;
  if (typeof emit !== "function") throw new Error("Storybook's channel is not in the page");
  Reflect.apply(emit, channel, ["updateGlobals", { globals: { theme } }]);
}
