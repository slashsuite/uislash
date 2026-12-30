import { type ReactElement, type ReactNode, useCallback, useId, useState } from "react";
import {
  FixedMenu,
  AppShellMenuButton,
  AppShellMenuPanel,
  type MenuStep,
  stepHidden,
} from "./AppShellMenu.js";
import { ContainerFrame } from "./Container.js";
import { cx } from "./cx.js";
import { useScrollEdges } from "./scrollEdges.js";

// One fixed-height row that never wraps; its children keep their width. From `md` it scrolls sideways
// if it must; below `md` nothing in the header scrolls (the nav is in the menu), so it only clips.
const ROW = "items-center gap-4 overflow-x-clip whitespace-nowrap md:overflow-x-auto *:shrink-0";

// From `md`, while a row has more to scroll to on a side, that edge fades out (a mask, so it follows
// any theme). `ScrollRow` sets `data-more-start` / `data-more-end` (and `data-more` for either); a
// row that fits has none and is untouched. The gradient runs from the inline start, so it flips
// right to left. While the keyboard's focus is in the row (`focus-visible`) the mask is off, so a
// focus ring at a faded edge stays whole. Below `md` there is no mask, which would clip the menu.
const FADE =
  "[--fade-dir:to_right] rtl:[--fade-dir:to_left] md:data-more-start:[--fade-start:2rem] md:data-more-end:[--fade-end:2rem] md:data-more:[mask-image:linear-gradient(var(--fade-dir),transparent,#000_var(--fade-start,0px),#000_calc(100%_-_var(--fade-end,0px)),transparent)] md:data-more:has-focus-visible:[mask-image:none]";

/** A row in a Container, with the fade on whichever side still has content to scroll to. `onRow` is also handed the row. */
function ScrollRow({
  className,
  wide,
  onRow,
  children,
}: {
  className: string;
  wide: boolean;
  onRow?: ((row: HTMLElement | null) => void) | undefined;
  children: ReactNode;
}) {
  const [row, setRow] = useState<HTMLElement | null>(null);
  useScrollEdges(row, "x");
  const attach = useCallback(
    (element: HTMLElement | null) => {
      setRow(element);
      onRow?.(element);
    },
    [onRow],
  );
  return (
    <ContainerFrame ref={attach} wide={wide} className={cx(ROW, FADE, className)}>
      {children}
    </ContainerFrame>
  );
}

/**
 * The row's end: `controls`, then the Menu button (`children`). Below `md` this wrapper may shrink
 * (the row's `*:shrink-0` is overridden), so a crowded `controls` clips inside its own box and the
 * button stays on screen; from `md` it keeps its width and the row scrolls.
 */
function HeaderEnd({
  fixed,
  controls,
  folded,
  menuControls,
  subnavInRow,
  step,
  children,
}: {
  fixed: boolean;
  controls: ReactNode;
  folded: boolean;
  /** Whether `menuControls` are given: from `md` they take the push to the end, and this follows them. */
  menuControls: boolean;
  /** With the subnav in the row they push only up to the row step; from it this takes the push back. */
  subnavInRow: boolean;
  /** Where the Menu button hides: `lg` with a `sidenav`. */
  step: MenuStep;
  children: ReactNode;
}): ReactElement {
  return (
    <div
      className={cx(
        "ml-auto flex min-w-0 items-center gap-2 max-md:shrink!",
        menuControls && !folded && (step === "lg" ? "lg:ml-0" : "md:ml-0"),
        // The row step, 90rem = 1440px (as in `subnavParts`).
        menuControls && !folded && subnavInRow && "min-[90rem]:ml-auto",
        !controls && !folded && stepHidden(step),
      )}
    >
      {controls && (
        // Clips below `md` only, with 4px of room each side so a focus outline is not cut.
        <div className={controlsClass(fixed)}>{controls}</div>
      )}
      {children}
    </div>
  );
}

/**
 * Where the subnav goes from `md` (below it the subnav is in the Menu). Placed below, it is a second
 * row, outside the first row's fade. Placed in the row (`inRow`), it is in the row only from the row
 * step, 90rem = 1440px: there it follows the menu panel, behind a divider as tall as the row when there
 * is a nav, and the panel's `menuControls` give up the push to the row's end so the subnav sits
 * beside the nav. From `md` to the row step it is the second row, as placed below. The step is CSS
 * alone, so a page that never hydrates shows every control from `md` (no CSS can measure the row).
 * Each copy is `display: none` where it does not show, so a screen reader meets one. The subnav never
 * folds: a row still too wide scrolls sideways with the fade.
 */
function subnavParts(
  subnav: ReactNode,
  inRow: boolean,
  divider: boolean,
  wide: boolean,
): { row: ReactNode; below: ReactNode } {
  if (!subnav) return { row: null, below: null };
  // Written out whole, never built from a constant, so Tailwind sees each class.
  return {
    row: inRow && (
      <div className="hidden items-center gap-4 self-stretch min-[90rem]:flex">
        {divider && <span aria-hidden="true" className="self-stretch border-l border-slate-200" />}
        {subnav}
      </div>
    ),
    below: (
      <ScrollRow
        className={inRow ? "hidden h-12 md:flex min-[90rem]:hidden" : "hidden h-12 md:flex"}
        wide={wide}
      >
        {subnav}
      </ScrollRow>
    ),
  };
}

function headerRow(fixed: boolean) {
  return cx("flex h-14", fixed && "max-sm:gap-1!");
}

// Keep a compact switch face while the transparent edges of each button remain tappable.
function controlsClass(fixed: boolean) {
  return cx(
    "flex min-w-0 items-center gap-2 *:shrink-0 max-md:-mx-1 max-md:overflow-x-clip max-md:px-1 [&>.w-full]:w-auto",
    fixed &&
      "max-lg:[&>[role=radiogroup]>[role=radio]]:min-h-11 max-lg:[&>[role=radiogroup]>[role=radio]]:min-w-11 max-lg:[&>[role=radiogroup]>[role=radio]]:-my-1 max-lg:[&>[role=radiogroup]>[role=radio]]:border-y-4 max-lg:[&>[role=radiogroup]>[role=radio]]:border-y-transparent! max-lg:[&>[role=radiogroup]>[role=radio]]:bg-clip-padding max-lg:[&>[role=radiogroup]>[role=radio]]:border-l-0",
    fixed &&
      "lg:gap-4 [&>a>span>.bottom-full]:translate-y-1.5 lg:[&>[role=radiogroup]>[role=radio]]:min-h-8",
  );
}

/** The sticky header's box. */
function headerClass(hideChromeInPrint: boolean): string {
  return cx(
    "group/shell sticky top-0 z-10 border-b border-slate-200 bg-neutral-50 pt-[env(safe-area-inset-top)]",
    hideChromeInPrint && "print:hidden",
  );
}

/**
 * The sticky header: one row of slots in order, brand, the menu panel (`nav` and `menuControls`,
 * each rendered once, and the phone's `subnav`), the subnav in the row when it is placed there, the
 * free `children`, then `controls` and the Menu button at the end. `controls` have a wrapper of
 * their own that shrinks and clips, and the button sits beside it, so a crowded `controls` never
 * pushes the Menu off a phone screen. From `md` the panel's parts are the row's
 * (`AppShellMenuPanel`), the subnav is a second row under it (outside the first row's fade) or, with
 * `subnavPlacement="row"`, from the row step (1440px) in the row after the panel behind a divider and
 * from `md` to the step the second row, and a nav that does not fit folds the panel back into menu
 * mode (`folded`), whichever row the subnav is in. The in-row subnav is outside the panel, so it
 * stays in the row when the nav folds.
 * The markup is in the order the eye reads, so the focus follows it. It pads by the top safe-area
 * inset.
 */
export function AppShellHeader({
  brand,
  sidebarButton,
  nav,
  controls,
  menuControls,
  subnav,
  subnavInRow,
  fixed,
  closeLabel,
  sidenav,
  menuLabel,
  folded,
  onRow,
  hideChromeInPrint,
  wide,
  children,
}: {
  brand: ReactNode;
  sidebarButton: ReactNode;
  nav: ReactNode;
  controls: ReactNode;
  menuControls: ReactNode;
  subnav: ReactNode;
  subnavInRow: boolean;
  /** The `sidenav` groups' Menu copy, drawn below `lg`; with it the Menu shows up to `lg`. */
  fixed: boolean;
  closeLabel: string | undefined;
  sidenav: ReactNode;
  menuLabel: string;
  folded: boolean;
  onRow: (row: HTMLElement | null) => void;
  hideChromeInPrint: boolean;
  wide: boolean;
  children: ReactNode;
}): ReactElement {
  const panelId = `${useId()}-menu`;
  const menu = !!(nav || subnav || menuControls || sidenav);
  const step: MenuStep = sidenav ? "lg" : "md";
  const placed = subnavParts(subnav, subnavInRow, !!nav, wide);
  return (
    <header className={headerClass(hideChromeInPrint)}>
      <ScrollRow className={headerRow(fixed)} wide={wide} onRow={onRow}>
        {brandSlot(brand, sidebarButton, fixed)}
        {menu && (
          <AppShellMenuPanel
            {...{ fixed, nav, subnav, folded, subnavInRow, sidenav, step }}
            id={panelId}
            controls={menuControls}
          />
        )}
        {placed.row}
        {children}
        {(controls || menu) && (
          <HeaderEnd
            {...{ fixed, controls, folded }}
            menuControls={!!menuControls}
            subnavInRow={subnavInRow}
            step={step}
          >
            {menu &&
              (fixed ? (
                <FixedMenu label={menuLabel} closeLabel={closeLabel} controls={menuControls}>
                  {sidenav}
                </FixedMenu>
              ) : (
                <AppShellMenuButton
                  label={menuLabel}
                  panelId={panelId}
                  folded={folded}
                  step={step}
                />
              ))}
          </HeaderEnd>
        )}
      </ScrollRow>
      {placed.below}
    </header>
  );
}

function brandSlot(brand: ReactNode, sidebarButton: ReactNode, fixed: boolean) {
  if (!brand && !sidebarButton) return null;
  return (
    <div
      className={cx(
        "flex items-center gap-2 text-base font-bold tracking-tight text-slate-900",
        fixed && "max-lg:[&_a]:min-h-11 max-lg:[&_a]:min-w-11",
      )}
    >
      {sidebarButton}
      {brand}
    </div>
  );
}
