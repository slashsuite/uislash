import { FixedMenuClose } from "./AppShellMenu.js";
import { Icon } from "./Icon.js";
import { cx, insetFocusRing } from "./cx.js";
import {
  useContext,
  useLayoutEffect,
  useRef,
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
          <div className="mt-1 grid min-h-14 grid-cols-1 max-h-[40%] shrink-0 items-center justify-items-start overflow-y-auto border-t border-slate-200 p-1 wrap-anywhere print:max-h-none">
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

// A tall first-group control can put even the first link past the scroll midpoint.
function pointsUp(box: HTMLElement) {
  const end = box.scrollHeight - box.clientHeight;
  if (box.scrollTop <= end / 2) return false;
  if (box.scrollTop >= end - 1) return true;
  const first = box.querySelector("[data-fixed-pages] a[href]");
  return !!first && first.getBoundingClientRect().top < box.getBoundingClientRect().top - 1;
}

function ScrollingGroups({ groups }: { groups: AppShellNavGroup[] }) {
  const scroller = useRef<HTMLDivElement>(null);
  const [overflow, setOverflow] = useState(false);
  const [back, setBack] = useState(false);
  const selected = groups.flatMap((group) => group.items).find((item) => item.selected)?.href;
  useLayoutEffect(() => {
    const box = scroller.current;
    if (!box) return undefined;
    const area = box.parentElement;
    if (!area) return undefined;
    const current =
      selected === undefined
        ? null
        : box.querySelector<HTMLElement>('[data-fixed-pages] [aria-current="page"]');
    // History can select a different page while focus is still on the previous page link.
    if (
      box.contains(box.ownerDocument.activeElement) &&
      box.ownerDocument.activeElement?.closest("[data-fixed-pages]")
    )
      current?.focus({ preventScroll: true });
    reveal(box, current);
    if (typeof ResizeObserver === "undefined") return undefined;
    const direction = () => setBack(pointsUp(box));
    box.addEventListener("scroll", direction, { passive: true });
    const resize = new ResizeObserver(() => {
      // Compare with the space the list has without the shortcuts so they cannot keep themselves visible.
      setOverflow(box.scrollHeight > area.clientHeight + 1);
      direction();
      const focus = box.ownerDocument.activeElement;
      reveal(box, box.contains(focus) ? focus : current);
    });
    resize.observe(area);
    resize.observe(box);
    if (box.firstElementChild) resize.observe(box.firstElementChild);
    return () => {
      resize.disconnect();
      box.removeEventListener("scroll", direction);
    };
  }, [selected]);
  function jump() {
    const box = scroller.current;
    if (!box) return;
    const links = box.querySelectorAll<HTMLElement>("[data-fixed-pages] a[href]");
    const target = links[back ? 0 : links.length - 1];
    if (!target) return;
    box.scrollTo(0, back ? 0 : box.scrollHeight);
    target.focus({ preventScroll: true });
    reveal(box, target);
  }
  const linked = groups.filter((group) => group.items.length);
  const destination = back ? linked[0] : linked.at(-1);
  return (
    <div className="flex flex-1 flex-col [&:has(+div_[data-account-panel]:popover-open)]:opacity-40">
      <div
        // Only the links scroll. Reserve the shortcut and footer before sizing the list.
        ref={scroller}
        className="flex min-h-11 flex-1 flex-col overflow-y-auto overscroll-contain [contain:size] print:overflow-visible print:[contain:none]"
      >
        <FixedGroups groups={groups} />
      </div>
      {overflow && destination && (
        <button
          type="button"
          onClick={jump}
          className={cx(
            "mt-1 flex min-h-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg bg-slate-100 px-2 text-sm font-medium wrap-anywhere text-slate-700 hover:text-violet-700 lg:min-h-9 print:hidden!",
            insetFocusRing,
          )}
        >
          <span className={cx("flex", back && "rotate-180")}>
            <Icon name="chevron-down" />
          </span>
          {destination.scrollLabel ?? destination.label}
        </button>
      )}
    </div>
  );
}
