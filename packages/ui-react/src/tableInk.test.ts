import { describe, expect, it } from "vitest";
import { COUNT } from "./switcher.js";
import { cellInk } from "./tableInk.js";
import { rowClass } from "./tableRow.js";

describe("cellInk", () => {
  it("sets a muted row's strong cell (and a row header, drawn strong) in muted ink at its weight", () => {
    expect(cellInk("strong", true)).toBe("font-medium text-slate-500");
  });

  it("sets a muted row's neutral cell in muted ink", () => {
    expect(cellInk("neutral", true)).toBe("text-slate-500");
  });

  it("keeps a status tone's own ink in a muted row", () => {
    for (const tone of ["danger", "positive", "info", "warn"] as const) {
      expect(cellInk(tone, true)).toBe(cellInk(tone, false));
    }
  });

  it("keeps a plain row's strong and neutral ink", () => {
    expect(cellInk("strong", false)).toBe("font-medium text-slate-900");
    expect(cellInk("neutral", false)).toBe("text-slate-700");
  });
});

describe("contrast held by ink, not opacity", () => {
  it("does not fade a muted body row", () => {
    expect(rowClass("body", false, "muted", undefined)).not.toMatch(/opacity/);
  });

  it("does not fade the count after a Tabs or SegmentedControl label", () => {
    expect(COUNT).not.toMatch(/opacity/);
  });
});
