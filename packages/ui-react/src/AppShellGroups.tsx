import { useScrollEdges } from "./scrollEdges.js";
import { useLayoutEffect, useState, useId, type ReactElement, type ReactNode } from "react";
import { FixedGroups, type NavGroup, NavGroups } from "./navGroups.js";
import type { AppShellNavGroup, RailSlots } from "./AppShellRail.js";
/** The groups, collapsible, the current one open: drawn in the rail from `lg` and in the Menu below it. */
export function sidenavGroups(
  groups: AppShellNavGroup[],
  label: string,
  { fixed, sidenavHeader, sidenavFooter }: RailSlots,
  { openGroup, openAll }: { openGroup?: string | undefined; openAll?: boolean } = {},
): ReactElement {
  if (fixed)
    return (
      <>
        {sidenavHeader && <div className="mb-4 shrink-0">{sidenavHeader}</div>}
        <ScrollingGroups groups={groups} />
        {sidenavFooter && (
          <div className="mt-2 max-h-[40%] shrink-0 overflow-y-auto border-t border-slate-200 px-1 pt-2 pb-1 wrap-anywhere print:max-h-none">
            {sidenavFooter}
          </div>
        )}
      </>
    );
  const navGroups: NavGroup[] = groups.map(({ label: title, mark, current, items }) => ({
    title,
    open: openAll || (openGroup === undefined ? current : title === openGroup),
    mark,
    current,
    items,
  }));
  // Keep the same group nodes when a slot loads, including native disclosure state and focus.
  return (
    <>
      {sidenavHeader != null && typeof sidenavHeader !== "boolean" && (
        <div data-sidenav-slot="" className="mb-2 text-slate-900">
          {sidenavHeader}
        </div>
      )}
      <NavGroups collapsible groups={navGroups} label={label} />
      {sidenavFooter != null && typeof sidenavFooter !== "boolean" && (
        <div data-sidenav-slot="" className="mt-2 text-slate-900">
          {sidenavFooter}
        </div>
      )}
    </>
  );
}

/** The Menu's copy of the groups: named `label` like the rail, with an id of its own. */
function SidenavMenu({
  groups,
  label,
  ...slots
}: { groups: AppShellNavGroup[]; label: string } & RailSlots): ReactElement {
  return (
    <div
      className={slots.fixed ? "flex min-h-0 flex-1 flex-col" : undefined}
      role="group"
      id={`${useId()}-sidenav-menu`}
      aria-label={label}
    >
      {sidenavGroups(groups, label, slots)}
    </div>
  );
}

/** The Menu's copy of the groups (none without a `sidenav`, or with an empty one). */
export function sidenavMenu(
  groups: AppShellNavGroup[] | undefined,
  label: string,
  slots: RailSlots,
): ReactNode {
  return groups?.length ? <SidenavMenu {...slots} groups={groups} label={label} /> : undefined;
}

/** Fade only the edges with more links. Keep keyboard focus outlines clear of both edges. */
function ScrollingGroups({ groups }: { groups: AppShellNavGroup[] }) {
  const [box, setBox] = useState<HTMLDivElement | null>(null);
  useScrollEdges(box, "y");
  // The dialog opens with focus on Close. Reveal the page without moving focus,
  // the surrounding document or the desktop rail on subsequent route changes.
  useLayoutEffect(() => {
    if (!box?.closest("dialog[open]")) return;
    const current = box.querySelector('nav [aria-current="page"]');
    if (!current) return;
    const edge = box.getBoundingClientRect().bottom;
    const bottom = current.getBoundingClientRect().bottom;
    const inset = parseFloat(getComputedStyle(box).scrollPaddingBottom);
    if (bottom > edge - inset) box.scrollBy(0, bottom - edge + inset);
  }, [box]);
  return (
    <div
      ref={setBox}
      className="-mx-1 flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain scroll-py-6 p-1 data-more-start:[--fade-start:1.5rem] data-more-end:[--fade-end:1.5rem] data-more:[mask-image:linear-gradient(to_bottom,transparent,#000_var(--fade-start,0px),#000_calc(100%_-_var(--fade-end,0px)),transparent)] has-focus-visible:mask-none! print:overflow-visible print:mask-none!"
    >
      <FixedGroups groups={groups} />
    </div>
  );
}
