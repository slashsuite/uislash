import type { SidebarPreference } from "./sidebarPolicy.js";
import { type ReactElement, type ReactNode, useId, useState, useLayoutEffect, useRef } from "react";
import { Icon } from "./Icon.js";
import { useTooltip } from "./Tooltip.js";
import {
  EXPANDED_WIDTH,
  RAIL_WIDTH,
  useShellConstraints,
  useSidebarMode,
} from "./layoutConstraints.js";
import { cx, focusRing } from "./cx.js";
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

/** A page link. An icon-only link needs a text label for its accessible name. */
export type AppShellNavItem = SwitchLink &
  (
    | { iconOnly?: false; icon?: ReactElement }
    | { iconOnly: true; label: string; icon: ReactElement }
  );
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
  items: AppShellNavItem[];
};

/** The groups, collapsible, the current one open: drawn in the rail from `lg` and in the Menu below it. */
function sidenavGroups(
  groups: AppShellNavGroup[],
  label: string,
  openGroup?: string,
): ReactElement {
  const navGroups: NavGroup[] = groups.map(({ label: title, mark, current, items }) => ({
    title,
    open: openGroup === undefined ? current : title === openGroup,
    mark,
    current,
    items,
  }));
  return <NavGroups collapsible groups={navGroups} label={label} />;
}

/** The Menu's copy of the groups: named `label` like the rail, with an id of its own. */
function SidenavMenu({ groups, label }: Pick<RailProps, "groups" | "label">): ReactElement {
  return (
    <div role="group" id={`${useId()}-sidenav-menu`} aria-label={label}>
      {sidenavGroups(groups, label)}
    </div>
  );
}

/** The Menu's copy of the groups (none without a `sidenav`, or with an empty one). */
export function sidenavMenu(groups: AppShellNavGroup[] | undefined, label: string): ReactNode {
  return groups?.length ? <SidenavMenu groups={groups} label={label} /> : undefined;
}

export type ShellSidenav = {
  /**
   * A suite's tools and their pages, one group per tool, as a rail left of main: from `lg` an
   * `<aside>` that fits beside the page or opens over it, below `lg` in the
   * Menu (whose button then shows up to `lg`). Each group is a native `<details>`, its summary the
   * tool's `mark` and `label`; the `current` group is open in the server's markup and its
   * `selected` page is marked `aria-current`. The header keeps the brand and `controls`.
   */
  sidenav: AppShellNavGroup[];
  /**
   * The rail's landmark name.
   * @default Site
   */
  sidenavLabel?: string;
  /** Preferred inline sidebar when space permits. Only valid with sidenav. */
  sidebarPreference?: SidebarPreference;
  /** Expand button name. Defaults to "Expand navigation". */
  sidebarExpandLabel?: string;
  /** Collapse button name. Defaults to "Collapse navigation". */
  sidebarCollapseLabel?: string;
  /** Overlay close button name. Defaults to "Close navigation". */
  sidebarCloseLabel?: string;
  /** Called when the user changes the preferred inline sidebar. */
  onSidebarPreferenceChange?: (preference: SidebarPreference) => void;
  nav?: undefined;
  subnav?: undefined;
  subnavPlacement?: undefined;
};

type SidebarRequest = { opener: HTMLButtonElement; group?: string };
export type SidebarControls = {
  toggle: React.RefObject<HTMLButtonElement | null>;
  expandLabel: string;
  collapseLabel: string;
  closeLabel: string;
  request: SidebarRequest | undefined;
  open: (request: SidebarRequest) => void;
  close: () => void;
  expand: (opener: HTMLButtonElement) => void;
  collapse: () => void;
};

export function useShellSidebar(
  hasGroups: boolean,
  sidebarPreference: SidebarPreference,
  onSidebarPreferenceChange: ShellSidenav["onSidebarPreferenceChange"],
  {
    sidebarExpandLabel = "Expand navigation",
    sidebarCollapseLabel = "Collapse navigation",
    sidebarCloseLabel = "Close navigation",
  }: Record<
    "sidebarExpandLabel" | "sidebarCloseLabel" | "sidebarCollapseLabel",
    string | undefined
  >,
) {
  const [initial, setInitial] = useState(sidebarPreference);
  const [preference, setPreference] = useState(sidebarPreference);
  const [request, setRequest] = useState<SidebarRequest>();
  if (initial !== sidebarPreference) {
    setInitial(sidebarPreference);
    setPreference(sidebarPreference);
  }
  const { register, observe, sidebar, overlayOpen } = useShellConstraints(preference, !!request);
  if (request && (!overlayOpen || !hasGroups)) setRequest(undefined);
  function prefer(next: SidebarPreference) {
    if (next === preference) return;
    setPreference(next);
    onSidebarPreferenceChange?.(next);
  }
  const toggle = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);
  useLayoutEffect(() => {
    // Automatic expansion removes the popover before it can emit a closing toggle.
    const doc = toggle.current?.ownerDocument;
    if (wasOpen.current && sidebar === "expanded" && doc?.activeElement === doc?.body) {
      toggle.current?.focus();
    }
    wasOpen.current = overlayOpen;
  }, [overlayOpen, sidebar]);
  const sidebarControls: SidebarControls = {
    toggle,
    expandLabel: sidebarExpandLabel,
    collapseLabel: sidebarCollapseLabel,
    closeLabel: sidebarCloseLabel,
    request,
    open: setRequest,
    close: () => setRequest(undefined),
    collapse: () => prefer("rail"),
    expand(opener) {
      prefer("expanded");
      // The next policy result discards the request if the full rail fits.
      setRequest({ opener });
    },
  };
  const sidebarButton = sidebar === "overlay" && (
    <SidebarButton
      ref={toggle}
      label={sidebarExpandLabel}
      icon="chevron-right"
      action={(opener) => setRequest({ opener })}
    />
  );
  return { register, observe, sidebar, sidebarControls, sidebarButton };
}

const BUTTON =
  "size-10 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-900 hover:bg-slate-100";

function SidebarButton(props: {
  label: string;
  ref?: SidebarControls["toggle"];
  icon: "chevron-left" | "chevron-right" | "close";
  action: (opener: HTMLButtonElement) => void;
}) {
  const { ref, label, icon, action } = props;
  return (
    <button
      type="button"
      ref={ref}
      className={cx("hidden lg:flex", BUTTON, focusRing)}
      aria-label={label}
      onClick={(event) => action(event.currentTarget)}
    >
      <Icon name={icon} size="md" />
    </button>
  );
}

function GroupButton({ group, open }: { group: AppShellNavGroup; open: SidebarControls["open"] }) {
  const { props, tooltip } = useTooltip<HTMLButtonElement>(group.label, { describes: false }, {});
  return (
    <>
      <button
        {...props}
        type="button"
        aria-label={group.label}
        aria-current={group.current || undefined}
        className={cx(
          BUTTON,
          focusRing,
          "flex font-semibold",
          group.current && "bg-slate-100 ring-2 ring-current",
        )}
        onClick={(event) => open({ opener: event.currentTarget, group: group.label })}
      >
        <span
          aria-hidden="true"
          className="flex size-5 items-center justify-center [&>img]:size-full [&>svg]:size-full"
        >
          {group.mark ?? group.label[0]}
        </span>
      </button>
      {tooltip}
    </>
  );
}

type RailProps = {
  groups: AppShellNavGroup[];
  label: string;
  hideChromeInPrint: boolean;
  controls: SidebarControls;
};

function SidebarOverlay(props: RailProps & { request: SidebarRequest }) {
  const { groups, label, controls, request } = props;
  const panel = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const element = panel.current;
    if (!element) return;
    element.showPopover();
    const group = element.querySelector("details[open]");
    const target =
      group?.querySelector<HTMLElement>("a[aria-current]") ??
      group?.querySelector<HTMLElement>("a[href]") ??
      element;
    target.focus();
  }, []);
  function restoreFocus() {
    // Resizing can replace a group button with the header toggle, or vice versa.
    const trigger = request.opener.isConnected ? request.opener : controls.toggle.current;
    trigger?.focus();
  }
  function close() {
    panel.current?.hidePopover();
    controls.close();
    restoreFocus();
  }
  return (
    <div
      role="dialog"
      ref={panel}
      aria-label={label}
      popover="auto"
      tabIndex={-1}
      className="fixed inset-y-0 right-auto left-0 m-0 h-dvh w-64 overflow-y-auto overscroll-contain border-0 bg-white p-4 text-inherit shadow-lg max-lg:hidden print:hidden!"
      onToggle={(event) => {
        if (event.newState === "closed") {
          controls.close();
          const { activeElement, body } = event.currentTarget.ownerDocument;
          // A light dismiss can already have moved focus to another control.
          if (activeElement === body || event.currentTarget.contains(activeElement)) restoreFocus();
        }
      }}
      onClick={(event) => {
        if (event.target instanceof Element && event.target.closest("a[href]")) close();
      }}
    >
      <SidebarButton label={controls.closeLabel} icon="close" action={close} />
      {sidenavGroups(groups, label, request.group)}
    </div>
  );
}

function railContent({ groups, label, controls }: RailProps, measured: boolean, slim: boolean) {
  return (
    <>
      {measured && (
        <SidebarButton
          ref={controls.toggle}
          label={slim ? controls.expandLabel : controls.collapseLabel}
          icon={slim ? "chevron-right" : "chevron-left"}
          action={slim ? controls.expand : controls.collapse}
        />
      )}
      {slim
        ? groups.map((group) => (
            <GroupButton key={group.label} group={group} open={controls.open} />
          ))
        : sidenavGroups(groups, label)}
    </>
  );
}

const railWidths = { [RAIL_WIDTH]: "lg:w-16", [EXPANDED_WIDTH]: "lg:w-56" };

export function AppShellRail(props: RailProps): ReactElement | null {
  const { label, hideChromeInPrint, controls } = props;
  const [scroller, setScroller] = useState<HTMLElement | null>(null);
  useScrollEdges(scroller, "y");
  const id = useId();
  const { mode, measured } = useSidebarMode();
  const slim = measured && mode === "rail";
  const overlay = controls.request && (
    <SidebarOverlay key={controls.request.group} {...props} request={controls.request} />
  );
  const rail = (
    <aside
      id={`${id}-sidenav-rail`}
      aria-label={label}
      className={cx(
        "hidden shrink-0 lg:block",
        railWidths[slim ? RAIL_WIDTH : EXPANDED_WIDTH],
        STICKY_ASIDE_LG,
        hideChromeInPrint && "print:hidden!",
      )}
    >
      <div ref={setScroller} className={cx(STICKY_SCROLL_LG, STICKY_BAR_LG, STICKY_FADE_LG)}>
        <div className={cx("py-8", STICKY_INK_LG, slim && "flex flex-col items-center gap-2")}>
          {railContent(props, measured, slim)}
        </div>
      </div>
    </aside>
  );

  return (
    <>
      {(!measured || mode !== "overlay") && rail}
      {overlay}
    </>
  );
}
