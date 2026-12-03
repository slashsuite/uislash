import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, test } from "vitest";
import { ICON_NAMES } from "../src/icons.js";

const readme = readFileSync(resolve(import.meta.dirname, "..", "README.md"), "utf8");

/** The backticked names in the Icon entry's "own icons (...)" list, in the order written. */
function readmeIconNames(text: string): string[] {
  const list = /own icons \(([^)]*)\)/.exec(text)?.[1];
  if (list === undefined) throw new Error("README.md has no Icon entry listing its own icons");
  return [...list.split(":")[0]!.matchAll(/`([^`]+)`/g)].map((match) => match[1]!);
}

describe("the README's icon list", () => {
  test("names every icon of the set, in the set's order, and nothing else", () => {
    expect(readmeIconNames(readme)).toEqual([...ICON_NAMES]);
  });
});
