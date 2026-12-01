/**
 * The oxlint peer is the oxlint this repo lints with. A consumer that takes the repo's oxlint gets no
 * peer mismatch only while the two agree, so the peer follows the root catalog's `oxlint`.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test } from "vitest";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const read = (path: string): unknown =>
  JSON.parse(readFileSync(resolve(import.meta.dirname, path), "utf8"));

/** The `section` object of a package.json (`catalog`, `peerDependencies`), if it has one. */
const section = (manifest: unknown, name: string): Record<string, unknown> | undefined => {
  const value = isRecord(manifest) ? manifest[name] : undefined;
  return isRecord(value) ? value : undefined;
};

test("the oxlint peer equals the root catalog's oxlint", () => {
  const catalogOxlint = section(read("../../../package.json"), "catalog")?.oxlint;
  expect(catalogOxlint).toBeDefined();
  expect(section(read("../package.json"), "peerDependencies")?.oxlint).toBe(catalogOxlint);
});
