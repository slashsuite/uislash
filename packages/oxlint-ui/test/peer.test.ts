/**
 * The oxlint peer is the oxlint this repo lints with. A consumer that takes the repo's oxlint gets no
 * peer mismatch only while the two agree, so the peer follows the root catalog's `oxlint`.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test } from "vitest";

const read = (path: string): unknown =>
  JSON.parse(readFileSync(resolve(import.meta.dirname, path), "utf8"));

/** `value[key]` when `value` is an object, `undefined` otherwise. */
function field(value: unknown, key: string): unknown {
  if (typeof value !== "object" || value === null) return undefined;
  const fields: Map<string, unknown> = new Map(Object.entries(value));
  return fields.get(key);
}

test("the oxlint peer equals the root catalog's oxlint", () => {
  const catalogOxlint = field(field(read("../../../package.json"), "catalog"), "oxlint");
  expect(catalogOxlint).toBeDefined();
  expect(field(field(read("../package.json"), "peerDependencies"), "oxlint")).toBe(catalogOxlint);
});
