import { distance, linear, toGamma, toHex, type Rgb } from "./colour.js";
import { colourOf } from "./contrast.js";
import type { Palette } from "./contrastRules.js";
import { utilitiesOf, type Declarations } from "./utilities.js";

/**
 * The colour vision contract: the status tones a page must tell apart stay apart for a reader who
 * lacks one kind of cone. Each colour is simulated with the matrices of Machado, Oliveira and
 * Fernandes, "A Physiologically-based Model for Simulation of Color Vision Deficiency" (IEEE TVCG,
 * 2009), at severity 1.0, applied in linear sRGB, then measured in OKLab like the distinction contract.
 */

/** The three kinds of dichromacy: no long (red), medium (green) or short (blue) cones. */
export const CVD_KINDS = ["protanopia", "deuteranopia", "tritanopia"] as const;
export type CvdKind = (typeof CVD_KINDS)[number];

type Matrix = readonly [Rgb, Rgb, Rgb];

/** Machado 2009, table of severity 1.0, rows for red, green and blue out. */
export const CVD_MATRICES: Readonly<Record<CvdKind, Matrix>> = {
  protanopia: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deuteranopia: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
  tritanopia: [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.3039],
  ],
};

/** The colour `rgb` (sRGB, 0 to 255) as a reader of `kind` sees it. */
export function simulate(rgb: Rgb, kind: CvdKind): Rgb {
  const [red = 0, green = 0, blue = 0] = rgb.map(linear);
  const [r, g, b] = CVD_MATRICES[kind].map(([x, y, z]) =>
    toGamma(Math.min(1, Math.max(0, x * red + y * green + z * blue))),
  );
  return [r ?? 0, g ?? 0, b ?? 0];
}

/** The status inks: info, positive, warn and danger. */
const CVD_TEXT = ["text-blue-700", "text-emerald-700", "text-amber-700", "text-red-700"];
/** The fills a status paints beside the primary one: primary, positive and danger. */
const CVD_FILLS = ["bg-violet-600", "bg-emerald-600", "bg-red-600"];
/** Below this OKLab distance two tones read as one. */
const CVD_BAR = 0.04;

const shown = (value: number): string => (Math.floor(value * 1000) / 1000).toFixed(3);

function opaque(utilities: Map<string, Declarations>, utility: string): Rgb {
  const colour = colourOf(utilities, utility);
  if (colour.alpha < 1) throw new Error(`${utility}: a tone pair must be an opaque colour`);
  return colour.rgb;
}

/** Every pair of `set`, measured under normal vision and each kind, closer than `bar`. */
function closePairs(css: string, set: readonly string[], bar: number): string[] {
  const utilities = utilitiesOf(css);
  const lines: string[] = [];
  set.forEach((from, i) => {
    for (const to of set.slice(i + 1)) {
      const a = opaque(utilities, from);
      const b = opaque(utilities, to);
      for (const kind of ["normal vision", ...CVD_KINDS] as const) {
        const apart =
          kind === "normal vision"
            ? distance(a, b)
            : distance(simulate(a, kind), simulate(b, kind));
        if (apart < bar)
          lines.push(
            `${kind}: ${from} ${toHex(a)} and ${to} ${toHex(b)} are ${shown(apart)} apart in OKLab, needs ${bar}`,
          );
      }
    }
  });
  return lines;
}

/**
 * Every status pair the theme CSS lets collapse, one readable line each: the kind, both utilities
 * and colours, the distance and the bar. Empty when every reader tells the tones apart.
 */
export function cvdFailures(css: string): string[] {
  try {
    return [...closePairs(css, CVD_TEXT, CVD_BAR), ...closePairs(css, CVD_FILLS, CVD_BAR)];
  } catch (error) {
    return [error instanceof Error ? error.message : String(error)];
  }
}

/**
 * The chart's categorical pairs that collapse under a simulation: a report, not a contract.
 * `palette` is ui-react's palette.json, whose `categorical` role lists the chart colours.
 */
export function chartCvdWarnings(css: string, palette: Palette): string[] {
  let utilities: Map<string, Declarations>;
  try {
    utilities = utilitiesOf(css);
  } catch (error) {
    return [error instanceof Error ? error.message : String(error)];
  }
  const scale = palette["categorical"] ?? [];
  const lines: string[] = [];
  scale.forEach((from, i) => {
    scale.slice(i + 1).forEach((to, j) => {
      let a: Rgb;
      let b: Rgb;
      try {
        a = opaque(utilities, from);
        b = opaque(utilities, to);
      } catch (error) {
        lines.push(
          `cat${i + 1} and cat${i + j + 2}: ${error instanceof Error ? error.message : String(error)}`,
        );
        return;
      }
      for (const kind of CVD_KINDS) {
        const apart = distance(simulate(a, kind), simulate(b, kind));
        if (apart < CVD_BAR)
          lines.push(
            `${kind} cat${i + 1} ${from} ${toHex(a)} and cat${i + j + 2} ${to} ${toHex(b)} are ${shown(apart)} apart in OKLab, under ${CVD_BAR}`,
          );
      }
    });
  });
  return lines;
}
