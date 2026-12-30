import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type FocusEvent,
  type ReactElement,
  type Ref,
} from "react";
import type { AppShellNavItem } from "./AppShellRail.js";
import { FixedLinks } from "./navGroups.js";
import { passthroughOf } from "./skeleton.js";
import { Avatar } from "./Avatar.js";
import { cx, insetFocusRing } from "./cx.js";
import { Icon } from "./Icon.js";
import type { Passthrough } from "./props.js";
import { dataAttributes, type DataAttributes } from "./link.js";

type Member = {
  /** The person's full name, also used for initials. */
  name: string;
  /** A second identifier, such as an email address. */
  identity: string;
  /** Local photo path in place of the initials. */
  src?: string;
  /** Role names shown only in the panel. */
  roles?: readonly string[];
  /** Data attributes for the visible name. */
  nameProps?: DataAttributes;
  status?: never;
};
type Visitor = {
  /** Text in place of an identity, such as Sign in or Checking account. */
  status: string;
  name?: never;
  identity?: never;
  roles?: never;
  nameProps?: never;
  src?: never;
};
type AccountProps = Passthrough &
  (Member | Visitor) & {
    /** Permitted settings links. Use text labels so the trigger can announce the selected page. */
    settings?: { label: string; items: (AppShellNavItem & { label: string })[] };
    /** The app's sign-out form, sign-in button, retry button or status. */
    action: ReactElement;
    /** Accessible name of the panel, also announced before the trigger's identity. */
    label?: string;
    /** Accessible name of the close button inside the panel. */
    closeLabel?: string;
    /** The trigger, for returning focus after sign-in. */
    ref?: Ref<HTMLButtonElement>;
  };

/**
 * The account in AppShell's sidenavFooter. Supply the full identity or a status, the
 * settings this viewer may access and the app's action. Only the row truncates text.
 */
export function AppShellAccount(props: AccountProps): ReactElement {
  const { settings, label = "Account", closeLabel = "Close account", ref } = props;
  const id = useId();
  const { panel, open, setOpen, closeOnExit } = useAccountPanel();
  return (
    <>
      <button
        aria-label={accountLabel(props)}
        {...passthroughOf(props)}
        ref={ref}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        popoverTarget={id}
        onBlur={closeOnExit}
        className={cx(
          "flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-start text-sm text-slate-900 hover:bg-slate-100",
          insetFocusRing,
          open && "bg-slate-100",
          settings?.items.some((item) => item.selected) && "bg-violet-50",
        )}
      >
        <AccountRow account={props} open={open} />
      </button>
      <div
        ref={panel}
        id={id}
        role="dialog"
        aria-label={label}
        popover="auto"
        tabIndex={-1}
        onToggle={(event) => {
          const opening = event.newState === "open";
          setOpen(opening);
          if (opening) event.currentTarget.focus();
        }}
        onBlur={closeOnExit}
        className="m-auto w-70 max-w-[calc(100vw-2rem)] overflow-visible rounded-xl bg-transparent backdrop:bg-slate-900/35 text-start text-sm whitespace-normal text-slate-900 focus-visible:outline-2 focus-visible:outline-violet-600 supports-[anchor-name:--a]:inset-auto supports-[anchor-name:--a]:m-0 supports-[anchor-name:--a]:my-2 lg:w-60 [position-area:top_span-left] lg:[position-area:top_span-right] [position-try-fallbacks:flip-inline,flip-block]"
      >
        <AccountContent {...props} panelId={id} closeLabel={closeLabel} />
      </div>
    </>
  );
}

function AccountRow({ account, open }: { account: AccountProps; open: boolean }) {
  const { name, identity, src, status, settings, nameProps, label = "Account" } = account;
  return (
    <>
      {name === undefined ? (
        <Icon name="settings" size="lg" />
      ) : (
        <Avatar name={name} src={src} aria-hidden="true" />
      )}
      <span className="min-w-0 flex-1">
        <span {...dataAttributes(nameProps ?? {})} className="block truncate font-semibold">
          {name ?? label}
        </span>
        <span className="block truncate text-sm/4 text-slate-500">{identity ?? status}</span>
      </span>
      <span className="flex flex-col items-center">
        {settings && settings.items.length > 0 && name !== undefined && <Icon name="settings" />}
        <span className={cx("flex", !open && "rotate-180")}>
          <Icon name="chevron-down" />
        </span>
      </span>
    </>
  );
}

function accountLabel({ label = "Account", status, name, identity, settings }: AccountProps) {
  const selected = settings?.items.find((item) => item.selected)?.label;
  const context = settings && selected ? `, ${settings.label}, ${selected}` : "";
  return `${label} ${status ?? `${name} ${identity}`}${context}`;
}

function useAccountPanel() {
  const panel = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  // The desktop copy remains mounted behind the drawer. A top-layer popover can outlive
  // its trigger's layout box when the viewport crosses the rail breakpoint.
  useLayoutEffect(() => {
    const element = panel.current;
    const trigger = element?.previousElementSibling;
    if (!open || !element || !trigger || typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(() => {
      if (!trigger.getClientRects().length) element.hidePopover();
    });
    observer.observe(trigger);
    return () => observer.disconnect();
  }, [open]);
  // Tabbing past the last control can take focus into the browser toolbar.
  // That blur has no related target, just like a click on text inside the panel.
  useLayoutEffect(() => {
    const element = panel.current;
    const view = element?.ownerDocument.defaultView;
    if (!open || !element || !view) return undefined;
    const dismiss = () => element.hidePopover();
    view.addEventListener("blur", dismiss);
    return () => view.removeEventListener("blur", dismiss);
  }, [open]);
  // Reverse tabbing crosses the trigger on the way out. A pointer click on that
  // same trigger must still reach the browser's native popover toggle.
  function closeOnExit({ relatedTarget: next }: FocusEvent) {
    const element = panel.current;
    if (
      open &&
      element &&
      next &&
      !element.contains(next) &&
      next !== element.previousElementSibling
    )
      element.hidePopover();
  }
  return { panel, open, setOpen, closeOnExit };
}

function AccountContent({
  panelId,
  closeLabel,
  name,
  identity,
  roles,
  settings: group,
  action,
}: Pick<AccountProps, "name" | "identity" | "roles" | "settings" | "action"> & {
  panelId: string;
  closeLabel: string;
}) {
  const settings = group?.items.length ? group : undefined;
  return (
    <div className="relative max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain rounded-xl border border-slate-300 bg-white p-3 shadow-xl">
      <button
        type="button"
        aria-label={closeLabel}
        popoverTarget={panelId}
        popoverTargetAction="hide"
        className={cx(
          "absolute end-1 top-1 flex size-11 cursor-pointer items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 lg:size-9",
          insetFocusRing,
        )}
      >
        <Icon name="close" size="lg" />
      </button>
      {name === undefined && !settings && <div className="h-9" />}
      {name !== undefined && (
        <div className="mb-3 flex flex-col gap-1 border-b border-slate-200 px-1 pb-3 wrap-anywhere">
          <strong className="min-h-8 pe-9 lg:min-h-6">{name}</strong>
          <span className="text-slate-600">{identity}</span>
          {roles?.map((role) => (
            <span key={role} className="text-slate-500">
              {role}
            </span>
          ))}
        </div>
      )}
      {settings && (
        <div
          onClick={(event) => {
            if (event.target instanceof Element && event.target.closest("a[href]"))
              event.currentTarget.closest<HTMLElement>("[popover]")?.hidePopover();
          }}
        >
          <h2
            className={cx(
              "mb-1 px-1 font-semibold text-slate-500",
              name === undefined && "min-h-8 pe-9",
            )}
          >
            {settings.label}
          </h2>
          <FixedLinks {...settings} />
        </div>
      )}
      <div className={settings ? "mt-3 border-t border-slate-200 pt-3" : undefined}>{action}</div>
    </div>
  );
}
