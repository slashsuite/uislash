/* What a Pill draws: the classes of each of its boxes, its leading mark and its text. Internal to `Pill`. */

import type { ReactElement, ReactNode } from "react";
import { cx, focusRing } from "./cx.js";
import { Icon } from "./Icon.js";
import type { IconName } from "./icons.js";
import type { PillTone } from "./Pill.js";
import type { Size } from "./size.js";

const PILL_TONES: Record<PillTone, string> = {
  neutral: "bg-slate-100 text-slate-600",
  warn: "bg-amber-50 text-amber-700",
  positive: "bg-emerald-50 text-emerald-700",
  info: "bg-blue-50 text-blue-700",
  danger: "bg-red-50 text-red-900",
  accent: "bg-violet-50 text-violet-700",
};

/** The text size of each step: 14px at every step, since no text is smaller. */
const TEXT: Record<Size, string> = { sm: "text-sm", md: "text-sm", lg: "text-sm" };

const INTERACTIVE = cx("transition hover:opacity-80", focusRing);

export type Look = {
  tone: PillTone;
  size: Size;
  round: boolean;
  /** The leading icon or dot (`leadingMark`), if any. */
  mark: ReactElement | undefined;
  labelled: boolean;
  removable: boolean;
};

/** The two-tone pill is a hairline-bordered box: the label half carries the tint, the value half sits on the surface. */
const SPLIT = "inline-flex overflow-hidden border border-slate-200 font-medium";

/** The box a one-piece pill draws, or the whole pill when it is a single element. */
export function pillClass(
  { tone, size, round, mark, labelled }: Look,
  interactive: boolean,
): string {
  return cx(
    round ? "rounded-full" : "rounded-md",
    // A pill is one unit: its words never break onto a second line.
    "whitespace-nowrap",
    TEXT[size],
    labelled ? SPLIT : cx("px-1.5 py-0.5 font-medium", PILL_TONES[tone]),
    mark && !labelled && "inline-flex items-center gap-1",
    interactive && INTERACTIVE,
  );
}

/** The shell round a pill with an x: it carries the tint and the corners, and the text and the x are its two children. */
export function shellClass({ tone, size, round, labelled }: Look): string {
  return cx(
    round ? "rounded-full" : "rounded-md",
    "inline-flex items-center font-medium whitespace-nowrap",
    TEXT[size],
    labelled ? "overflow-hidden border border-slate-200" : PILL_TONES[tone],
  );
}

/** The text half of a removable pill, which is a link, a button or a span beside the x. */
export function mainClass({ mark, labelled }: Look, interactive: boolean): string {
  return cx(
    labelled ? "inline-flex self-stretch" : "py-0.5 pl-1.5 pr-1",
    mark && !labelled && "inline-flex items-center gap-1",
    interactive && INTERACTIVE,
  );
}

export function removeClass({ labelled }: Look): string {
  return cx(
    "inline-flex cursor-pointer items-center",
    labelled ? "self-stretch bg-white pl-0.5 pr-1.5 text-slate-900" : "py-0.5 pl-0.5 pr-1.5",
    INTERACTIVE,
  );
}

/** What leads a pill's text, in its text colour: the icon, else the dot, else nothing. */
export function leadingMark(icon: IconName | undefined, dot: boolean): ReactElement | undefined {
  if (icon) return <Icon name={icon} size="sm" />;
  return dot ? (
    <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />
  ) : undefined;
}

/** The inside of a pill: the mark and the text, or for a two-tone one the tinted name beside the value. */
export function PillBody({
  look: { tone, mark, removable },
  name,
  children,
}: {
  look: Look;
  name: string | undefined;
  children: ReactNode;
}): ReactElement {
  if (name === undefined) {
    return (
      <>
        {mark}
        {children}
      </>
    );
  }
  return (
    <>
      <span
        className={cx("px-1.5 py-px", PILL_TONES[tone], mark && "inline-flex items-center gap-1")}
      >
        {mark}
        {name}
        <span className="sr-only">:</span>
      </span>
      <span className={cx("bg-white py-px text-slate-900", removable ? "pl-1.5 pr-0.5" : "px-1.5")}>
        {children}
      </span>
    </>
  );
}
