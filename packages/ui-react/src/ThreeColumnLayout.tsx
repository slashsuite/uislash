import { useRef, type ReactElement, type ReactNode } from "react";
import { cx } from "./cx.js";
import { FoldedColumn } from "./foldedColumn.js";
import {
  splitContainer,
  splits,
  threeSplits,
  threeColumnConstraint,
  useLayoutConstraint,
} from "./layoutConstraints.js";
import { useWait } from "./layoutWait.js";
import type { Passthrough } from "./props.js";
import { Aside } from "./SideColumn.js";
import { type LoadingProps, LoadingScope } from "./skeleton.js";

/** The inline width of either panel, 12rem for `xs` and 18rem for `sm`. */
export type ThreeColumnWidth = "xs" | "sm";

/** Two named panels around the main content. As space runs out the right panel stacks first, then the left folds. */
export function ThreeColumnLayout({
  left,
  right,
  children,
  leftLabel,
  rightLabel,
  leftWidth = "xs",
  rightWidth = "xs",
  sticky = false,
  loading,
  loadingLabel,
  ...rest
}: {
  /** Panel before the main content, folded in a narrow row. */
  left: ReactNode;
  /** Panel after the main content, always visible. */
  right: ReactNode;
  /** Main content between the panels. */
  children: ReactNode;
  /** Names the left landmark and its disclosure. */
  leftLabel: string;
  /** Names the right landmark. */
  rightLabel: string;
  /** Inline left panel width.
   * @default xs
   */
  leftWidth?: ThreeColumnWidth | undefined;
  /** Inline right panel width.
   * @default xs
   */
  rightWidth?: ThreeColumnWidth | undefined;
  /** Keep each inline panel below the shell header while scrolling.
   * @default false
   */
  sticky?: boolean | undefined;
} & LoadingProps &
  Passthrough): ReactElement {
  useLayoutConstraint(threeColumnConstraint(leftWidth, rightWidth));
  const container = useRef<HTMLDivElement>(null);
  const wait = useWait(loading, loadingLabel);
  const split = splits[leftWidth];
  const pair = threeSplits[leftWidth][rightWidth];
  return (
    <div {...rest} {...wait.attrs} ref={container} className={splitContainer}>
      <LoadingScope loading={wait.loading}>
        <div className={cx("grid grid-cols-1 gap-6 wrap-anywhere", split.start, pair.grid)}>
          <Aside
            label={leftLabel}
            sticky={sticky}
            width={split.minContentWidth}
            placement={cx(
              leftWidth === "xs" ? "@[856px]:row-span-2" : "@[952px]:row-span-2",
              pair.left,
            )}
          >
            <FoldedColumn container={container} from={split.minContentWidth} label={leftLabel}>
              {left}
            </FoldedColumn>
          </Aside>
          <div className="min-w-0">{children}</div>
          <Aside
            label={rightLabel}
            sticky={sticky}
            width={pair.minContentWidth}
            placement={cx(
              leftWidth === "xs" ? "@[856px]:col-start-2" : "@[952px]:col-start-2",
              pair.right,
            )}
          >
            {right}
          </Aside>
        </div>
      </LoadingScope>
      {wait.label}
    </div>
  );
}
