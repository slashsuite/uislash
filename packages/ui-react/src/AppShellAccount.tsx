import { useId, useLayoutEffect, useRef, useState, type ReactElement, type Ref } from "react";
import { Avatar } from "./Avatar.js";
import { cx, insetFocusRing } from "./cx.js";
import { Icon } from "./Icon.js";
import type { Passthrough } from "./props.js";
import { dataAttributes, type DataAttributes } from "./link.js";

type AccountProps = Passthrough & {
  /** The person's full name, also used for initials. */
  name: string;
  /** A second identifier, such as an email address. */
  identity: string;
  /** Local photo path in place of the initials. */
  src?: string;
  /** Role names shown only in the panel. */
  roles?: readonly string[];
  /** The app's sign-out button or form. */
  action: ReactElement;
  /** Accessible name of the panel, also announced before the trigger's identity. */
  label?: string;
  /** The trigger, for returning focus after sign-in. */
  ref?: Ref<HTMLButtonElement>;
  /** Data attributes that identify the visible name, separate from the trigger. */
  nameProps?: DataAttributes;
};

/**
 * The signed-in account in AppShell's sidenavFooter. The row shows two short lines and the
 * panel wraps the full identity. Supply the sign-out button or form. `nameProps` marks
 * the visible name only, even when the panel is open.
 */
export function AppShellAccount({
  name,
  identity,
  src,
  roles,
  action,
  label = "Account",
  ref,
  nameProps,
  ...rest
}: AccountProps): ReactElement {
  const id = useId();
  const { panel, open, setOpen } = useAccountPanel();
  return (
    <>
      <button
        aria-label={`${label} ${name} ${identity}`}
        {...rest}
        ref={ref}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        popoverTarget={id}
        className={cx(
          "flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-start text-sm text-slate-900 hover:bg-slate-100",
          insetFocusRing,
          open && "bg-slate-100",
        )}
      >
        <Avatar name={name} src={src} aria-hidden="true" />
        <span className="min-w-0 flex-1">
          <span {...dataAttributes(nameProps ?? {})} className="block truncate font-semibold">
            {name}
          </span>
          {compactIdentity(identity)}
        </span>
        <span className={cx("flex", !open && "rotate-180")}>
          <Icon name="chevron-down" />
        </span>
      </button>
      <div
        ref={panel}
        id={id}
        role="dialog"
        aria-label={label}
        data-account-panel=""
        popover="auto"
        tabIndex={-1}
        onToggle={(event) => {
          const opening = event.newState === "open";
          setOpen(opening);
          if (opening) event.currentTarget.focus();
        }}
        onBlur={(event) => {
          const next = event.relatedTarget;
          if (
            next &&
            !event.currentTarget.contains(next) &&
            next !== event.currentTarget.previousElementSibling
          )
            event.currentTarget.hidePopover();
        }}
        className="m-auto w-70 max-w-[calc(100vw-2rem)] overflow-visible rounded-xl bg-transparent text-start text-sm whitespace-normal text-slate-900 focus-visible:outline-2 focus-visible:outline-violet-600 supports-[anchor-name:--a]:inset-auto supports-[anchor-name:--a]:m-0 supports-[anchor-name:--a]:my-2 lg:w-50 [position-area:top_span-left] lg:[position-area:top_span-right] [position-try-fallbacks:flip-inline,flip-block]"
      >
        {panelContents(name, identity, roles, action)}
      </div>
    </>
  );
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
  return { panel, open, setOpen };
}

// Preserve the domain at the end of a long address. Isolate the text so the
// direction of the ellipsis does not rearrange the address itself.
function compactIdentity(identity: string) {
  return (
    <span
      className="block truncate text-left text-sm/4 text-slate-500"
      dir={identity.includes("@") ? "rtl" : undefined}
    >
      <bdi>{identity}</bdi>
    </span>
  );
}

function panelContents(
  name: string,
  identity: string,
  roles: readonly string[] | undefined,
  action: ReactElement,
) {
  return (
    <>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-full h-8 bg-neutral-50 [mask-image:linear-gradient(transparent,black_85%)]"
      >
        <span className="block h-full bg-white lg:hidden" />
      </span>
      <div className="relative max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain rounded-xl border border-slate-300 bg-slate-50 p-4 shadow-xl lg:p-3">
        <div className="flex flex-col gap-1 wrap-anywhere">
          <strong>{name}</strong>
          <span className="text-slate-600">{identity}</span>
          {roles?.map((role) => (
            <span key={role} className="text-slate-500">
              {role}
            </span>
          ))}
        </div>
        <div className="mt-3 border-t border-slate-200 pt-3">{action}</div>
      </div>
    </>
  );
}
