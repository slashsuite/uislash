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
        {sidenavHeader && (
          <div className="mb-2 shrink-0 [&:has(~div_[data-account-panel]:popover-open)]:opacity-60">
            {sidenavHeader}
          </div>
        )}
        <ScrollingGroups groups={groups} footer={sidenavFooter} />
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

// A responsive footer can get shorter beside the shortcut. Measure its full-width
// height before deciding whether to show the shortcut, then restore the row before paint.
function footerHeight(slot: HTMLDivElement | null) {
  if (!slot) return 0;
  if (!slot.previousElementSibling) return slot.offsetHeight;
  slot.style.flexBasis = "100%";
  const height = slot.offsetHeight;
  slot.style.removeProperty("flex-basis");
  return height;
}

function syncHistoryFocus(box: HTMLElement, current: HTMLElement | null) {
  // History can select a different page while focus is still on the previous page link.
  if (
    box.contains(box.ownerDocument.activeElement) &&
    box.ownerDocument.activeElement?.closest("[data-fixed-pages]")
  )
    current?.focus({ preventScroll: true });
}

function observeSizes(observer: ResizeObserver, ...elements: (Element | null)[]) {
  for (const element of elements) if (element) observer.observe(element);
}

function ScrollingGroups({ groups, footer }: { groups: AppShellNavGroup[]; footer: ReactNode }) {
  const slot = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const [overflow, setOverflow] = useState(false);
  const [back, setBack] = useState(false);
  const hasFooter = !!footer;
  const selected = groups.flatMap((group) => group.items).find((item) => item.selected)?.href;
  useLayoutEffect(() => {
    const box = scroller.current;
    const area = box?.parentElement;
    if (!box || !area) return undefined;
    const current =
      selected === undefined
        ? null
        : box.querySelector<HTMLElement>('[data-fixed-pages] [aria-current="page"]');
    syncHistoryFocus(box, current);
    reveal(box, current);
    if (typeof ResizeObserver === "undefined") return undefined;
    const direction = () => setBack(box.scrollTop > (box.scrollHeight - box.clientHeight) / 2);
    box.addEventListener("scroll", direction, { passive: true });
    const resize = new ResizeObserver(() => {
      // Compare with the space the list has without the shortcuts so they cannot keep themselves visible.
      setOverflow(box.scrollHeight > area.clientHeight - footerHeight(slot.current) + 1);
      direction();
      const focus = box.ownerDocument.activeElement;
      reveal(box, box.contains(focus) ? focus : current);
    });
    observeSizes(resize, area, box, hasFooter ? slot.current : null, box.firstElementChild);

    return () => {
      resize.disconnect();
      box.removeEventListener("scroll", direction);
    };
  }, [selected, hasFooter]);
  function jump() {
    const box = scroller.current;
    if (box) jumpToEdge(box, back);
  }
  return (
    <div className="flex min-h-37 flex-1 flex-col overflow-y-auto print:overflow-visible">
      <div
        ref={scroller}
        tabIndex={-1}
        className={cx(
          "flex min-h-11 flex-1 flex-col overflow-y-auto overscroll-contain [contain:size] print:overflow-visible print:[contain:none] [&:has(~div_[data-account-panel]:popover-open)]:opacity-60",
          insetFocusRing,
        )}
      >
        <FixedGroups groups={groups} />
      </div>
      <div className="flex shrink-0 flex-wrap items-center empty:hidden">
        {overflow && <ScrollShortcut groups={groups} back={back} jump={jump} />}
        {footer && (
          <div
            ref={slot}
            className="grid min-h-14 min-w-0 min-[22rem]:max-lg:[button+&]:justify-items-end max-h-[40dvh] flex-[1_1_12rem] grid-cols-1 items-center justify-items-start overflow-y-auto border-t border-slate-200 p-1 wrap-anywhere print:max-h-none"
          >
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

function ScrollShortcut({
  groups,
  back,
  jump,
}: {
  groups: AppShellNavGroup[];
  back: boolean;
  jump: () => void;
}) {
  const linked = groups.filter((group) => group.items.length);
  const first = linked[0];
  const last = linked.at(-1);
  if (!first || !last) return null;
  const destination = back ? first : last;
  return (
    <button
      aria-label={destination.scrollLabel}
      type="button"
      onClick={jump}
      className={cx(
        "flex min-h-11 max-w-full flex-auto cursor-pointer items-center justify-start gap-1 self-stretch border-t border-slate-200 px-2 text-sm font-semibold wrap-anywhere text-slate-600 hover:bg-slate-100 hover:text-violet-700 lg:min-h-9 print:hidden!",
        insetFocusRing,
      )}
    >
      <span className={cx("flex", back && "rotate-180")}>
        <Icon name="chevron-down" />
      </span>
      {scrollLabels(first, last, back)}
    </button>
  );
}

// Both translations size the same cell so a direction change never resizes the list.
function scrollLabels(first: AppShellNavGroup, last: AppShellNavGroup, back: boolean) {
  return (
    <span className="grid">
      <span className={cx("col-start-1 row-start-1 self-center", !back && "invisible")}>
        {first.label}
      </span>
      <span className={cx("col-start-1 row-start-1 self-center", back && "invisible")}>
        {last.label}
      </span>
    </span>
  );
}
