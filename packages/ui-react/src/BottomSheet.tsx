import {
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
  type RefObject,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { cx, focusRing } from "./cx.js";
import type { Passthrough } from "./props.js";
import { ScrollBody } from "./scrollBody.js";
import { GapProvider } from "./stackGap.js";
import {
  type BottomSheetSnap,
  releaseVelocity,
  restingSnap,
  type SheetSample,
  snapCss,
  snapPx,
} from "./sheetSnap.js";

export type { BottomSheetSnap } from "./sheetSnap.js";

/** The sheet's surface and its docking at the bottom edge, at every width. */
const SHEET =
  "absolute inset-x-0 bottom-0 z-10 flex max-h-full flex-col overflow-hidden rounded-t-2xl border border-b-0 border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] text-slate-900 shadow-2xl transition-[height] duration-200 ease-out data-dragging:transition-none motion-reduce:transition-none";

/** From `md` up, a sheet that is not inline is a panel at the start edge. */
const PANEL = "md:start-4 md:end-auto md:w-96";

/**
 * From `md` up: a panel at the start edge, or, with `inlineFrom`, plain content in the parent's flow
 * from that width (no docking, no height of its own, no handle), so the parent's grid places it;
 * its body still scrolls within the parent's height. Inline it is flush: the header, body and
 * footer add no padding and no rule, so the column's own spacing holds.
 */
const WIDE: Record<
  "panel" | InlineFrom,
  { sheet: string; handle: string; header: string; body: string; footer: string }
> = {
  panel: { sheet: PANEL, handle: "", header: "", body: "", footer: "" },
  md: {
    sheet:
      "md:static md:z-auto md:h-auto! md:max-h-full md:rounded-none md:border-0 md:pb-0 md:shadow-none",
    handle: "md:hidden",
    header: "md:border-0 md:p-0",
    body: "md:p-0",
    footer: "md:border-0 md:p-0",
  },
  lg: {
    sheet: `${PANEL} lg:static lg:z-auto lg:h-auto! lg:w-auto lg:max-h-full lg:rounded-none lg:border-0 lg:pb-0 lg:shadow-none`,
    handle: "lg:hidden",
    header: "lg:border-0 lg:p-0",
    body: "lg:p-0",
    footer: "lg:border-0 lg:p-0",
  },
};
/** The wide table, for the data test. */
export const bottomSheetWideTable = WIDE;

const HANDLE = `flex h-6 w-full shrink-0 cursor-grab touch-none items-center justify-center text-slate-400 active:cursor-grabbing ${focusRing} focus-visible:-outline-offset-2`;

/** The arrow keys on the handle, and the step through the snaps each makes. */
const STEP: Partial<Record<string, number>> = { ArrowUp: 1, ArrowDown: -1 };

/** Pointer travel (px) under which a press on the handle is a tap, not a drag. */
const TAP = 6;

/** The pill grip on the handle. */
const GRIP = (
  <svg viewBox="0 0 36 4" fill="currentColor" aria-hidden="true" className="h-1 w-9">
    <rect width="36" height="4" rx="2" />
  </svg>
);

/** The widths from which a sheet is plain content in the page: Tailwind's `md` (768px) and `lg` (1024px). */
type InlineFrom = "md" | "lg";

export type BottomSheetProps = {
  /** The sheet's accessible name, as a region, and its handle button's. */
  label: string;
  /**
   * The heights it rests at, lowest first, at least two: a number from 0 to 1 is a share of the
   * parent's height, a `"120px"` string is pixels. A snap taller than the parent is held at its height.
   */
  snaps: readonly [BottomSheetSnap, BottomSheetSnap, ...BottomSheetSnap[]];
  /** The current snap, an index into `snaps`. Render the first (0) first and a page with no JavaScript shows it. */
  snap: number;
  /** Called with the snap to move to: from the handle, a drag, or Escape (back to 0). Set `snap` here. */
  onSnapChange: (snap: number) => void;
  /** The row under the handle: a heading and a count. It stays put while the body scrolls. */
  header?: ReactNode;
  /** Actions pinned under the scrolling body. */
  footer?: ReactNode;
  /** The scrolling body. */
  children?: ReactNode;
  /**
   * Called with the sheet's height (px): on mount, on every change of `snap`, when the parent
   * resizes, and on every move of a drag, so a map camera padded by it follows the finger.
   */
  onHeightChange?: (px: number) => void;
  /**
   * From this width up the sheet is no sheet: its header, body and footer sit in the page's flow
   * with no handle, no snaps and no height of its own, so the parent's grid places it (a list
   * column beside a map). Inline it is flush: no padding and no rule on the header, body or footer,
   * so the column's own spacing holds. Below it, it is the sheet. One tree, switched by CSS: nothing renders
   * twice, so `onHeightChange` still reports the snap's height: there the view has nothing under
   * the list to pad. Without it the sheet is a panel at the start edge from `md` up.
   */
  inlineFrom?: InlineFrom | undefined;
} & Passthrough;

type Drag = {
  pointer: number;
  startY: number;
  startHeight: number;
  heights: number[];
  startSnap: number;
  samples: SheetSample[];
  moved: boolean;
};

const parentOf = (el: HTMLElement): HTMLElement | null =>
  el.offsetParent instanceof HTMLElement ? el.offsetParent : el.parentElement;

/** Report the sheet's height: now, on a change of snap, when its parent resizes and through a drag. */
function useReportedHeight(
  sheet: RefObject<HTMLElement | null>,
  resting: BottomSheetSnap,
  dragHeight: number | null,
  onHeightChange: ((px: number) => void) | undefined,
): void {
  const report = useRef(onHeightChange);
  const reported = useRef<number | null>(null);
  const dragging = useRef(false);
  useEffect(() => {
    report.current = onHeightChange;
  });
  // A drag reports each height it passes through, and its end the height the sheet rests at (the
  // same snap included, which the effect below does not hear about).
  useEffect(() => {
    const el = sheet.current;
    const parent = el && parentOf(el);
    dragging.current = dragHeight !== null;
    const px = dragHeight ?? (parent ? snapPx(resting, parent.clientHeight) : null);
    if (px === null || px === reported.current) return;
    reported.current = px;
    report.current?.(px);
  }, [sheet, resting, dragHeight]);
  useEffect(() => {
    const el = sheet.current;
    const parent = el && parentOf(el);
    if (!parent) return undefined;
    // A resize mid-drag reports nothing: the drag reports the height the sheet is at.
    const send = () => {
      const px = snapPx(resting, parent.clientHeight);
      if (dragging.current || px === reported.current) return;
      reported.current = px;
      report.current?.(px);
    };
    send();
    // jsdom (a consumer's own tests) has no ResizeObserver.
    if (typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(send);
    observer.observe(parent);
    return () => observer.disconnect();
  }, [sheet, resting]);
}

type Snapping = Pick<BottomSheetProps, "snaps" | "snap" | "onSnapChange">;

/**
 * The handle's drag, on plain pointer events: the height while dragging (`null` at rest) and the
 * handle's handlers. Under 6px of travel a press is a tap and the button's click steps the snap; a
 * drag releases to `restingSnap`, and the click after it is swallowed.
 */
function useSheetDrag(
  sheet: RefObject<HTMLElement | null>,
  { snaps, snap, onSnapChange }: Snapping,
) {
  const drag = useRef<Drag | null>(null);
  /** A drag just ended: swallow the click the browser fires after its `pointerup`. */
  const dragged = useRef(false);
  const [dragHeight, setDragHeight] = useState<number | null>(null);

  const onPointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    // A second finger on the handle mid-drag is ignored: the first pointer's release ends the drag.
    if (drag.current) return;
    dragged.current = false;
    const el = sheet.current;
    const parent = el && parentOf(el);
    if (!el || !parent || (event.pointerType === "mouse" && event.button !== 0)) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const height = el.getBoundingClientRect().height;
    drag.current = {
      pointer: event.pointerId,
      startY: event.clientY,
      startHeight: height,
      heights: snaps.map((s) => snapPx(s, parent.clientHeight)),
      startSnap: snap,
      samples: [{ height, t: event.timeStamp }],
      moved: false,
    };
  };

  const onPointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d || d.pointer !== event.pointerId) return;
    const travel = event.clientY - d.startY;
    if (!d.moved && Math.abs(travel) < TAP) return;
    d.moved = true;
    const height = Math.min(
      Math.max(d.startHeight - travel, d.heights[0] ?? 0),
      d.heights.at(-1) ?? 0,
    );
    d.samples = [...d.samples.slice(-1), { height, t: event.timeStamp }];
    setDragHeight(height);
  };

  const release = (event: PointerEvent<HTMLButtonElement>, still: boolean) => {
    const d = drag.current;
    if (!d || d.pointer !== event.pointerId) return;
    drag.current = null;
    if (!d.moved) return;
    dragged.current = true;
    const height = d.samples.at(-1)?.height ?? d.startHeight;
    const velocity = still ? 0 : releaseVelocity(d.samples, event.timeStamp);
    setDragHeight(null);
    onSnapChange(restingSnap(d.heights, height, velocity, d.startSnap));
  };

  const onClick = (event: MouseEvent<HTMLButtonElement>) => {
    // A second finger's tap mid-drag: the drag's release decides the snap.
    if (drag.current) return;
    // A keyboard click (`detail` 0) is never the tail of a drag.
    const swallow = dragged.current && event.detail !== 0;
    dragged.current = false;
    if (!swallow) onSnapChange((snap + 1) % snaps.length);
  };

  /** ArrowUp steps one snap taller and ArrowDown one shorter, stopping at the ends. */
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const step = STEP[event.key];
    if (step === undefined) return;
    event.preventDefault();
    const next = Math.min(Math.max(snap + step, 0), snaps.length - 1);
    if (next !== snap) onSnapChange(next);
  };

  return {
    dragHeight,
    handle: {
      onClick,
      onKeyDown,
      onPointerDown,
      onPointerMove,
      onPointerUp: (event: PointerEvent<HTMLButtonElement>) => release(event, false),
      onPointerCancel: (event: PointerEvent<HTMLButtonElement>) => release(event, true),
    },
  };
}

/**
 * A non-modal panel docked to the bottom edge of its positioned parent, over a full-screen view (a
 * map, a canvas) that stays usable behind it. It rests at one of its `snaps`; the handle steps
 * through them (Enter and Space; ArrowUp and ArrowDown one up or down), a drag of the handle moves
 * it and releases to the nearest snap (a fling steps on), and Escape inside it returns it to the
 * first. Nothing is made inert and focus never moves. Full width below `md`, a panel at the start
 * edge from `md` up, or, with `inlineFrom`, plain content in the page from that width.
 */
export function BottomSheet({
  label,
  snaps,
  snap,
  onSnapChange,
  header,
  footer,
  children,
  onHeightChange,
  inlineFrom,
  ...rest
}: BottomSheetProps): ReactElement {
  const sheet = useRef<HTMLElement>(null);
  const bodyId = useId();
  const resting = snaps[snap] ?? snaps[0];
  const { dragHeight, handle } = useSheetDrag(sheet, { snaps, snap, onSnapChange });
  useReportedHeight(sheet, resting, dragHeight, onHeightChange);
  const wide = WIDE[inlineFrom ?? "panel"];

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key !== "Escape" || event.defaultPrevented || snap === 0) return;
    const target = event.target instanceof Element ? event.target : null;
    const dialog = target?.closest("dialog");
    if (dialog && sheet.current?.contains(dialog)) return;
    event.preventDefault();
    onSnapChange(0);
  };

  return (
    <section
      {...rest}
      ref={sheet}
      aria-label={label}
      onKeyDown={onKeyDown}
      data-dragging={dragHeight === null ? undefined : ""}
      className={cx(SHEET, wide.sheet)}
      style={{ height: dragHeight === null ? snapCss(resting) : `${dragHeight}px` }}
    >
      <button
        {...handle}
        type="button"
        aria-label={label}
        aria-expanded={snap > 0}
        aria-controls={bodyId}
        className={cx(HANDLE, wide.handle)}
      >
        {GRIP}
      </button>
      {header != null && (
        <div
          className={cx(
            "flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 px-5.5 pb-3.5",
            wide.header,
          )}
        >
          {header}
        </div>
      )}
      <ScrollBody
        id={bodyId}
        label={label}
        className={cx("min-h-0 flex-1 overflow-y-auto overscroll-contain px-5.5 py-4", wide.body)}
      >
        <GapProvider gap="xs">{children}</GapProvider>
      </ScrollBody>
      {footer != null && (
        <footer
          className={cx(
            "flex shrink-0 justify-end gap-2 border-t border-slate-200 px-5.5 py-3.5",
            wide.footer,
          )}
        >
          {footer}
        </footer>
      )}
    </section>
  );
}
