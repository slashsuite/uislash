import { useScrollEdges } from "./scrollEdges.js";
import { FixedMenuClose } from "./AppShellMenu.js";
import { Icon } from "./Icon.js";
import { cx, insetFocusRing } from "./cx.js";
import {
  useContext,
  useLayoutEffect,
  useState,
  useId,
  type ReactElement,
  type ReactNode,
} from "react";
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
        {sidenavHeader && <div className="mb-2 shrink-0">{sidenavHeader}</div>}
        <ScrollingGroups groups={groups} />
        {sidenavFooter && (
          <div className="mt-1 max-h-[40%] shrink-0 overflow-y-auto border-t border-slate-200 pt-1 wrap-anywhere print:max-h-none">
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
  const close = useContext(FixedMenuClose);
  const header = close ? (
    <div className="flex items-center gap-2">
      <div className="min-w-0 flex-1">{slots.sidenavHeader}</div>
      {close}
    </div>
  ) : (
    slots.sidenavHeader
  );
  return (
    <div
      className={slots.fixed ? "flex min-h-0 flex-1 flex-col" : undefined}
      role="group"
      id={`${useId()}-sidenav-menu`}
      aria-label={label}
    >
      {sidenavGroups(groups, label, { ...slots, sidenavHeader: header })}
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

function ScrollingGroups({ groups }: { groups: AppShellNavGroup[] }) {
  const [box, setBox] = useState<HTMLDivElement | null>(null);
  const [line, setLine] = useState<HTMLDivElement | null>(null);
  useScrollEdges(box, "y", line);
  const selected = groups.flatMap((group) => group.items).find((item) => item.selected)?.href;
  useLayoutEffect(() => {
    if (!box) return undefined;
    const reveal = (target: Element | null) => {
      if (!target || !box.clientHeight) return;
      const { top, bottom } = target.getBoundingClientRect();
      const bounds = box.getBoundingClientRect();
      if (top < bounds.top) box.scrollBy(0, top - bounds.top);
      else if (bottom > bounds.bottom) box.scrollBy(0, bottom - bounds.bottom);
    };
    const current = selected === undefined ? null : box.querySelector('nav [aria-current="page"]');
    reveal(current);
    if (typeof ResizeObserver === "undefined") return undefined;
    const resize = new ResizeObserver(() => {
      const focus = box.ownerDocument.activeElement;
      reveal(box.contains(focus) ? focus : current);
    });
    resize.observe(box);
    return () => resize.disconnect();
  }, [box, selected]);
  function jump(end: boolean) {
    if (!box) return;
    const links = box.querySelectorAll<HTMLElement>("nav a[href]");
    links[end ? links.length - 1 : 0]?.focus();
    box.scrollTo(0, end ? box.scrollHeight : 0);
  }
  const shortcut = cx(
    "flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100 lg:min-h-8",
    insetFocusRing,
  );
  return (
    <div ref={setLine} className="flex min-h-0 flex-1 flex-col">
      <div
        ref={setBox}
        className="peer flex min-h-11 flex-1 flex-col overflow-y-auto overscroll-contain print:overflow-visible"
      >
        <FixedGroups groups={groups} />
      </div>
      <div className="hidden shrink-0 border-t border-slate-200 peer-data-more:flex print:hidden!">
        <button type="button" onClick={() => jump(false)} className={shortcut}>
          <span className="flex rotate-180">
            <Icon name="chevron-down" />
          </span>
          {groups[0]?.label}
        </button>
        <button type="button" onClick={() => jump(true)} className={shortcut}>
          {groups.at(-1)?.label}
          <Icon name="chevron-down" />
        </button>
      </div>
    </div>
  );
}
