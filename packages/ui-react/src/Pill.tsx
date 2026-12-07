import type { MouseEventHandler, ReactElement, ReactNode } from "react";
import { cx, focusRing } from "./cx.js";
import { useDensity } from "./density.js";
import { renderLink } from "./link.js";
import type { Passthrough } from "./props.js";
import {
  isEmptySlot,
  type LoadingProps,
  passthroughOf,
  useLoading,
  WaitingBone,
} from "./skeleton.js";
import type { IconName } from "./icons.js";
import {
  leadingMark,
  type Look,
  mainClass,
  PillBody,
  pillClass,
  removeClass,
  shellClass,
} from "./pillParts.js";
import { splitTip } from "./pillTip.js";
import { Tipped } from "./Tooltip.js";
import type { Size } from "./size.js";
import type { Tone } from "./tone.js";

/** A Pill's tones: the five meanings, and `accent` for a category that is none of them. */
export type PillTone = Tone | "accent";

type PillBase = LoadingProps & {
  /** The pill's text; while `loading`, none yet draws the pill as a bone of its size. */
  children?: ReactNode;
  /**
   * What the pill means: `neutral`, `info`, `positive`, `warn` or `danger`, or `accent` for a
   * category that is none of those.
   * @default neutral
   */
  tone?: PillTone;
  /**
   * `sm` is smaller text, for a dense row; `lg` larger, beside a heading. Left out, a Pill takes
   * the size of the `Card`, `ListRow` or `Table` it sits in, else `md`.
   * @default the container's, else md
   */
  size?: Size | undefined;
  /** A leading dot in the pill's own text colour. */
  dot?: boolean;
  /**
   * A leading icon in the pill's own text colour, by name, where the `dot` goes: for a kind the
   * icon makes quicker to spot. It is hidden from a screen reader, so the text still says it all.
   * With both set, the icon is drawn and the dot is not.
   */
  icon?: IconName | undefined;
  /** A full pill shape in place of the rounded-md corners. */
  round?: boolean;
  /**
   * The detail behind a pill whose text is short or cut off (the full status, a date): its tooltip
   * on hover, keyboard focus and a tap, and its description. A plain pill with a title is focusable.
   *
   * Keep anything a reader needs on the pill itself.
   */
  title?: string | undefined;
  /**
   * The name half of a two-tone `name: value` pill: `children` is the value. The name keeps the
   * tone's tint and the value sits on a plain surface beside it, in a hairline border. Keep the
   * name to a word or two (`Weight`, `Sleep`).
   */
  name?: string | undefined;
};

type Removable =
  | { onRemove?: undefined; removeLabel?: undefined }
  | {
      /** Adds a small x button after the text that calls this: for a chip the reader can drop (an attachment, a filter). It sits beside a link or button pill, never inside it. */
      onRemove: () => void;
      /**
       * The x button's whole accessible name and tooltip: `Remove invoice.pdf`. Left out, it is
       * `Remove` followed by the pill's text when that text is a string or a number, else `Remove`.
       * @default Remove
       */
      removeLabel?: string | undefined;
    };

type PillProps = PillBase &
  Removable &
  Passthrough &
  (
    | { href?: undefined; external?: undefined; onClick?: undefined }
    | {
        /** A Pill that is a button: runs `onClick`. Defaults to `type="button"`. */
        onClick: MouseEventHandler<HTMLButtonElement>;
        href?: undefined;
        external?: undefined;
      }
    | {
        onClick?: undefined;
        /** Opens in a new tab: adds `target="_blank"` and `rel="noreferrer"`. */
        external?: boolean | undefined;
        /** Makes the pill a link to this URL; an in-app path goes through the app's `LinkProvider`. */
        href: string;
      }
  );

/** A loading pill's height at each step: the pill's own line box. */
const BONE_HEIGHT: Record<Size, string> = { sm: "h-6", md: "h-6", lg: "h-6" };

/** The x on a removable pill: two strokes in the pill's text colour. */
const REMOVE_MARK = (
  <svg
    aria-hidden="true"
    viewBox="0 0 12 12"
    className="size-3"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
  >
    <path d="M3 3l6 6M9 3l-6 6" />
  </svg>
);

type MainParts = {
  interactive: boolean;
  look: Look;
  rest: object;
  /** The tooltip's wiring alone, for the text half of a removable plain pill. */
  tip: object;
  /** A plain pill with a title takes a tab stop, so it draws the focus ring. */
  focusable: boolean;
  href: string | undefined;
  external: boolean;
  onClick: MouseEventHandler<HTMLButtonElement> | undefined;
  body: ReactNode;
};

/** The pill itself, or the text half of a removable one: a link, a button or a span. */
function renderMain(parts: MainParts) {
  const { interactive, look, rest, tip, focusable, href, external, onClick, body } = parts;
  const className = cx(
    look.removable ? mainClass(look, interactive) : pillClass(look, interactive),
    focusable && focusRing,
  );
  // A removable pill's attributes go on its link or button. On a plain one the shell is the pill
  // and keeps them, and the text half takes only the tooltip, so the x's own events never open it.
  const own = look.removable && !interactive ? tip : rest;
  if (href !== undefined) {
    return renderLink({ ...own, href, external, className, children: body });
  }
  if (onClick) {
    return (
      <button type="button" {...own} onClick={onClick} className={cx(className, "cursor-pointer")}>
        {body}
      </button>
    );
  }
  return (
    <span {...own} className={className}>
      {body}
    </span>
  );
}

/** The x button's name when the app gives none: `Remove` and the pill's text, when it is text. */
function removeName(children: ReactNode): string {
  return typeof children === "string" || typeof children === "number"
    ? `Remove ${children}`
    : "Remove";
}

/** The shell round a removable pill: the text half and the x button beside it. */
function RemoveShell({
  look,
  remove: { onRemove, removeLabel },
  attrs,
  interactive,
  children,
}: {
  look: Look;
  remove: { onRemove: () => void; removeLabel: string };
  attrs: object;
  interactive: boolean;
  children: ReactNode;
}): ReactElement {
  return (
    <span {...(interactive ? {} : attrs)} className={shellClass(look)}>
      {children}
      <Tipped text={removeLabel} describes={false} own={{}}>
        {(tip) => (
          <button
            type="button"
            aria-label={removeLabel}
            {...tip}
            onClick={onRemove}
            className={removeClass(look)}
          >
            {REMOVE_MARK}
          </button>
        )}
      </Tipped>
    </span>
  );
}

/**
 * A small tinted label whose `tone` says what it means; `dot` adds a leading dot in the pill's own
 * text colour and `icon` a leading icon in its place, `round` swaps the rounded-md corners for a full pill shape, and `size` is the
 * step (with none, it takes its container's); its text is 14px at every step. `name` makes it two-tone, `name: value`: the name
 * keeps the tone's tint and the children, the value, sit on the surface beside it. `href` makes it
 * a link (the app's router link through `LinkProvider` for an in-app path, else a plain `<a>`;
 * `external` opens a new tab) and `onClick` makes it
 * a button, each with a hover dim and the focus ring. `onRemove` adds an x button after the text
 * (named by `removeLabel`, by default `Remove` and the pill's text), a separate button beside a link or button pill rather than nested in
 * it. `title` is its tooltip and description; a plain pill with one takes a tab stop. While
 * `loading` with no text yet it is a bone of its size. Its text never wraps: a pill is one unit,
 * so keep it to a word or two.
 */
export function Pill(props: PillProps): ReactElement {
  const size = useDensity(props.size);
  if (useLoading(props.loading).loading && isEmptySlot(props.children)) {
    const corners = props.round ? "rounded-full" : "rounded-md";
    return (
      <WaitingBone
        own={props.loading}
        label={props.loadingLabel}
        attrs={passthroughOf(props)}
        root="inline-flex align-middle"
        shape={cx("inline-block w-14", BONE_HEIGHT[size], corners)}
      />
    );
  }
  return <ShownPill {...props} size={size} />;
}

/** A pill with its text. */
function ShownPill({
  children,
  tone = "neutral",
  size,
  dot = false,
  icon,
  round = false,
  name,
  href,
  external = false,
  onClick,
  onRemove,
  removeLabel,
  loading: _loading,
  loadingLabel: _loadingLabel,
  ...rest
}: PillProps & { size: Size }): ReactElement {
  const interactive = href !== undefined || onClick !== undefined;
  const look: Look = {
    tone,
    size,
    round,
    mark: leadingMark(icon, dot),
    labelled: name !== undefined,
    removable: onRemove !== undefined,
  };
  const body = (
    <PillBody look={look} name={name}>
      {children}
    </PillBody>
  );
  // The title is the pill's detail: a description, shown on hover, keyboard focus and (on a plain
  // pill, whose tap does nothing else) a tap. A plain titled pill takes a tab stop for it.
  const { title, ...own } = rest;
  // An empty title shows nothing, so it takes no tab stop either.
  const titled = title !== undefined && title !== "";
  const focusable = titled && !interactive;
  return (
    <Tipped text={title} describes tap={!interactive} own={{ ...own, title }}>
      {(tip) => {
        const attrs = { ...own, ...tip, ...(focusable ? { tabIndex: 0 } : {}) };
        const { wiring, rest: shell } = titled ? splitTip(attrs) : { wiring: {}, rest: attrs };
        const main = renderMain({
          interactive,
          look,
          rest: attrs,
          tip: wiring,
          focusable,
          href,
          external,
          onClick,
          body,
        });
        return onRemove === undefined ? (
          main
        ) : (
          <RemoveShell
            look={look}
            remove={{ onRemove, removeLabel: removeLabel ?? removeName(children) }}
            attrs={shell}
            interactive={interactive}
          >
            {main}
          </RemoveShell>
        );
      }}
    </Tipped>
  );
}
