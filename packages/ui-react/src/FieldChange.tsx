import type { Passthrough } from "./props.js";

/** One field's previous and current values in reading order. */
export function FieldChange({
  field,
  from,
  to,
  fromLabel = "Was",
  toLabel = "Now",
  noneLabel = "None",
  ...rest
}: Passthrough & {
  /** Name of the field that changed. */
  field: string;
  /** Formatted previous value. Omit or leave empty for an unset field. */
  from?: string;
  /** Formatted new value. Omit or leave empty for a cleared field. */
  to?: string;
  /** Spoken before the previous value. */
  fromLabel?: string;
  /** Spoken before the new value. */
  toLabel?: string;
  /** Shown in place of a missing value. */
  noneLabel?: string;
}) {
  return (
    <p {...rest} className="break-words text-slate-700">
      <span className="font-medium text-slate-900">{field}</span>
      <span className="sr-only">:</span>{" "}
      <del className="text-slate-500 line-through whitespace-pre-wrap">
        <span className="sr-only">{fromLabel} </span>
        {from || noneLabel}
      </del>{" "}
      <span aria-hidden="true">→</span>{" "}
      <ins className="font-medium text-slate-900 no-underline whitespace-pre-wrap">
        <span className="sr-only">{toLabel} </span>
        {to || noneLabel}
      </ins>
    </p>
  );
}
