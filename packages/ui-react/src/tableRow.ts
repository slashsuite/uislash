import { type ComponentPropsWithoutRef, createContext } from "react";
import type { Size } from "./size.js";
import { cx, liftInteractive } from "./cx.js";
import { TEXT_TONE, type TextTone } from "./typography.js";

// How a `TableRow` looks: its status tone, its stripe and the selected fill. Only `RowTone` is
// exported from the package.

/** The selected row's fill, the one `ListRow` uses. */
export const SELECTED = "bg-violet-50 hover:bg-violet-50";

/**
 * The status of a row: the Callout's tones, plus `muted`. A toned row gets a stripe on its leading
 * edge and the tone's soft fill; `muted` sets the row's plain text in muted ink instead, for one
 * that matters less. The
 * stripe takes the tone's text colour, which every theme already remaps, so no new palette entry.
 */
export type RowTone = "neutral" | "info" | "positive" | "warn" | "danger" | "muted";

const ROW_TONE: Record<RowTone, string> = {
  neutral: "bg-slate-50 text-slate-500",
  info: "bg-blue-50 text-blue-700",
  positive: "bg-emerald-50 text-emerald-700",
  warn: "bg-amber-50 text-amber-700",
  danger: "bg-red-50 text-red-700",
  muted: "",
};
/** A stripe on the leading edge in the current text colour. Shared with `ListRow`. */
export const STRIPE = "shadow-[inset_4px_0_0_0_currentColor]";

/** The row's mark: a `tone` (stripe and fill, or faded), a `stripe` alone or `emphasis`, only one of them. */
export type RowMark =
  | {
      /** The row's status: a stripe on the leading edge plus the tone's soft fill, or `muted` for muted ink. Give only one of `tone`, `stripe` and `emphasis`. */
      tone?: RowTone | undefined;
      /** A stripe on the leading edge in this tone, with no fill. Give only one of `tone`, `stripe` and `emphasis`. */
      stripe?: undefined;
      /**
       * A subtotal in the body: the look of a `TableFoot` row, with strong cells, a firmer line
       * above and no hover. Give only one of `tone`, `stripe` and `emphasis`.
       *
       * A sign row or a subtotal needs no other part.
       */
      emphasis?: false | undefined;
    }
  | {
      /** A stripe on the leading edge in this tone, with no fill. Give only one of `tone`, `stripe` and `emphasis`. */
      stripe?: Exclude<TextTone, "neutral"> | undefined;
      /** The row's status: a stripe on the leading edge plus the tone's soft fill, or `muted` for muted ink. Give only one of `tone`, `stripe` and `emphasis`. */
      tone?: undefined;
      /**
       * A subtotal in the body: the look of a `TableFoot` row, with strong cells, a firmer line
       * above and no hover. Give only one of `tone`, `stripe` and `emphasis`.
       *
       * A sign row or a subtotal needs no other part.
       */
      emphasis?: false | undefined;
    }
  | {
      /**
       * A subtotal in the body: the look of a `TableFoot` row, with strong cells, a firmer line
       * above and no hover. Give only one of `tone`, `stripe` and `emphasis`.
       *
       * A sign row or a subtotal needs no other part.
       */
      emphasis: boolean;
      /** The row's status: a stripe on the leading edge plus the tone's soft fill, or `muted` for muted ink. Give only one of `tone`, `stripe` and `emphasis`. */
      tone?: undefined;
      /** A stripe on the leading edge in this tone, with no fill. Give only one of `tone`, `stripe` and `emphasis`. */
      stripe?: undefined;
    };

export const BODY_LINE = cx("relative border-t border-slate-200/70", liftInteractive);

/** The classes of a row: a line above in the body and the foot, the hover fill and the tone's or stripe's look in the body only. */
export function rowClass(
  section: "head" | "body" | "foot" | undefined,
  plain: boolean,
  tone: RowTone | undefined,
  stripe: Exclude<TextTone, "neutral"> | undefined,
): string {
  if (section === "foot") return cx("relative border-t border-slate-300", liftInteractive);
  if (section !== "body") return cx("relative", liftInteractive);
  const line = BODY_LINE;
  const hover = !plain && "hover:bg-slate-50";
  if (stripe !== undefined) return cx(line, hover, TEXT_TONE[stripe], STRIPE);
  if (tone === undefined) return cx(line, hover);
  if (tone === "muted") return cx(line, hover);
  return cx(line, ROW_TONE[tone], STRIPE);
}

/** The padding of a head cell, a body or foot cell, and a group row, by the table's `size`. */
export const PAD: Record<Size, { head: string; cell: string; group: string }> = {
  sm: { head: "px-4 py-2.5", cell: "px-4 py-3", group: "px-4 py-2" },
  md: { head: "px-5 py-3", cell: "px-5 py-4", group: "px-5 py-2.5" },
  lg: { head: "px-6 py-3.5", cell: "px-6 py-5", group: "px-6 py-3" },
};

/**
 * The look of a `Table` with `narrow="stack"` on a screen narrower than `sm` (a phone): the table,
 * its sections and its rows become blocks, the head is hidden but still read, and each cell is a
 * line of the row's card, its column's title at the start and its value at the end. The first
 * column is the card's title. A viewport query, not a container query: a container has no width
 * of its own, so a table in a box that sizes to its content would collapse to nothing.
 */
export const STACK = {
  table: "max-sm:block",
  head: "max-sm:sr-only",
  section: "max-sm:block",
  row: "max-sm:block max-sm:py-2",
  cell: "max-sm:flex max-sm:min-w-0 max-sm:items-baseline max-sm:justify-between max-sm:gap-4 max-sm:whitespace-normal max-sm:py-1",
  block: "max-sm:block max-sm:min-w-0 max-sm:whitespace-normal max-sm:py-1",
  label: "hidden shrink-0 text-sm font-medium uppercase tracking-wide text-slate-500 max-sm:block",
  value: "min-w-0 max-sm:text-right",
} as const;

/** The ARIA role a stacking table puts on a part, since a part drawn as a block can lose its table role in some browsers. */
export function stackRole(stack: boolean, role: string): { role?: string } {
  return stack ? { role } : {};
}

/** Where a table cell's content sits across it: `start`, `center` or `end` (numbers). */
export type CellAlign = "start" | "center" | "end";

export const ALIGN: Record<CellAlign, string> = {
  start: "text-left",
  center: "text-center",
  end: "text-right",
};

/**
 * Whether a `TableRow` sits in the body (a line above, a hover fill), the foot (a firmer line above,
 * strong cells) or the head or nowhere (neither).
 */
export const SectionContext = createContext<"head" | "body" | "foot" | undefined>(undefined);

/**
 * Whether the body row around a cell is `tone="muted"`: its strong and neutral cells take muted ink.
 * Ink, not opacity, so the text keeps its contrast in every theme.
 */
export const MutedRowContext = createContext(false);

/** What an element passes through (`data-*`, `aria-*`, `id`, …): the layout and the children stay the component's. */
export type Rest<
  Tag extends "table" | "thead" | "tbody" | "tfoot" | "tr" | "th" | "td",
  Own extends string = never,
> = Omit<ComponentPropsWithoutRef<Tag>, "className" | "style" | "children" | Own>;
