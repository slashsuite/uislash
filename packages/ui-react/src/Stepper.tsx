import type { ReactElement } from "react";
import { cx } from "./cx.js";
import { Icon } from "./Icon.js";
import type { Passthrough } from "./props.js";

type Gate = { state: "waiting" | "locked"; condition: string };

type StepState = "done" | "current" | "upcoming";

// The current step is told apart by more than colour: its marker is outlined in the accent and its
// label is medium weight; a done step's marker is filled and holds a tick.
const MARKER: Record<StepState, string> = {
  done: "border-violet-600 bg-violet-600 text-violet-50",
  current: "border-violet-600 bg-white text-violet-700",
  upcoming: "border-slate-300 bg-white text-slate-500",
};
const LABEL: Record<StepState, string> = {
  done: "text-slate-600",
  current: "font-medium text-slate-900",
  upcoming: "text-slate-600",
};

function stateOf(index: number, current: number): StepState {
  if (index < current) return "done";
  return index === current ? "current" : "upcoming";
}

function marker(state: StepState, gate: Gate | undefined, position: number): ReactElement | number {
  if (state === "done") return <Icon name="check" size="sm" />;
  if (gate?.state === "locked") return <Icon name="privacy" size="sm" />;
  if (gate?.state === "waiting")
    return (
      <span className="size-4 rounded-full border-2">
        <span className="mt-0.5 ml-1 block size-1 border-b-2 border-l-2" />
      </span>
    );
  return position;
}

function Connector({ done, gated }: { done: boolean; gated: boolean }): ReactElement {
  return (
    <span
      aria-hidden="true"
      className={cx(
        "hidden h-0 min-w-4 flex-1 border-t-2 sm:block",
        gated && "mt-3.5",
        done ? "border-violet-600" : "border-slate-300",
      )}
    />
  );
}

/**
 * Where the reader is in a fixed run of steps (checkout, a setup flow): each step done, current
 * or still to come. An ordered list named by `label`, across from `sm` and down on a phone.
 * `current` is the step in progress, from 1; past the last step every step is done. It shows
 * progress and does not navigate: the flow's own buttons move between steps.
 */
export function Stepper({
  steps,
  current,
  label,
  gates,
  waitingLabel = "waiting",
  lockedLabel = "locked",
  doneLabel = "done",
  ...rest
}: {
  /** The steps' names, in order: "Cart", "Shipping", "Payment", "Review". Short, one or two words. Each name unique. */
  steps: readonly string[];
  /** The step in progress, from 1. Past the last step, every step is done. */
  current: number;
  /** The list's accessible name: "Checkout progress". */
  label: string;
  /**
   * What a screen reader hears after a done step's name, for an app in another language.
   * @default done
   */
  doneLabel?: string | undefined;
  /** Conditions by step name. Only the current step can wait and only upcoming steps can be locked. */
  gates?: Readonly<Record<string, Gate>> | undefined;
  /** Screen reader suffix for a waiting step.
   * @default waiting
   */
  waitingLabel?: string | undefined;
  /** Screen reader suffix for a locked step.
   * @default locked
   */
  lockedLabel?: string | undefined;
} & Passthrough): ReactElement {
  const labels = { waiting: waitingLabel, locked: lockedLabel };
  const items = steps.map((step, index) => {
    const state = stateOf(index + 1, current);
    const candidate = gates?.[step];
    const gate =
      (state === "current" && candidate?.state === "waiting") ||
      (state === "upcoming" && candidate?.state === "locked")
        ? candidate
        : undefined;
    const suffix = state === "done" ? doneLabel : gate && labels[gate.state];
    return { step, state, gate, suffix };
  });
  const gated = items.some((item) => item.gate);
  const last = steps.length - 1;
  return (
    <ol
      {...rest}
      aria-label={label}
      className={cx("flex flex-col gap-3 text-sm sm:flex-row", !gated && "sm:items-center")}
    >
      {items.map(({ step, state, gate, suffix }, index) => {
        return (
          <li
            key={step}
            aria-current={state === "current" ? "step" : undefined}
            className={cx(
              "flex min-w-0 gap-2",
              gated ? "items-start" : "items-center",
              (gated || index < last) && "sm:flex-1",
            )}
          >
            <span
              aria-hidden="true"
              className={cx(
                "flex size-7 shrink-0 items-center justify-center rounded-full border-2 font-medium tabular-nums",
                MARKER[state],
              )}
            >
              {marker(state, gate, index + 1)}
            </span>
            <span className={cx(LABEL[state], gated && "min-w-0 pt-1 wrap-anywhere")}>
              {step}
              {suffix !== undefined && <span className="sr-only"> ({suffix})</span>}
              {gate && (
                <span className="block text-sm font-normal text-slate-600"> {gate.condition}</span>
              )}
            </span>
            {index < last && <Connector done={state === "done"} gated={gated} />}
          </li>
        );
      })}
    </ol>
  );
}
