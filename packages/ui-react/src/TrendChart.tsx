import type { ReactElement } from "react";
import type { Passthrough } from "./props.js";
import { Bone, BusyLabel, busy, type LoadingProps, LoadingScope, useLoading } from "./skeleton.js";
import { Legend, VIZ_TONE, type VizTone } from "./StackedBar.js";
import { drawn, largest, plotY, round, runs, scaleMax } from "./trend.js";

/**
 * One series of a `TrendChart`: its `label` (the table's column, the Legend's entry), its colour,
 * and one value per bucket in the buckets' order. A `null`, or a list shorter than the buckets, is
 * a missing value.
 */
export type TrendSeries = {
  label: string;
  tone: VizTone;
  values: readonly (number | null)[];
};

/** The most x labels drawn; past it, every k-th label is, starting with the first. */
const MAX_X_LABELS = 8;

/** Share of a bucket's width the bars of one bucket take, centred; the rest is the gap between buckets. */
const BAR_SPAN = 0.7;

const FORMAT = new Intl.NumberFormat("en-US");

/** A bucket with its number from 0, which keys it: two buckets can share a name. */
type Bucket = { at: number; name: string };

/** A series with its number from 0, which keys its marks and its column: two can share a label. */
type Placed = { at: number; s: TrendSeries };

/** Each series' values as drawn, one per bucket: negative is 0, missing is `null`. */
type Drawn = readonly (readonly (number | null)[])[];

/** A value as the table says it: as given, or blank when missing. */
const spoken = (value: number | null | undefined): string | null =>
  value == null || !Number.isFinite(value) ? null : FORMAT.format(value);

/**
 * A chart of one or two series over ordered buckets (weeks, months), as bars or a line, on a
 * y-axis from 0. The y-axis is labelled 0, half and a rounded maximum; the x-axis names the
 * buckets. A screen reader gets the same figures as a table. While `loading` the frame, the bucket
 * names and the key stay drawn and the plot is one bone, since 0 is a real value.
 */
export function TrendChart({
  label,
  buckets,
  series,
  kind = "bar",
  loading,
  loadingLabel,
  ...rest
}: {
  /** What the chart shows: its accessible name and the caption of its table. */
  label: string;
  /** The x-axis labels, in order (`"W12"`, `"Mar"`). */
  buckets: readonly string[];
  /**
   * One or two series, each `{ label, tone, values }`. A `null` value, or a `values` list shorter
   * than `buckets`, is missing. Two series draw a Legend under the chart.
   */
  series: readonly [TrendSeries] | readonly [TrendSeries, TrendSeries];
  /**
   * `bar` for a count in each bucket, `line` for a level over time.
   * @default bar
   */
  kind?: "bar" | "line";
} & LoadingProps &
  Passthrough): ReactElement {
  const { loading: waiting, owner } = useLoading(loading);
  const values = series.map((s) => buckets.map((_, i) => drawn(s.values[i])));
  const max = scaleMax(largest(values));
  const ticks = [max, max / 2, 0];
  const columns = buckets.map((name, at): Bucket => ({ at, name }));
  const placed = series.map((s, at): Placed => ({ at, s }));
  return (
    <figure {...rest} {...busy(owner, waiting)} aria-label={label} className="flex flex-col gap-3">
      <div aria-hidden="true" className="flex gap-2 pt-2 text-sm tabular-nums text-slate-500">
        <YAxis ticks={waiting ? [] : ticks} max={max} />
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          {waiting ? (
            <Bone shape="block h-48 rounded-lg" />
          ) : (
            <Plot ticks={ticks} max={max} kind={kind} series={placed} values={values} />
          )}
          <XAxis buckets={columns} />
        </div>
      </div>
      {series.length === 2 && (
        <LoadingScope loading={false}>
          <Legend items={series.map((s) => ({ label: s.label, tone: s.tone }))} />
        </LoadingScope>
      )}
      {waiting ? (
        <BusyLabel owner={owner} loading={waiting} label={loadingLabel} />
      ) : (
        <FigureTable label={label} buckets={columns} series={placed} />
      )}
    </figure>
  );
}

/** The plot: a gridline per tick, and the series' bars or lines over them. */
function Plot({
  ticks,
  max,
  kind,
  series,
  values,
}: MarksProps & { ticks: readonly number[]; kind: "bar" | "line" }): ReactElement {
  return (
    <div className="relative h-48">
      {ticks.map((tick) => (
        <span
          key={tick}
          className="absolute inset-x-0 border-t border-slate-200"
          style={{ top: `${plotY(tick, max)}%` }}
        />
      ))}
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="absolute inset-0 size-full overflow-visible"
      >
        {kind === "bar" ? (
          <Bars series={series} values={values} max={max} />
        ) : (
          <Lines series={series} values={values} max={max} />
        )}
      </svg>
    </div>
  );
}

/** The y labels, each centred on its gridline; the widest (the top) sets the column's width. */
function YAxis({ ticks, max }: { ticks: readonly number[]; max: number }): ReactElement {
  return (
    <div className="relative h-48 shrink-0 text-right">
      <span className="invisible block">{FORMAT.format(max)}</span>
      {ticks.map((tick) => (
        <span
          key={tick}
          className="absolute right-0 -translate-y-1/2"
          style={{ top: `${plotY(tick, max)}%` }}
        >
          {FORMAT.format(tick)}
        </span>
      ))}
    </div>
  );
}

/** One equal column per bucket; past 8 buckets, every k-th label from the first. */
function XAxis({ buckets }: { buckets: readonly Bucket[] }): ReactElement {
  const every = Math.max(1, Math.ceil(buckets.length / MAX_X_LABELS));
  return (
    <div
      className="grid text-center"
      style={{ gridTemplateColumns: `repeat(${buckets.length}, minmax(0, 1fr))` }}
    >
      {buckets.map((bucket) => (
        <span key={bucket.at} className="whitespace-nowrap">
          {bucket.at % every === 0 ? bucket.name : null}
        </span>
      ))}
    </div>
  );
}

type MarksProps = { series: readonly Placed[]; values: Drawn; max: number };

/** A rect per present value, the series side by side in each bucket. */
function Bars({ series, values, max }: MarksProps): ReactElement {
  const width = 100 / Math.max(1, values[0]?.length ?? 1);
  const bar = (width * BAR_SPAN) / series.length;
  const inset = (width * (1 - BAR_SPAN)) / 2;
  return (
    <>
      {series.map(({ at: si, s }) =>
        // A bucket has no identity but its place, so its index is its key.
        values[si]
          ?.map((value, i) => ({ value, i }))
          .map(({ value, i }) => {
            if (value === null) return null;
            const y = plotY(value, max);
            return (
              <rect
                key={`${si}-${i}`}
                data-bucket={i}
                className={VIZ_TONE[s.tone]}
                fill="currentColor"
                x={round(width * i + inset + bar * si)}
                y={round(y)}
                width={round(bar)}
                height={round(100 - y)}
              />
            );
          }),
      )}
    </>
  );
}

/** A polyline per run of present values, through the middle of each bucket. */
function Lines({ series, values, max }: MarksProps): ReactElement {
  const width = 100 / Math.max(1, values[0]?.length ?? 1);
  return (
    <>
      {series.map(({ at: si, s }) =>
        runs(
          (values[si] ?? []).map((value, i) =>
            value === null ? null : { x: width * (i + 0.5), y: plotY(value, max) },
          ),
        ).map((points) => (
          <polyline
            key={`${si}-${points}`}
            className={VIZ_TONE[s.tone]}
            points={points}
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        )),
      )}
    </>
  );
}

/** The chart's figures for a screen reader: a row per bucket, a column per series. */
function FigureTable({
  label,
  buckets,
  series,
}: {
  label: string;
  buckets: readonly Bucket[];
  series: readonly Placed[];
}): ReactElement {
  return (
    <table className="sr-only">
      <caption>{label}</caption>
      <thead>
        <tr>
          <td />
          {series.map(({ at, s }) => (
            <th key={at} scope="col">
              {s.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {buckets.map((bucket) => (
          <tr key={bucket.at}>
            <th scope="row">{bucket.name}</th>
            {series.map(({ at, s }) => (
              <td key={at}>{spoken(s.values[bucket.at])}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
