import { useId, type ReactElement } from "react";
import { cx, forcedFill } from "./cx.js";
import type { Passthrough } from "./props.js";
import type { Size } from "./size.js";
import { type LoadingProps, useLoading, WaitingBone } from "./skeleton.js";

/** A position on the bar's scale and its full label, including the figure. */
export type BarMarker = { value: number; label: string };

const tick = {
  baseline: "border-l-2 border-dashed border-current text-slate-900",
  goal: "bg-current text-slate-900 forced-colors:bg-[color:CanvasText]!",
};

/** The colour of a bar's fill. */
export type BarTone = "accent" | "positive" | "warn" | "danger";

function markerTick(kind: keyof typeof tick, position: number, max: number): ReactElement {
  const left = `${sharePercent(position, max)}%`;
  // Centre the band unless its edge would fall outside the track.
  return (
    <span
      key={kind}
      data-marker={kind}
      aria-hidden="true"
      className="absolute inset-y-0 flex w-[4px] justify-center bg-white"
      style={{ left, marginLeft: `clamp(-${left}, -2px, calc(100% - ${left} - 4px))` }}
    >
      <span className={cx("w-[2px]", tick[kind])} />
    </span>
  );
}

/** 6px, 8px or 12px tall. */
export type BarSize = Size;

export const BAR_FILL: Record<BarTone, string> = {
  accent: "bg-violet-600",
  positive: "bg-emerald-600",
  warn: "bg-amber-600",
  danger: "bg-red-600",
};

export const BAR_TRACK: Record<BarSize, string> = {
  sm: "h-1.5",
  md: "h-2",
  lg: "h-3",
};

/** `part` as a percent of `whole`, held between 0 and 100; 0 when either is not positive. */
export function sharePercent(part: number, whole: number): number {
  if (!(whole > 0) || !(part > 0)) return 0;
  return Math.min(100, (part / whole) * 100);
}

/** The share as a whole percent for a screen reader: never 0 or 100 unless it truly is. */
export function announcedPercent(part: number, whole: number): number {
  const share = sharePercent(part, whole);
  return share <= 0 || share >= 100 ? share : Math.min(99, Math.max(1, Math.round(share)));
}

/**
 * A bar with no figures yet: one bone the track's height across the full width. `attrs` keeps the
 * bar's role and name, so it is still its progressbar or picture while it waits.
 */
export function WaitingBar({
  own,
  label,
  size,
  attrs,
}: {
  own: boolean | undefined;
  label: string | undefined;
  size: BarSize;
  attrs: object;
}): ReactElement {
  return (
    <WaitingBone
      own={own}
      label={label}
      shape={cx("block w-full rounded-full", BAR_TRACK[size])}
      root="block"
      attrs={attrs}
    />
  );
}

/**
 * A thin horizontal bar with a filled share, for progress toward a total. `value` is held
 * between 0 and `max`. `label` names what it measures, for a screen reader, which also hears the percentage.
 * While `loading` it is one bone the bar's size, since 0 is a real value.
 */
export function ProgressBar({
  value,
  max = 100,
  goal,
  baseline,
  label,
  tone = "accent",
  size = "md",
  loading,
  loadingLabel,
  ...rest
}: {
  /** How far along, held between 0 and `max`. */
  value: number;
  /** The value that fills the bar; `value` is drawn as its share of this. Defaults to 100. */
  max?: number;
  /** A solid tick on the same scale as `value`. Give the full label, such as "Goal 80%". */
  goal?: BarMarker;
  /** A dashed tick on the same scale as `value`. Give the full label, such as "Baseline 35%". */
  baseline?: BarMarker;
  /** What the bar measures, for a screen reader, which also hears the percentage. */
  label: string;
  /**
   * What the progress means: `accent` (the default) plain progress, `positive` done or on track,
   * `warn` at risk, `danger` over a limit or failed.
   */
  tone?: BarTone;
  /**
   * The bar's height: `sm` 6px, `md` 8px, `lg` 12px.
   * @default md
   */
  size?: BarSize;
} & LoadingProps &
  Passthrough): ReactElement {
  const id = useId();
  const waiting = useLoading(loading).loading;
  if (waiting) {
    // No `aria-valuenow`: a progressbar with no value is indeterminate.
    const attrs = { ...rest, role: "progressbar", "aria-label": label };
    return <WaitingBar own={loading} label={loadingLabel} size={size} attrs={attrs} />;
  }
  const share = sharePercent(value, max);
  const { "aria-describedby": description, ...wrapper } = rest;
  const markers = [
    ...(baseline ? [{ ...baseline, kind: "baseline" as const }] : []),
    ...(goal ? [{ ...goal, kind: "goal" as const }] : []),
  ];
  const bar = (
    <div
      {...(markers.length
        ? {
            "aria-describedby": [description, ...markers.map(({ kind }) => `${id}-${kind}`)]
              .filter(Boolean)
              .join(" "),
          }
        : rest)}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={announcedPercent(value, max)}
      className={cx(
        // In forced colours the track is the page's Canvas, so a border marks the bar's whole length.
        "overflow-hidden rounded-full bg-slate-100 forced-colors:border",
        BAR_TRACK[size],
      )}
    >
      <div className={cx("h-full", BAR_FILL[tone], forcedFill)} style={{ width: `${share}%` }} />
    </div>
  );
  if (!markers.length) return bar;
  return (
    <div {...wrapper}>
      <div className="relative py-1">
        {bar}
        {markers.map(({ kind, value: position }) => markerTick(kind, position, max))}
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
        {markers.map(({ kind, label: text }) => (
          <li key={kind} className="flex min-w-0 items-start gap-2">
            <span aria-hidden="true" className={cx("mt-0.5 h-4 w-[2px] shrink-0", tick[kind])} />
            <span id={`${id}-${kind}`} className="wrap-anywhere">
              {text}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
