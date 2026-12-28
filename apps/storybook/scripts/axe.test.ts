import { readdirSync } from "node:fs";
import { expect, test, vi } from "vitest";

const register = vi.hoisted(() => vi.fn<(title: string) => void>());
vi.mock("@playwright/test", () => ({ test: register }));
vi.mock("./visual-index.js", () => {
  throw new Error("Theme checks must be independent of the story index");
});

test("axe registers exactly one case per CSS file without a story index", async () => {
  const files = readdirSync(`${import.meta.dirname}/../../../themes`).filter((name) =>
    name.endsWith(".css"),
  );
  expect(files.length).toBeGreaterThan(0);
  await import("../e2e/axe.spec.js");
  expect(
    register.mock.calls.map(([title]) => title).toSorted((a, b) => a.localeCompare(b)),
  ).toEqual(files.map((file) => `accessibility of ${file}`).toSorted((a, b) => a.localeCompare(b)));
});
