import { cleanup } from "@testing-library/react";
import { afterAll, afterEach } from "vitest";

// The test files share workers (`isolate: false` in vitest.config.ts), so a page left behind by one
// file is still there in the next. render.harness.tsx registers its cleanup once per worker, when
// the first file imports it; this setup file runs for every file, so each one cleans up after itself.
afterEach(() => {
  if (typeof document === "undefined") return;
  cleanup();
  // A field-error live region outlives the fields that made it; start each test without one.
  for (const region of document.querySelectorAll("[data-field-errors]")) region.remove();
});

// Start each file with an empty page, as a fresh jsdom would: react-aria's live announcer, for one,
// adds its regions to the body once per module and never removes them, and dom.harness.tsx's
// stubPopover adds a <style> to the head.
afterAll(() => {
  if (typeof document === "undefined") return;
  document.head.replaceChildren();
  document.body.replaceChildren();
});
