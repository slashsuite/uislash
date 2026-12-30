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
  const heading = target.closest("[data-fixed-pages]")?.parentElement?.firstElementChild;
  const inset = heading?.getBoundingClientRect().height ?? 0;
  const start = bounds.top + (inset + bottom - top <= box.clientHeight ? inset : 0);
  if (top < start) box.scrollBy(0, top - start);
  else if (bottom > bounds.bottom)
    box.scrollBy(
      0,
      bottom - bounds.bottom + Math.min(8, Math.max(0, bounds.bottom - start - (bottom - top))),
    );
}

// Scroll to the physical edge even when a tall group control fills the whole viewport.
// Focus the list itself when the endpoint link would scroll the control away again.
function jumpToEdge(box: HTMLElement, back: boolean) {
  const links = box.querySelectorAll<HTMLElement>("[data-fixed-pages] a[href]");
  const target = links[back ? 0 : links.length - 1];
  box.scrollTo(0, back ? 0 : box.scrollHeight);
  const bounds = box.getBoundingClientRect();
  const row = target?.getBoundingClientRect();
  const visible = row && row.top >= bounds.top - 1 && row.bottom <= bounds.bottom + 1;
  (visible && target ? target : box).focus({ preventScroll: true });
}

// Exclude the extra height of the jump buttons when deciding if the links fit.
function needsJump(box: HTMLElement) {
  let height = box.scrollHeight;
  for (const button of box.querySelectorAll<HTMLElement>("[data-section-jump]")) {
    const label = button.previousElementSibling;
    if (label) height -= Math.max(0, button.offsetHeight - label.clientHeight);
  }
  return height > box.clientHeight + 1;
}

function syncHistoryFocus(box: HTMLElement, current: HTMLElement | null) {
  // History can select a different page while focus is still on the previous page link.
  if (
    box.contains(box.ownerDocument.activeElement) &&
    box.ownerDocument.activeElement?.closest("[data-fixed-pages]")
  )
    current?.focus({ preventScroll: true });
}

// A tall selector or footer can leave only one row, even on a tall screen.
function headingsFit(box: HTMLElement) {
  const height = (selector: string) =>
    Array.from(box.querySelectorAll<HTMLElement>(selector)).reduce(
      (max, item) => Math.max(max, item.offsetHeight),
      0,
    );
  return (
    height("[data-section-heading]") + height("[data-fixed-pages] a[href]") <= box.clientHeight
  );
}

// Keep the last heading with its first link. The jump in the first heading
// already names that section when none of its links have entered the viewport.
function lastSectionBelow(box: HTMLElement) {
  const pages = box.querySelectorAll<HTMLElement>("[data-fixed-pages]");
  const link = pages[pages.length - 1]?.querySelector("a[href]");
  return !!link && link.getBoundingClientRect().top >= box.getBoundingClientRect().bottom;
}

function observeSizes(observer: ResizeObserver, ...elements: (Element | null)[]) {
  for (const element of elements) if (element) observer.observe(element);
}

function ScrollingGroups({ groups }: { groups: AppShellNavGroup[] }) {
  const scroller = useRef<HTMLDivElement>(null);
  const [overflow, setOverflow] = useState(false);
  const [sticky, setSticky] = useState(false);
  const [below, setBelow] = useState(false);
  const [back, setBack] = useState(false);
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
    const direction = () => {
      setBack(box.scrollTop > (box.scrollHeight - box.clientHeight) / 2);
      setBelow(lastSectionBelow(box));
    };
    box.addEventListener("scroll", direction, { passive: true });
    const resize = new ResizeObserver(() => {
      // Compare with the space the list has without the shortcuts so they cannot keep themselves visible.
      setOverflow(needsJump(box));
      setSticky(headingsFit(box));
      direction();
      const focus = box.ownerDocument.activeElement;
      reveal(box, box.contains(focus) ? focus : current);
    });
    observeSizes(resize, box, box.firstElementChild);

    return () => {
      resize.disconnect();
      box.removeEventListener("scroll", direction);
    };
  }, [selected]);
  function jump(up: boolean) {
    const box = scroller.current;
    if (box) jumpToEdge(box, up);
  }
  return (
    <div
      ref={scroller}
      tabIndex={-1}
      className={cx(
        "flex min-h-11 flex-1 flex-col overflow-y-auto overscroll-contain [contain:size] print:overflow-visible print:[contain:none]",
        sticky && "scroll-pt-11",
        insetFocusRing,
      )}
    >
      <FixedGroups
        hideLastHeading={overflow && below && !back && groups.length > 1}
        sticky={sticky}
        groups={groups}
        shortcut={overflow ? (index) => sectionJump(groups, index, back, jump) : undefined}
      />
    </div>
  );
}

function sectionJump(
  groups: AppShellNavGroup[],
  index: number,
  back: boolean,
  jump: (up: boolean) => void,
) {
  const up = groups.length === 1 ? back : index === groups.length - 1;
  if (!up && index !== 0) return null;
  const destination = up ? groups[0] : groups.at(-1);
  if (!destination) return null;
  const action = jumpAction(groups, destination);
  return (
    <button
      data-section-jump=""
      aria-label={action}
      type="button"
      onClick={() => jump(up)}
      className={cx(
        "ms-auto flex min-h-11 min-w-11 max-w-[60%] cursor-pointer items-center justify-center gap-1 rounded-lg px-2 text-sm font-medium wrap-anywhere text-violet-700 hover:bg-violet-50 lg:min-h-8 print:hidden!",
        back !== up && "invisible focus:visible",
        insetFocusRing,
      )}
    >
      {up && action ? action : destination.label}
      <span className={cx("flex", up && "rotate-180")}>
        <Icon name="chevron-down" />
      </span>
    </button>
  );
}

// A single group uses the same button for both directions.
function jumpAction(groups: AppShellNavGroup[], destination: AppShellNavGroup) {
  return groups.length > 1 ? destination.scrollLabel : undefined;
}
