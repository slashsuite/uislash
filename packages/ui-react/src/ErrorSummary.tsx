import {
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  useEffect,
  useId,
  useRef,
} from "react";
import { TONE_SURFACE, TONE_TEXT } from "./Callout.js";
import { cx } from "./cx.js";
import { useHeadingLevel } from "./headingLevel.js";
import type { Passthrough } from "./props.js";

/** One field in error: the id of its control and the message its own `error` shows. */
export type ErrorSummaryItem = {
  /**
   * The id the link points at. A `Field`'s control (by its `htmlFor`), a `Checkbox`, a `Combobox` and a
   * `NumberField` carry it on the control itself. A `RadioGroup` and a `DateField` carry it on
   * their root, and the summary focuses the first invalid or focusable element inside.
   */
  field: string;
  /** The same text as that field's `error`. */
  message: ReactNode;
};

const FOCUSABLE = 'input, select, textarea, button, a[href], [tabindex]:not([tabindex="-1"])';

/** The element a link to `id` lands on: the element itself, or the first invalid or focusable one inside it. */
function target(id: string): HTMLElement | null {
  const el = document.getElementById(id);
  if (!el) return null;
  if (el.matches(FOCUSABLE)) return el;
  return (
    el.querySelector<HTMLElement>('[aria-invalid="true"]') ??
    el.querySelector<HTMLElement>(FOCUSABLE) ??
    el
  );
}

/** Moves the focus to the field `id` names, in place of the browser's jump, so the URL stays as it is. */
function jump(event: MouseEvent<HTMLAnchorElement>, id: string): void {
  const el = target(id);
  if (!el) return;
  event.preventDefault();
  el.focus();
}

/**
 * A form's errors listed at its top, each a link that moves the focus to its field. Put it first in
 * a `FormLayout`'s `children`. With no `items` it renders nothing. It takes the focus when it
 * appears with items, so a screen reader reads its title and list once; it is not an alert, since
 * each field's own error is already announced politely.
 */
export function ErrorSummary({
  title = "There is a problem",
  items,
  ...rest
}: {
  /**
   * The heading over the list.
   * @default "There is a problem"
   */
  title?: ReactNode;
  /** One entry per field in error, in the order the fields appear. */
  items: readonly ErrorSummaryItem[];
} & Passthrough): ReactElement | null {
  const titleId = useId();
  const root = useRef<HTMLElement>(null);
  const level = useHeadingLevel(undefined);
  const some = items.length > 0;
  useEffect(() => {
    if (some) root.current?.focus();
  }, [some]);
  if (!some) return null;
  const Heading = `h${level}` as const;
  return (
    <section
      ref={root}
      tabIndex={-1}
      aria-labelledby={titleId}
      className={cx(
        "rounded-xl border p-4 text-sm outline-none",
        TONE_SURFACE.danger,
        TONE_TEXT.danger,
      )}
      {...rest}
    >
      <Heading id={titleId} className="font-semibold">
        {title}
      </Heading>
      <ul className="mt-2 flex flex-col gap-1">
        {items.map((item) => (
          <li key={item.field}>
            <a
              href={`#${item.field}`}
              className="underline underline-offset-2"
              onClick={(event) => jump(event, item.field)}
            >
              {item.message}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
