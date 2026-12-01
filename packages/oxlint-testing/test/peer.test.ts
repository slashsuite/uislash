/**
 * The oxlint peer is the oxlint this repo lints with. A consumer that takes the repo's oxlint gets no
 * peer mismatch only while the two agree, so the peer follows the root catalog's `oxlint`.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test } from "vitest";

const read = (path: string): Record<string, Record<string, string>> =>
  JSON.parse(readFileSync(resolve(import.meta.dirname, path), "utf8"));

test("the oxlint peer equals the root catalog's oxlint", () => {
  const catalogOxlint = read("../../../package.json").catalog?.oxlint;
  expect(catalogOxlint).toBeDefined();
  expect(read("../package.json").peerDependencies?.oxlint).toBe(catalogOxlint);
});
