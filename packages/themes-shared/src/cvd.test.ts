import { describe, expect, it } from "vitest";
import { distance, type Rgb } from "./colour.js";
import { chartCvdWarnings, CVD_KINDS, CVD_MATRICES, cvdFailures, simulate } from "./cvd.js";

const apart = (a: Rgb, b: Rgb, kind: (typeof CVD_KINDS)[number]) =>
  distance(simulate(a, kind), simulate(b, kind));

describe("simulate", () => {
  it.each(CVD_KINDS)("leaves a grey a grey under %s", (kind) => {
    for (const v of [0, 64, 128, 200, 255]) {
      const out = simulate([v, v, v], kind);
      for (const c of out) expect(Math.abs(c - v)).toBeLessThan(1.5);
    }
  });

  it.each(CVD_KINDS)("has %s rows that each sum to about 1", (kind) => {
    for (const row of CVD_MATRICES[kind])
      expect(Math.abs(row[0] + row[1] + row[2] - 1)).toBeLessThan(0.01);
  });

  it("collapses a green and a brown of one lightness under protanopia, not tritanopia", () => {
    const green: Rgb = [0x27, 0x6c, 0x1f];
    const brown: Rgb = [0x8c, 0x59, 0x1d];
    expect(distance(green, brown)).toBeGreaterThan(0.12);
    expect(apart(green, brown, "protanopia")).toBeLessThan(0.02);
    expect(apart(green, brown, "tritanopia")).toBeGreaterThan(0.15);
  });

  it("collapses a green and a red fill under deuteranopia, not protanopia or tritanopia", () => {
    const green: Rgb = [0x33, 0x86, 0x21];
    const red: Rgb = [0xd2, 0x0f, 0x39];
    expect(apart(green, red, "deuteranopia")).toBeLessThan(0.02);
    expect(apart(green, red, "protanopia")).toBeGreaterThan(0.12);
    expect(apart(green, red, "tritanopia")).toBeGreaterThan(0.3);
  });

  it("collapses a magenta and an orange under tritanopia only, the blue axis it loses", () => {
    const magenta: Rgb = [240, 0, 160];
    const orange: Rgb = [240, 80, 40];
    expect(distance(magenta, orange)).toBeGreaterThan(0.15);
    expect(apart(magenta, orange, "tritanopia")).toBeLessThan(0.04);
    expect(apart(magenta, orange, "protanopia")).toBeGreaterThan(0.15);
    expect(apart(magenta, orange, "deuteranopia")).toBeGreaterThan(0.15);
  });

  it("clamps out-of-gamut results to a real colour", () => {
    for (const kind of CVD_KINDS)
      for (const c of simulate([255, 0, 255], kind)) {
        expect(c).toBeGreaterThanOrEqual(0);
        expect(c).toBeLessThanOrEqual(255);
      }
  });
});

const theme = (tones: Record<string, string>) =>
  ".t { color: #000; }\n" +
  Object.entries(tones)
    .map(([u, c]) => `.t .${u} { ${u.startsWith("bg-") ? "background-color" : "color"}: ${c}; }`)
    .join("\n");

describe("cvdFailures", () => {
  const good = {
    "text-blue-700": "#1d4ed8",
    "text-emerald-700": "#047857",
    "text-amber-700": "#b45309",
    "text-red-700": "#7f1d1d",
    "bg-violet-600": "#7c3aed",
    "bg-emerald-600": "#059669",
    "bg-red-600": "#7f1d1d",
  };

  it("passes tones every reader tells apart", () => {
    expect(cvdFailures(theme(good))).toEqual([]);
  });

  it("names the kind, both tones, the distance and the bar of a pair that collapses", () => {
    const failures = cvdFailures(theme({ ...good, "text-blue-700": "#0f766e" }));
    expect(failures).toContain(
      "tritanopia: text-blue-700 #0f766e and text-emerald-700 #047857 are 0.006 apart in OKLab, needs 0.04",
    );
  });
});

describe("chartCvdWarnings", () => {
  it("reports a chart pair that collapses, by kind, and passes one that does not", () => {
    const css =
      ".t { color: #000; }\n.t .text-a { color: #c8503c; }\n.t .text-b { color: #5a8c3c; }\n.t .text-c { color: #2040c0; }";
    const warnings = chartCvdWarnings(css, { categorical: ["text-a", "text-b", "text-c"] });
    expect(
      warnings.some((w) => w.startsWith("deuteranopia cat1 text-a #c8503c and cat2 text-b")),
    ).toBe(true);
    expect(warnings.some((w) => w.includes("cat3"))).toBe(false);
  });
});
