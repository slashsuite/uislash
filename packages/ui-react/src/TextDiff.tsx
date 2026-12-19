import { useId } from "react";
import type { Passthrough } from "./props.js";

/** How a line changed between versions. */
export type TextDiffChange = "removed" | "added" | "unchanged";
/** One line of prose and its change in reading order. */
export type TextDiffLine = { change: TextDiffChange; text: string };

const rows = {
  removed: { sign: "−", tone: "bg-red-50 text-red-800" },
  added: { sign: "+", tone: "bg-emerald-50 text-emerald-800" },
  unchanged: { sign: "", tone: "text-slate-700" },
};

type Props = Passthrough & {
  /** Lines in reading order, each marked by the caller. */
  lines: readonly TextDiffLine[];
  /** Caption naming what changed. */
  label?: string;
  /** Spoken before a removed line. */
  removedLabel?: string;
  /** Spoken before an added line. */
  addedLabel?: string;
};

/** A read-only change to a short text, with a sign and tint on each changed line. */
export function TextDiff({
  lines,
  label,
  removedLabel = "Removed",
  addedLabel = "Added",
  ...rest
}: Props) {
  const captionId = useId();
  if (!lines.length) return null;
  return (
    <figure
      {...rest}
      aria-labelledby={
        rest["aria-labelledby"] ??
        (label && rest["aria-label"] === undefined ? captionId : undefined)
      }
      className="overflow-hidden rounded-lg border border-slate-200 bg-white"
    >
      {label && (
        <figcaption
          id={captionId}
          className="border-b border-slate-200 px-3 py-1.5 text-sm text-slate-500"
        >
          {label}
        </figcaption>
      )}
      <ul>
        {Array.from(lines.entries(), ([index, { change, text }]) => (
          <li
            key={index}
            data-change={change}
            className={`flex gap-2 px-3 py-1 text-base/6 ${rows[change].tone}`}
          >
            <span aria-hidden="true" className="w-4 shrink-0 font-mono text-center select-none">
              {rows[change].sign}
            </span>
            <span className="min-h-6 min-w-0 flex-1 break-words whitespace-pre-wrap">
              {change !== "unchanged" && (
                <span className="sr-only">
                  {change === "removed" ? removedLabel : addedLabel}:{" "}
                </span>
              )}
              {text}
            </span>
          </li>
        ))}
      </ul>
    </figure>
  );
}
