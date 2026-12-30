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
import { sidenavGroups } from "./AppShellGroups.js";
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
  /** Control beside a fixed group label, wrapping below it when needed. Share its state with the Menu. */
  control?: ReactNode;
  /** Text for the scroll button when this group is first or last in a short fixed rail. Defaults to its label. */
  scrollLabel?: string | undefined;
  /** Push this fixed group and the groups after it towards the footer. */
  placement?: "end" | undefined;
  /** The tool's name: the group's summary, and the name of its list of links. */
  label: string;
  /** A small logo before the name (an `<img>` or `<svg>`), grey and faded unless the group is `current`. */
  mark?: ReactNode;
  /** The tool the page belongs to: its group is open in the server's markup. */
  current?: boolean;
  /** The tool's pages, links (`href`); the current one is `selected`. */
  items: AppShellNavItem[];
};

export type ShellSidenav = {
  /** Keep groups open with `fixed`. From `lg` the rail stays 14rem wide. Below it, Menu opens a modal drawer with script.
   * @default adaptive
   */
  sidenavMode?: "adaptive" | "fixed";
  /**
   * A suite's tools and their pages, one group per tool, as a rail left of main: from `lg` an
   * `<aside>` that fits beside the page or opens over it, below `lg` in the
   * Menu (whose button then shows up to `lg`). Each adaptive group is a native `<details>`, its summary the
   * tool's `mark` and `label`; the `current` group is open in the server's markup and its
   * `selected` page is marked `aria-current`. The header keeps the brand and `controls`.
   */
  sidenav: AppShellNavGroup[];
  /**
   * The rail's landmark name.
   * @default Site
   */
  sidenavLabel?: string;
  /** Start every group open with `all` in the expanded desktop rail, including server markup. Menu and overlay keep their own defaults.
   * @default current
   */
  sidenavOpen?: "current" | "all";
  /** Above the groups in the expanded rail, overlay and Menu. Multiple copies render, so avoid fixed ids and share state. */
  sidenavHeader?: ReactNode;
  /** Below the groups and before menuControls in the Menu. Like sidenavHeader, omitted in the slim rail and rendered in multiple copies. */
  sidenavFooter?: ReactNode;
  /** Separate the inline rail from main with a vertical rule. Defaults to true in fixed mode and false in adaptive mode. Main fills at least the viewport below the header, so the page footer may fall below the fold.
   */
  sidenavDivider?: boolean;
  /** Preferred inline sidebar when space permits. Only valid with sidenav. */
  sidebarPreference?: SidebarPreference;
  /** Expand button name. Defaults to "Expand navigation". */
  sidebarExpandLabel?: string;
  /** Collapse button name. Defaults to "Collapse navigation". */
  sidebarCollapseLabel?: string;
  /** Overlay close button name. Defaults to "Close navigation" or "Close" in the fixed Menu. */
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
    sidenavDivider,
    sidebarExpandLabel = "Expand navigation",
    sidebarCollapseLabel = "Collapse navigation",
    sidebarCloseLabel = "Close navigation",
  }: { sidenavDivider: boolean | undefined } & Record<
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
  const { register, observe, sidebar, overlayOpen } = useShellConstraints(
    preference,
    !!request,
    sidenavDivider,
  );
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

export type RailSlots = { fixed: boolean } & Pick<ShellSidenav, "sidenavHeader" | "sidenavFooter">;
export type RailProps = RailSlots & {
  sidenavOpen: ShellSidenav["sidenavOpen"];
  sidenavDivider: boolean | undefined;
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
    const group = element.querySelector("details[open]:not([data-sidenav-slot] *)");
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
      {sidenavGroups(groups, label, props, { openGroup: request.group })}
    </div>
  );
}

function railContent(props: RailProps, measured: boolean, slim: boolean) {
  const { groups, label, controls, sidenavOpen } = props;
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
        : sidenavGroups(groups, label, props, { openAll: sidenavOpen === "all" })}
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
        props.sidenavDivider && "lg:box-content lg:pe-4",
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
