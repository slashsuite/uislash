import { join } from "node:path";
import { indexEntries, isRecord } from "../scripts/visual-index.js";
type Story = { id: string };

/** Every story in the built Storybook, read when the file loads, since tests cannot be declared later. */
function stories(): Story[] {
  return indexEntries(join(import.meta.dirname, "..", "storybook-static")).flatMap((entry) =>
    isRecord(entry) && entry["type"] === "story" && typeof entry["id"] === "string"
      ? [{ id: entry["id"] }]
      : [],
  );
}

export const allStories = stories();

/**
 * Runs in the page before Storybook loads: records each error event the preview sends on its channel
 * (a play function that threw, a story that threw, unhandled errors while playing) on
 * `globalThis.axeStoryErrors`. A play function's throw is not drawn as Storybook's error screen, so
 * the channel is the one place it shows.
 */
export function recordStoryErrors(): void {
  const errors: string[] = [];
  Reflect.set(globalThis, "axeStoryErrors", errors);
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
