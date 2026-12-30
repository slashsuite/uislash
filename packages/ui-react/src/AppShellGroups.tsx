import { FixedMenuClose } from "./AppShellMenu.js";
import {
  useContext,
  useLayoutEffect,
  useRef,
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
        {sidenavHeader && <div className="shrink-0">{sidenavHeader}</div>}
        <ScrollingGroups groups={groups} />
        {sidenavFooter && (
          <div className="grid min-h-14 max-h-[40%] shrink-0 grid-cols-1 items-center justify-items-start overflow-y-auto border-t border-slate-200 p-1 wrap-anywhere print:max-h-none">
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
      className={slots.fixed ? "flex flex-1 flex-col" : undefined}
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

function reveal(box: HTMLElement, target: Element | null) {
  if (!target || !box.clientHeight) return;
  const { top, bottom } = target.getBoundingClientRect();
  const bounds = box.getBoundingClientRect();
  if (top < bounds.top) box.scrollBy(0, top - bounds.top);
  else if (bottom > bounds.bottom) box.scrollBy(0, bottom - bounds.bottom);
}

function syncHistoryFocus(box: HTMLElement, current: HTMLElement | null) {
  // History can select a different page while focus is still on the previous page link.
  if (
    box.contains(box.ownerDocument.activeElement) &&
    box.ownerDocument.activeElement?.closest("[data-fixed-pages]")
  )
    current?.focus({ preventScroll: true });
}

function ScrollingGroups({ groups }: { groups: AppShellNavGroup[] }) {
  const scroller = useRef<HTMLDivElement>(null);
  const selected = groups.flatMap((group) => group.items).find((item) => item.selected)?.href;
  useLayoutEffect(() => {
    const box = scroller.current;
    if (!box) return undefined;
    const current =
      selected === undefined
        ? null
        : box.querySelector<HTMLElement>('[data-fixed-pages] [aria-current="page"]');
    syncHistoryFocus(box, current);
    reveal(box, current);
    if (typeof ResizeObserver === "undefined") return undefined;
    const resize = new ResizeObserver(() => {
      const focus = box.ownerDocument.activeElement;
      reveal(box, box.contains(focus) ? focus : current);
    });
    resize.observe(box);
    if (box.firstElementChild) resize.observe(box.firstElementChild);
    return () => resize.disconnect();
  }, [selected]);
  return (
    <div
      ref={scroller}
      className="flex min-h-11 flex-1 flex-col overflow-y-auto overscroll-contain [contain:size] print:overflow-visible print:[contain:none]"
    >
      <FixedGroups groups={groups} />
    </div>
  );
}
