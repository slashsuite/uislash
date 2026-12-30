import {
  createContext,
  type ReactElement,
  type ReactNode,
  type RefObject,
  useEffect,
  useState,
  useMemo,
  useRef,
} from "react";
import { useBackdropClose, useModal } from "./modal.js";
import { ContainerFrame } from "./Container.js";
import { cx, focusRing } from "./cx.js";
import { TOUCH_TARGET } from "./target.js";

/**
 * Where the header leaves menu mode: `md`, or `lg` for a shell with a `sidenav`, whose groups are
 * in the Menu until the rail shows. Each step's classes are written out whole, so Tailwind sees them.
 */
export type MenuStep = "md" | "lg";

const STEP: Record<
  MenuStep,
  { wide: string; hidden: string; contents: string; controlsRow: string }
> = {
  md: {
    wide: "(width >= 48rem)",
    hidden: "md:hidden",
    contents: "md:contents",
    controlsRow: "md:shrink-0 md:flex-nowrap md:*:shrink-0 md:[&>.w-full]:w-auto md:ml-auto",
  },
  lg: {
    wide: "(width >= 64rem)",
    hidden: "lg:hidden",
    contents: "lg:contents",
    controlsRow: "lg:shrink-0 lg:flex-nowrap lg:*:shrink-0 lg:[&>.w-full]:w-auto lg:ml-auto",
  },
};

/** The class that hides a part of the menu from `step`, for the header's own row end. */
export const stepHidden = (step: MenuStep): string => STEP[step].hidden;

const ICON = {
  viewBox: "0 0 20 20",
  width: 16,
  height: 16,
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
  className: "shrink-0 text-slate-500",
} as const;

/**
 * The header's Menu button: a native `popovertarget` for the panel, so it opens and closes by
 * pointer, Enter and Space and is announced with its expanded state, with no script (a page that
 * never hydrates still has its menu). Shown below `md` (`lg` with a `sidenav`), and from it while
 * the nav is `folded`.
 * Its icon follows the panel (`:popover-open`, its own and no other popover's) through the header's
 * `group/shell`.
 */
export function AppShellMenuButton({
  label,
  panelId,
  folded,
  step = "md",
}: {
  label: string;
  panelId: string;
  folded: boolean;
  step?: MenuStep;
}): ReactElement {
  return (
    <button
      type="button"
      popoverTarget={panelId}
      className={cx(
        "flex shrink-0 cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 select-none hover:bg-slate-50",
        focusRing,
        TOUCH_TARGET,
        !folded && STEP[step].hidden,
      )}
    >
      <svg
        {...ICON}
        className={cx(ICON.className, "group-has-[[data-shell-menu]:popover-open]/shell:hidden")}
      >
        <path d="M3 5.5h14M3 10h14M3 14.5h14" />
      </svg>
      <svg
        {...ICON}
        className={cx(
          ICON.className,
          "hidden group-has-[[data-shell-menu]:popover-open]/shell:block",
        )}
      >
        <path d="M5 5l10 10M15 5L5 15" />
      </svg>
      {label}
    </button>
  );
}

// Menu mode: the browser's popover, in the top layer, hung under the sticky header across the
// screen. The UA box (inset 0, auto margins, fit-content, its border and padding, Canvas colours)
// is replaced; the ink is the shell's.
const PANEL_MENU =
  "fixed inset-x-0 top-(--app-header) bottom-auto m-0 h-auto max-h-[calc(100dvh-var(--app-header))] w-auto max-w-none overflow-y-auto overscroll-contain border-x-0 border-y border-slate-200 bg-white p-0 text-inherit shadow-lg";

// In the Menu a tab row (`Tabs` of links is a `nav`, of buttons a `tablist`) wraps rather than
// scrolling sideways, so every link shows in the panel.
const WRAP =
  "[&_nav]:flex-wrap [&_nav]:gap-y-1 [&_[role=tablist]]:flex-wrap [&_[role=tablist]]:gap-y-1";

/** Close the panel if it is open; one that is not shown, or a browser with no popover API, does nothing. */
function hide(panel: HTMLElement | null): void {
  if (panel && "hidePopover" in panel) panel.hidePopover();
}

/**
 * Unfolding puts the panel back in the row, so it must not stay open in the top layer: close it when
 * the header is in row mode and the screen is from `md`. Hiding a popover that is not shown does
 * nothing.
 */
function useCloseInRowMode(
  panel: RefObject<HTMLElement | null>,
  rowMode: boolean,
  step: MenuStep,
): void {
  useEffect(() => {
    const el = panel.current;
    // jsdom (a consumer's own tests) has neither the popover API nor matchMedia.
    if (!rowMode || !el || !("hidePopover" in el) || typeof window.matchMedia !== "function") {
      return undefined;
    }
    const wide = window.matchMedia(STEP[step].wide);
    const close = () => {
      if (wide.matches) hide(el);
    };
    close();
    wide.addEventListener("change", close);
    return () => wide.removeEventListener("change", close);
  }, [panel, rowMode, step]);
}

/**
 * The panel's `menuControls`: a wrapping row in the Menu; in row mode at the row's end, kept whole.
 */
function PanelControls({
  rowMode,
  step,
  subnavInRow,
  children,
}: {
  rowMode: boolean;
  step: MenuStep;
  subnavInRow: boolean;
  children: ReactNode;
}): ReactElement {
  return (
    <div
      className={cx(
        "flex flex-wrap items-center gap-2",
        rowMode &&
          cx(
            STEP[step].controlsRow,
            // The row step, 90rem = 1440px, written out whole so Tailwind sees it.
            subnavInRow && "min-[90rem]:ml-0",
          ),
      )}
    >
      {children}
    </div>
  );
}

/**
 * The one home of AppShell's `nav` and `menuControls`, and the phone's copy of the `subnav`: the nav
 * and `menuControls` are rendered once, here, so a field keeps its state, ids stay unique and a
 * screen reader meets the nav once. It is a `popover="auto"` panel the Menu button targets, so it
 * light-dismisses on a click outside and on Escape, and hands the focus back to the button, all the
 * browser's.
 *
 * In row mode (from `md`, nav not `folded`) the panel draws no box of its own (`display: contents`,
 * over the UA's `display: none`): its parts are the header row's items, the nav after the brand and
 * `menuControls` pushed to the row's end, before `controls`, in the order they are in the markup, so
 * the focus moves as the eye does. The subnav copy is `display: none` there (the header draws the
 * subnav's own row or its place in the row, `display: none` below `md`), so a screen reader meets
 * one subnav at any width.
 * In menu mode (below `md`, or `folded`) it is the dropdown: the nav, the subnav below `md`, then
 * `menuControls`. Script closes it when a link in it is followed (for a router that does not reload)
 * and when the header leaves menu mode while it is open.
 */
export function AppShellMenuPanel({
  fixed,
  id,
  controls,
  nav,
  subnav,
  folded,
  subnavInRow,
  sidenav,
  step,
}: {
  fixed: boolean;
  id: string;
  /** AppShell's `menuControls`: last in the panel in menu mode, at the row's end otherwise. */
  controls: ReactNode;
  nav: ReactNode;
  /** The subnav's phone copy; from `md` the header draws its own row. */
  subnav: ReactNode;
  /** From `md` the header is in menu mode too: the nav did not fit the row. */
  folded: boolean;
  /**
   * In row mode `controls` take the push to the row's end. With the subnav in the row they push
   * only up to the row step (90rem = 1440px): from it they follow the nav, and the subnav them.
   */
  subnavInRow: boolean;
  /** AppShell's `sidenav` groups, the Menu's copy: shown below `lg`, where the rail is not. */
  sidenav?: ReactNode;
  /** Where the panel leaves menu mode (`lg` with a `sidenav`). */
  step: MenuStep;
}): ReactElement | null {
  const panel = useRef<HTMLDivElement>(null);
  const rowMode = !folded;
  const { contents } = STEP[step];
  useCloseInRowMode(panel, rowMode, step);
  if (fixed) return controls ? <FixedControls controls={controls} /> : null;

  return (
    <div
      ref={panel}
      id={id}
      popover="auto"
      data-shell-menu=""
      className={cx(PANEL_MENU, rowMode && contents)}
      onClick={(event) => {
        if (event.target instanceof Element && event.target.closest("a[href]")) hide(panel.current);
      }}
    >
      <ContainerFrame className={cx("flex flex-col gap-3 py-3", rowMode && contents)}>
        {nav && (
          <div
            // From `md` the nav is a row item of its own (the row's `*:shrink-0` does not reach through
            // `contents`): it keeps its full width, so a nav too wide overflows the row and folds.
            // In the Menu its tab rows wrap, so no link is left past the panel's edge.
            className={cx(
              "flex flex-col gap-3",
              WRAP,
              rowMode &&
                "md:shrink-0 md:flex-row md:items-center md:gap-4 md:*:shrink-0 md:[&_nav]:flex-nowrap md:[&_[role=tablist]]:flex-nowrap",
            )}
          >
            {nav}
          </div>
        )}
        {subnav && <div className={cx("flex flex-col gap-3 md:hidden", WRAP)}>{subnav}</div>}
        {sidenav && <div className="lg:hidden">{sidenav}</div>}
        {controls && (
          <PanelControls rowMode={rowMode} step={step} subnavInRow={subnavInRow}>
            {controls}
          </PanelControls>
        )}
      </ContainerFrame>
    </div>
  );
}

export const FixedMenuClose = createContext<ReactNode>(null);

type FixedMenuProps = {
  label: string;
  closeLabel: string | undefined;
  controls: ReactNode;
  children: ReactNode;
};
export function FixedMenu(props: FixedMenuProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        className={cx(
          "flex min-h-11 min-w-11 cursor-pointer items-center gap-2 rounded-lg border border-slate-300 px-3 max-[22rem]:px-2 max-[22rem]:[&>svg]:hidden text-sm font-medium text-slate-900 lg:hidden",
          focusRing,
        )}
        onClick={() => setOpen(true)}
      >
        <svg {...ICON}>
          <path d="M3 5.5h14M3 10h14M3 14.5h14" />
        </svg>
        {props.label}
      </button>
      {open && <MenuDialog {...props} dismiss={() => setOpen(false)} />}
    </>
  );
}
function MenuDialog({
  label,
  closeLabel,
  children,
  controls,
  dismiss,
}: FixedMenuProps & { dismiss: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const onClose = useModal(dialog, dismiss, closeButton);
  const closeControl = useMemo(
    () => (
      <button
        ref={closeButton}
        type="button"
        className={cx("min-w-11 cursor-pointer rounded-lg px-2 text-sm font-semibold", focusRing)}
        onClick={() => dialog.current?.close()}
      >
        {closeLabel ?? "Close"}
      </button>
    ),
    [closeLabel],
  );
  const backdrop = useBackdropClose(dialog);
  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const wide = window.matchMedia(STEP.lg.wide);
    const close = () => {
      if (wide.matches) dialog.current?.close();
    };
    close();
    wide.addEventListener("change", close);
    return () => wide.removeEventListener("change", close);
  }, []);
  return (
    <dialog
      ref={dialog}
      {...backdrop}
      onClose={onClose}
      aria-label={label}
      className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-80 max-w-[92vw] overflow-hidden border-l border-slate-200 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-900/35 print:hidden!"
    >
      <div
        className="flex h-full flex-col gap-2 overflow-y-auto pt-[max(0.5rem,env(safe-area-inset-top))] pr-[max(1rem,env(safe-area-inset-right))] pb-[max(0.5rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] whitespace-normal [&_a]:min-h-11 [&_button]:min-h-11 [&_select]:min-h-11"
        onClick={(event) => {
          if (event.target instanceof Element && event.target.closest("a[href]"))
            dialog.current?.close();
        }}
      >
        <FixedMenuClose value={closeControl}>{children}</FixedMenuClose>
        {controls}
      </div>
    </dialog>
  );
}

function FixedControls({ controls }: { controls: ReactNode }) {
  const [wide, setWide] = useState(true);
  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const media = window.matchMedia(STEP.lg.wide);
    const sync = () => setWide(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);
  return wide ? <div className="ms-auto hidden items-center gap-2 lg:flex">{controls}</div> : null;
}
