import type { CellTone } from "./TableCells.js";
import { TEXT_TONE } from "./typography.js";

// The ink of a table cell, by its tone and whether its row is muted.

const TONE: Record<CellTone, string> = {
  strong: "font-medium text-slate-900",
  neutral: "text-slate-700",
  ...TEXT_TONE,
};

/** In a muted row a strong cell keeps its weight and a neutral one its face, both in muted ink; a status tone keeps its own. */
const MUTED_INK: Partial<Record<CellTone, string>> = {
  strong: "font-medium text-slate-500",
  neutral: TEXT_TONE.muted,
};

/** A cell's ink: its tone's, or the muted row's for a strong or neutral cell. */
export const cellInk = (tone: CellTone, muted: boolean): string =>
  (muted && MUTED_INK[tone]) || TONE[tone];
