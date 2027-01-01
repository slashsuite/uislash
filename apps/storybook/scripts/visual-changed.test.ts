import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { changesCapture, pinChange } from "./visual-changed.js";
import { repoRoot } from "./visual-tools.js";

const repin = (text: string, sha: string) => text.replace(/ref: [0-9a-f]{40}/, `ref: ${sha}`);

describe("pinChange", () => {
  const workflow = readFileSync(join(repoRoot, ".github/workflows/visual.yml"), "utf8");
  const before = repin(workflow, "a".repeat(40));
  const now = repin(workflow, "b".repeat(40));

  it("reads both pins when only the pin and its comment changed", () => {
    const commented = now.replace("# pixelslash is not published", "# PixelSlash is private");
    expect(commented).not.toBe(now);
    expect(pinChange(before, commented)).toEqual(["a".repeat(40), "b".repeat(40)]);
  });

  it("is undefined when anything else changed, or there is no pin", () => {
    expect(pinChange(before, now.replace("playwright install", "playwright i"))).toBeUndefined();
    expect(pinChange("", "")).toBeUndefined();
  });
});

describe("changesCapture", () => {
  it("is false for the server, docs, tests and the upload modules", () => {
    const files = ["apps/web/src/db/builds.ts", "docs/cli.md", "packages/engine/src/upload.ts"];
    const tests = ["packages/engine/test/fake-server.ts", "packages/engine/src/check.test.ts"];
    expect(changesCapture([...files, ...tests, "packages/engine/src/upload-pick.ts"])).toBe(false);
  });

  it.each([
    "packages/engine/src/capture.ts",
    "packages/engine/src/upload-client.ts",
    "packages/cli/src/index.ts",
    "packages/engine/package.json",
    "bun.lock",
    "patches/playwright-core.patch",
  ])("is true for %s", (path) => {
    expect(changesCapture(["docs/cli.md", path])).toBe(true);
  });
});
