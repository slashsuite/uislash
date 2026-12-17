import {
  useLayoutConstraint,
  splitConstraint,
  splits,
  splitContainer,
} from "./layoutConstraints.js";
import { useRef, type ReactElement, type ReactNode } from "react";
import { cx } from "./cx.js";
import { FoldedColumn } from "./foldedColumn.js";
import type { Passthrough } from "./props.js";
import { useScrollEdges } from "./scrollEdges.js";
import { scrollStopProps, useScrollStop } from "./scrollStop.js";
import { stickySplit } from "./stickyColumn.js";

/** How wide a `SideColumn`'s aside is when inline: `xs` 12rem, `sm` 18rem, `md` 24rem, or `third` a third of the row. */
export type SideColumnWidth = "xs" | "sm" | "md" | "third";

/** Which side of the main area a `SideColumn`'s aside sits on when inline: `end` (the right) or `start` (the left). */
export type SideColumnSide = "end" | "start";

/**
 * A main area beside a side column, in the Container the page already has: when the row fits both columns, the `aside`
 * is `asideWidth` on the right and `children` take the room left; otherwise the aside stacks under
 * `children`. It sets no page width, padding or header of its own, so it sits inside a layout, a
 * `Card` or a panel. `asideWidth` is `xs` (12rem), `sm` (18rem), `md` (24rem) or `third` (one
 * third of the row, the main area two thirds: the split `DetailLayout` draws). A rail of links on
 * the left is `SidebarLayout`.
 *
 * `side="start"` puts the aside on the left when inline, and first in reading order, so in a narrower row
 * it stacks above `children`.
 *
 * `asideLabel` names the `<aside>` landmark. `fold` is for an aside that should not take the
 * phone's screen: when stacked it folds, closed, behind a native disclosure named by `asideLabel`,
 * and when inline it is the same column, always shown. The aside stays mounted while folded, so a
 * conversation or a draft inside it is kept.
 *
 * `sticky` keeps the aside in view when inline as a long page scrolls: it sticks under AppShell's
 * header and, if it is taller than the room left, scrolls itself (a tab stop named by `asideLabel`)
 * so its end stays reachable.
 */
export function SideColumn({
  asideLabel,
  fold = false,
  ...props
}: {
  /** The side column: `asideWidth` wide on `side` when inline, otherwise stacked with `children`. */
  aside: ReactNode;
  /**
   * The aside's width when inline: `xs` 12rem, `sm` 18rem, `md` 24rem, or `third`, one third of the row.
   * @default md
   */
  asideWidth?: SideColumnWidth | undefined;
  /**
   * The aside's side when inline: `end` (the right) or `start` (the left, and first in reading order).
   * @default end
   */
  side?: SideColumnSide | undefined;
  /**
   * When inline, keeps the aside in view under the header as the page scrolls; an aside taller than
   * the screen scrolls inside itself.
   * @default false
   */
  sticky?: boolean | undefined;
  children: ReactNode;
} & SideColumnFold &
  Passthrough): ReactElement {
  return <SplitColumns {...props} label={asideLabel} fold={fold} />;
}

/**
 * A `SideColumn`'s name and fold: `asideLabel` names the `<aside>` landmark, and `fold` folds the
 * aside when stacked behind a disclosure of that name, so `fold` needs `asideLabel`.
 */
type SideColumnFold =
  | {
      /** Names the `<aside>` landmark, and the disclosure when `fold` is set. Left out, the aside is unnamed. */
      asideLabel?: string | undefined;
      /**
       * Folds the aside, closed, behind a disclosure named by `asideLabel` when stacked.
       * @default false
       */
      fold?: false | undefined;
    }
  | {
      asideLabel: string;
      fold: true;
    };

/** The `<aside>`: when `sticky`, it stays under the header when inline and scrolls itself, with a scroll stop when it overflows. */
export function Aside({
  placement,
  width,
  label,
  sticky,
  children,
}: {
  label: string | undefined;
  sticky: boolean;
  width: keyof typeof stickySplit;
  placement?: string;
  children: ReactNode;
}): ReactElement {
  const { element, attach, stop } = useScrollStop();
  useScrollEdges(element, "y");
  const { props, ring } = scrollStopProps(sticky && stop, { label });
  return (
    <aside
      className={cx("min-w-0", placement, sticky && stickySplit[width].aside)}
      aria-label={label}
    >
      <div
        ref={sticky ? attach : undefined}
        {...props}
        className={
          sticky ? cx(stickySplit[width].scroll, stickySplit[width].fade, ring) : undefined
        }
      >
        {children}
      </div>
    </aside>
  );
}

/**
 * The one two-column split: `SideColumn`, and `DetailLayout`'s columns, whose `asideLabel` names
 * the aside without folding it. Internal.
 */
export function SplitColumns({
  aside,
  asideWidth = "md",
  side = "end",
  label,
  fold,
  sticky = false,
  children,
  ...rest
}: {
  aside: ReactNode;
  asideWidth?: SideColumnWidth | undefined;
  side?: SideColumnSide | undefined;
  label: string | undefined;
  fold: boolean;
  sticky?: boolean | undefined;
  children: ReactNode;
} & Passthrough): ReactElement {
  useLayoutConstraint(splitConstraint(asideWidth));
  const container = useRef<HTMLDivElement>(null);
  const columns = splits[asideWidth];
  const main = <div className={cx("min-w-0", columns.main)}>{children}</div>;
  const column = (
    <Aside width={columns.minContentWidth} label={label} sticky={sticky}>
      {fold && label !== undefined ? (
        <FoldedColumn container={container} from={columns.minContentWidth} label={label}>
          {aside}
        </FoldedColumn>
      ) : (
        aside
      )}
    </Aside>
  );
  return (
    <div {...rest} ref={container} className={splitContainer}>
      <div className={cx("grid grid-cols-1 gap-6", columns[side])}>
        {side === "start" ? column : null}
        {main}
        {side === "end" ? column : null}
      </div>
    </div>
  );
}
