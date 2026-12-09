import { describe, expect, it } from "vitest";
import {
  bundleSizeProblems,
  bundleSizeReport,
  buttonForbidden,
  leakProblems,
  updatedBaseline,
  updateEntries,
} from "./bundleSize";

const baseline = { all: { gzipBytes: 1000 }, button: { gzipBytes: 100 } };

describe("bundleSizeProblems", () => {
  it("passes sizes at or under the ceiling", () => {
    expect(bundleSizeProblems({ all: 1050, button: 90 }, baseline, 0.05)).toEqual([]);
  });

  it("names the entry, bytes, ceiling, baseline, tolerance and update command over the ceiling", () => {
    expect(bundleSizeProblems({ all: 1051, button: 100 }, baseline, 0.05)).toEqual([
      'ui-react bundle "all" is 1051 B gzip, over its ceiling of 1050 B (baseline 1000 B + 5%). If the rise is intended (a new dependency, a dependency or Bun bump), run `bun scripts/bundle-size.ts --update=all` in packages/ui-react and commit bundle-size.json in the same change.',
    ]);
  });

  it("fails a missing baseline instead of recording it", () => {
    const [problem] = bundleSizeProblems(
      { all: 1000, button: 100 },
      { all: { gzipBytes: 1000 } },
      0.05,
    );
    expect(problem).toContain('"button" has no baseline');
    expect(problem).toContain("bun scripts/bundle-size.ts --update=button");
  });

  it("does not fail a shrink, and the report asks to re-record it", () => {
    expect(bundleSizeProblems({ all: 500, button: 100 }, baseline, 0.05)).toEqual([]);
    expect(bundleSizeReport({ all: 500, button: 100 }, baseline)[0]).toBe(
      "bundle-size: all: 500 B gzip, baseline 1000 B (-50.0%) (smaller: re-record to lock in the gain)",
    );
  });
});

describe("leakProblems", () => {
  it("names a forbidden package among the inputs", () => {
    const inputs = [
      "../node_modules/@slashsuite/ui-react/dist/Button.js",
      "../node_modules/.bun/react-aria-components@1.23.0/node_modules/react-aria-components/dist/index.mjs",
      "../node_modules/@dagrejs/dagre/dist/dagre.esm.js",
    ];
    expect(leakProblems("button", inputs, buttonForbidden)).toEqual([
      'ui-react bundle "button" pulls in react-aria-components: a component import leaks a heavy dependency.',
      'ui-react bundle "button" pulls in @dagrejs/: a component import leaks a heavy dependency.',
    ]);
  });

  it("passes a bundle of the library's own files", () => {
    expect(
      leakProblems("button", ["node_modules/@slashsuite/ui-react/dist/Button.js"], buttonForbidden),
    ).toEqual([]);
  });
});

describe("updateEntries", () => {
  it("reads no flag, a bare flag and a named list", () => {
    expect(updateEntries([])).toEqual([]);
    expect(updateEntries(["--update"])).toEqual(["all", "button"]);
    expect(updateEntries(["--update=button"])).toEqual(["button"]);
  });

  it("refuses an unknown entry", () => {
    expect(() => updateEntries(["--update=card"])).toThrow("unknown bundle entry: card");
  });
});

describe("updatedBaseline", () => {
  it("re-records only the named entries", () => {
    expect(updatedBaseline(baseline, { all: 2000, button: 50 }, ["button"])).toEqual({
      all: { gzipBytes: 1000 },
      button: { gzipBytes: 50 },
    });
  });
});
