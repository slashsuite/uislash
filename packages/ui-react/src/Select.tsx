import { type ComponentPropsWithoutRef, type ReactElement, type Ref, useContext } from "react";
import {
  CONTROL_WIDTH,
  controlClass,
  controlHeight,
  type ControlProps,
  selectGlyphInset,
  selectPad,
} from "./control.js";
import { cx } from "./cx.js";
import { pickerButton } from "./DateFieldCalendar.js";
import { useTypeStep } from "./density.js";
import { FieldContext, useFieldControl } from "./fieldControl.js";
import { iconGlyph } from "./icons.js";
import type { Unstyled } from "./props.js";

/** One choice of a `Select`. */
export type SelectItem = {
  /** What the form posts and `onChange` reads. */
  value: string;
  /** What the list shows. */
  label: string;
  /** Shown but not choosable. */
  disabled?: boolean | undefined;
};

/**
 * A native `<select>` styled like `Input`, with the kit's chevron in place of the browser's arrow,
 * inset from the right edge as far as the text is from the left, over its `items`. Takes
 * `size` and `width` too: inside a `Field` it fills the row, and on its own it is as wide as its
 * longest choice. The `ref` reaches the `<select>`.
 */
export function Select({
  items,
  size = "md",
  width,
  ...own
}: Omit<ControlProps, "width"> & {
  /** The choices, in order. */
  items: readonly SelectItem[];
  /**
   * As an `Input`'s `width`.
   * @default full inside a `Field`, `auto` outside one
   */
  width?: ControlProps["width"];
  /** The `<select>` itself, for focus control. */
  ref?: Ref<HTMLSelectElement> | undefined;
} & Unstyled<
    Omit<ComponentPropsWithoutRef<"select">, "size" | "width" | "children">
  >): ReactElement {
  const step = useTypeStep();
  const inField = useContext(FieldContext) !== undefined;
  const field = useFieldControl(own);
  const shown = width ?? (inField ? "full" : "auto");
  return (
    // A grid of one cell holds the select and its chevron; the width class goes on it, so `full`,
    // `fill`, `auto` and the fixed widths size the pair as they sized the select.
    <span className={cx("group/select inline-grid align-middle", CONTROL_WIDTH[shown])}>
      <select
        {...own}
        {...field}
        className={cx(
          "col-start-1 row-start-1 appearance-none",
          // An `auto` select keeps its own width, so the cell grows to its widest option plus the
          // chevron's room; every other width fills the cell the wrapper sized.
          shown === "auto" ? undefined : "w-full min-w-0",
          controlClass(size, "auto", step),
          // A native `<select>` sizes its text from the font and ignores the line height, so padding
          // alone falls short at `md` and `lg`: it takes the `Input`'s height outright.
          controlHeight(size),
          selectPad(size),
          "cursor-pointer disabled:cursor-not-allowed",
        )}
      >
        {items.map((item) => (
          <option key={item.value} value={item.value} disabled={item.disabled}>
            {item.label}
          </option>
        ))}
      </select>
      <span
        aria-hidden="true"
        className={cx(
          "pointer-events-none col-start-1 row-start-1 inline-flex items-center justify-center self-center justify-self-end text-slate-500 group-has-[select:disabled]/select:opacity-50",
          pickerButton(size),
          selectGlyphInset(size),
        )}
      >
        {iconGlyph("chevron-down")}
      </span>
    </span>
  );
}
