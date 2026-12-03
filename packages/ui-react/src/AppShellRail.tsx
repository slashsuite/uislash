import { type ReactElement, type ReactNode, useState } from "react";
import { cx } from "./cx.js";
import { type NavGroup, NavGroups } from "./navGroups.js";
import { useScrollEdges } from "./scrollEdges.js";
import {
  STICKY_ASIDE_LG,
  STICKY_BAR_LG,
  STICKY_FADE_LG,
  STICKY_INK_LG,
  STICKY_SCROLL_LG,
} from "./stickyColumn.js";
import type { SwitchLink } from "./switcher.js";

/**
 * One tool in AppShell's `sidenav`: its name and mark over its pages. The group holding the current
 * page is `current`, and that page is the item marked `selected`.
 */
export type AppShellNavGroup = {
  /** The tool's name: the group's summary, and the name of its list of links. */
  label: string;
  /** A small logo before the name (an `<img>` or `<svg>`), grey and faded unless the group is `current`. */
  mark?: ReactNode;
  /** The tool the page belongs to: its group is open in the server's markup. */
  current?: boolean;
  /** The tool's pages, links (`href`); the current one is `selected`. */
  items: SwitchLink[];
};

/** AppShell's groups as the shared renderer's. */
function navGroups(groups: AppShellNavGroup[]): NavGroup[] {
  return groups.map(({ label, mark, current, items }) => ({ title: label, mark, current, items }));
}

/** The groups, collapsible, the current one open: drawn in the rail from `lg` and in the Menu below it. */
export function SidenavGroups({
  groups,
  label,
}: {
  groups: AppShellNavGroup[];
  label: string;
}): ReactElement {
  return <NavGroups collapsible groups={navGroups(groups)} label={label} />;
}

/** The Menu's copy of the groups (none without a `sidenav`). */
export function sidenavMenu(groups: AppShellNavGroup[] | undefined, label: string): ReactNode {
  return groups && <SidenavGroups groups={groups} label={label} />;
}

/**
 * The sidenav's rail, from `lg` (`display: none` below it, where the Menu holds the groups): an
 * `<aside>` named `label`, 14rem wide, that sticks under the header and scrolls itself when it is
 * taller than the screen, with the fade on the side that has more. It needs no script to show or
 * work; script adds only the fade.
 */
export function AppShellRail({
  groups,
  label,
  hideChromeInPrint,
}: {
  groups: AppShellNavGroup[];
  label: string;
  hideChromeInPrint: boolean;
}): ReactElement {
  const [scroller, setScroller] = useState<HTMLElement | null>(null);
  useScrollEdges(scroller, "y");
  return (
    <aside
      aria-label={label}
      className={cx(
        "hidden shrink-0 lg:block lg:w-56",
        STICKY_ASIDE_LG,
        hideChromeInPrint && "print:hidden!",
      )}
    >
      <div ref={setScroller} className={cx(STICKY_SCROLL_LG, STICKY_BAR_LG, STICKY_FADE_LG)}>
        <div className={cx("py-8", STICKY_INK_LG)}>
          <SidenavGroups groups={groups} label={label} />
        </div>
      </div>
    </aside>
  );
}
