import { LayoutConstraintProvider, useShellConstraints } from "./layoutConstraints.js";
import { type ReactElement, type ReactNode, useId, useState } from "react";
import { AppShellHeader } from "./AppShellHeader.js";
import { type AppShellNavGroup, AppShellRail, sidenavMenu } from "./AppShellRail.js";
import { ContainerFrame } from "./Container.js";
import { schemeClass, type ColourScheme, type ColourSchemeClasses } from "./colourScheme.js";
import { cx, focusRing } from "./cx.js";
import { DensityProvider } from "./density.js";
import { renderLink } from "./link.js";
import { useNavFold } from "./navFold.js";
import type { Passthrough } from "./props.js";
import type { SidebarPreference } from "./sidebarPolicy.js";
import type { Size } from "./size.js";

/**
 * The class an app puts on its own `<html>`: it always reserves the scrollbar, so centred content
 * does not shift between a short page and a long one, and it paints the page canvas and sets the
 * type face, ink and font smoothing, so a page outside AppShell (a `CenteredLayout` sign-in, a bare
 * error page) looks like one inside it and an app writes no `<body>` or `<html>` styling of its own.
 * A theme's scope class sits on the same element, where its `.<scope> .<utility>` rules do not reach,
 * so the scope block itself sets the canvas, ink and face (unlayered, over these layered utilities).
 * AppShell never touches `<html>` itself. Several classes: add them with `className`, or split them
 * for `classList.add(...)`.
 */
export const appShellRootClass =
  "overflow-y-scroll bg-gray-50 font-sans text-slate-900 antialiased";

/**
 * Everything an app puts on its own `<html>` from the scheme the server knows: that scheme's class
 * (`schemeClass`) and the shell's root class, joined: `<html className={appShellRootClassFor(scheme,
 * schemes)}>`.
 */
export function appShellRootClassFor(scheme: ColourScheme, schemes?: ColourSchemeClasses): string {
  return cx(schemeClass(scheme, schemes), appShellRootClass);
}

const LOGO_BOX: Record<Size, string> = { sm: "size-5", md: "size-6", lg: "size-8" };

/**
 * The `brand` slot as one link: a logo and a label inside the same `<a>`, so the whole brand is the
 * way home. The label names the link; the logo is decoration and hidden from assistive tech.
 * `collapse` shows only the logo below `sm`, the label staying in the accessible name. An in-app
 * `href` is drawn by the app's router link through `LinkProvider`.
 */
export function AppShellBrand({
  logo,
  logoSize = "md",
  label,
  collapse = false,
  href,
  ...rest
}: Passthrough & {
  /** The name beside the logo. It is the link's accessible name. */
  label: ReactNode;
  /**
   * Where the brand links, usually the app's home (`/`).
   *
   * With a router it goes through the app's `LinkProvider`, like every link.
   */
  href: string;
  /** The logo slot's box: sm 20px, md 24px (the default, an `Avatar size="sm"`), lg 32px. An `<img>` or `<svg>` logo fills it. */
  logoSize?: Size;
} & (
    | {
        /** The mark before the label, e.g. an `Avatar` or an `<img>`. */
        logo?: ReactNode;
        collapse?: false | undefined;
      }
    | {
        logo: ReactNode;
        /** Below `sm` only the logo shows; the label is visually hidden and still names the link. Needs a `logo`. */
        collapse: true;
      }
  )): ReactElement {
  return renderLink({
    ...rest,
    href,
    className: cx("flex items-center gap-2 rounded", focusRing),
    children: (
      <>
        {logo && (
          <span
            aria-hidden="true"
            className={cx(
              "flex shrink-0 items-center justify-center [&>img]:size-full [&>svg]:size-full",
              LOGO_BOX[logoSize],
            )}
          >
            {logo}
          </span>
        )}
        <span className={collapse ? "sr-only sm:not-sr-only" : undefined}>{label}</span>
      </>
    ),
  });
}

/** The shell's own box: the canvas, ink and face, the bottom inset, and the header's height. */
function shellClass(subnav: "below" | "row" | undefined): string {
  return cx(
    "flex min-h-dvh flex-col bg-gray-50 pb-[env(safe-area-inset-bottom)] font-sans text-slate-900 antialiased",
    // The sticky header's height (its rows, the top inset and the bottom border), for a bar
    // that sticks under it. Below `md` it is one row whatever the slots are: the subnav is in the
    // menu. A subnav never folds, so from `md` it is two rows with one placed below; one placed in
    // the row makes two rows from `md` and one from the row step, 90rem = 1440px.
    "[--app-header:calc(3.5rem+1px+env(safe-area-inset-top))]",
    subnav && "md:[--app-header:calc(6.5rem+1px+env(safe-area-inset-top))]",
    subnav === "row" && "min-[90rem]:[--app-header:calc(3.5rem+1px+env(safe-area-inset-top))]",
    // A link or focus that scrolls to any element with an id stops below the sticky header.
    "[&_[id]]:scroll-mt-[calc(var(--app-header,0px)+1rem)]",
  );
}

/** The page's first tab stop, shown only while it has the focus: it moves the focus to `target`. */
function SkipLink({ target, label }: { target: string; label: string }): ReactElement {
  return (
    <a
      href={`#${target}`}
      className={cx(
        "sr-only z-20 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:not-sr-only focus:fixed focus:top-[calc(env(safe-area-inset-top)+0.5rem)] focus:left-[calc(env(safe-area-inset-left)+0.5rem)]",
        focusRing,
      )}
    >
      {label}
    </a>
  );
}

/**
 * The main area, the skip link's target: focusable from script only, so it takes the focus with no
 * ring of its own. In a Container unless `bleed`; beside a rail (`inRow`) the row is the Container,
 * so main only grows and keeps the vertical padding, `bleed` or not.
 */
function ShellMain({
  id,
  bleed,
  hideChromeInPrint,
  inRow = false,
  children,
}: {
  id: string;
  bleed: boolean;
  hideChromeInPrint: boolean;
  inRow?: boolean;
  children: ReactNode;
}): ReactElement {
  if (inRow) {
    return (
      <main
        id={id}
        tabIndex={-1}
        className={cx(
          "flex min-w-0 flex-1 flex-col py-8 outline-none",
          hideChromeInPrint && "print:p-0",
        )}
      >
        {children}
      </main>
    );
  }
  return (
    <main id={id} tabIndex={-1} className="flex flex-1 flex-col outline-none">
      {bleed ? (
        children
      ) : (
        <ContainerFrame className={cx("py-8", hideChromeInPrint && "print:p-0")}>
          {children}
        </ContainerFrame>
      )}
    </main>
  );
}

/**
 * How the shell navigates: the header's `nav` and `subnav`, or a `sidenav` rail. A `sidenav` is the
 * whole navigation, so it takes none of the others.
 */
type ShellNavigation =
  | {
      /** The main navigation, e.g. a `Tabs` of links (it is already a `<nav>`). Below `md` it is in the menu. */
      nav?: ReactNode;
      /** The section's pages, e.g. a `Tabs` of links: from `md` a second fixed-height row under the header, or in the header row from 1440px with `subnavPlacement="row"`. Below `md` it is in the menu with `nav`. */
      subnav?: ReactNode;
      /**
       * Where the `subnav` sits from `md`: `below`, a second 48px row under the header, or `row`, in
       * the header row after `nav` behind a divider from 1440px (the row step), so the header stays one
       * 56px row, and the second row, as `below`, from `md` to 1440px. The step is CSS, so a page that
       * never hydrates shows every control from `md`. Once hydrated a `nav` that does not fit its row
       * folds into the Menu and the subnav stays; below `md` both are in the Menu.
       * @default below
       */
      subnavPlacement?: "below" | "row";
      sidenav?: undefined;
      sidenavLabel?: undefined;
      sidebarPreference?: undefined;
    }
  | {
      /**
       * A suite's tools and their pages, one group per tool, as a rail left of main: from `lg` an
       * `<aside>` 14rem wide that sticks under the header and scrolls itself, below `lg` in the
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
      nav?: undefined;
      subnav?: undefined;
      subnavPlacement?: undefined;
    };

/**
 * Main, alone or beside the `sidenav` rail. With a rail one Container holds both side by side, so
 * the rail starts at the brand's x and main gets no Container of its own.
 */
function ShellBody({
  observe,
  mainId,
  sidenav,
  sidenavLabel,
  bleed,
  hideChromeInPrint,
  children,
}: {
  observe: (frame: HTMLElement | null) => (() => void) | undefined;
  mainId: string;
  sidenav: AppShellNavGroup[] | undefined;
  sidenavLabel: string;
  bleed: boolean | "full";
  hideChromeInPrint: boolean;
  children: ReactNode;
}): ReactElement {
  if (!sidenav?.length) {
    return (
      <ShellMain id={mainId} bleed={bleed !== false} hideChromeInPrint={hideChromeInPrint}>
        {children}
      </ShellMain>
    );
  }
  return (
    <ContainerFrame
      ref={observe}
      wide={bleed === "full"}
      className={cx("flex flex-1 lg:gap-10", hideChromeInPrint && "print:p-0")}
    >
      <AppShellRail groups={sidenav} label={sidenavLabel} hideChromeInPrint={hideChromeInPrint} />
      <ShellMain id={mainId} bleed={bleed !== false} hideChromeInPrint={hideChromeInPrint} inRow>
        {children}
      </ShellMain>
    </ContainerFrame>
  );
}

/** The type step an app sets once on its `AppShell`: `compact` is one step down for the whole app. */
export type AppShellDensity = "compact";

/**
 * The page frame: it paints the page canvas and sets the type face, ink and font smoothing
 * (`antialiased`), so an app writes no page-background or font rule of its own (a theme remaps
 * the canvas and the font stacks). A sticky one-row header, an optional `subnav` (a second row, or
 * in the first from 1440px with `subnavPlacement="row"`), the main area and an optional footer. Header, main and footer each sit in a `Container`, so pages never set their own
 * width or padding. `bleed` drops main's Container (the header keeps its own), for a layout that
 * needs the whole width (`FullBleedLayout`); `bleed="full"` also drops the header's and footer's
 * width and keeps their side padding, so they line up with a `padded` one. Main is a flex column.
 * `SidebarLayout` needs no `bleed`: its rail and canvas share the header's Container.
 *
 * The header row is laid out by its slots, left to right: `brand`, `nav`, then `header` (anything
 * the slots do not cover), then `controls`, pushed to the end. An app writes no wrapper or
 * styling for any of them: an item that only fits a wide screen goes in a `Show from`. A bar
 * that sticks under the header as the page scrolls is a `StickyBar`.
 *
 * On a phone (below `md`) the header is one 56px row at every page: `brand`, `header`, `controls`
 * and a "Menu" button (`menuLabel`), and `nav` and `subnav` move into that menu, so every link is
 * reachable and nothing scrolls sideways. The menu is the browser's popover (`popovertarget`), so
 * it works with the keyboard, closes on Escape and a click outside, hands focus back to the button,
 * and opens on a page that never hydrates. From `md` the header is the
 * row, and the `subnav` row, as they are, except that a `nav` too wide for the row folds into the
 * Menu and comes back when the screen is wide enough (measured, with script; a `subnav` never
 * folds, it scrolls sideways with a fade).
 *
 * `subnavPlacement="row"` keeps the header one 56px row from 1440px (the row step): the `subnav`
 * sits in the row after `nav`, behind a divider, before `header` and `controls`. From `md` to
 * 1440px the header is laid out as with `below`: the subnav is the second row. The step is CSS
 * alone, so a page that never hydrates shows every control from `md` with no scrolling (no CSS
 * can measure the row). Once hydrated the measured fold still applies at every width from `md`,
 * whichever row the subnav is in: a first row too wide folds the `nav` (and `menuControls`, which
 * in the one row sit after the nav, before the divider) into the Menu while the subnav stays. The
 * subnav itself never folds: with no `nav` to fold, or a row still too wide once it has, the row
 * scrolls sideways with the fade. Below `md` nothing changes: the subnav is in the Menu.
 *
 * `sidenav` is the other way to navigate, for a suite of tools each with its own pages, in place
 * of `nav` and `subnav`: the header keeps `brand`, `header` and `controls`, and the groups are a
 * rail left of the page from `lg` (an `<aside>` named `sidenavLabel`, 14rem wide, sticky under the
 * header and scrolling itself when taller than the screen). Each group is a native `<details>`, the
 * current one open in the server's markup, so the rail works with no script. Below `lg` the groups
 * are in the Menu, whose button then shows up to `lg`. Main shares the rail's Container and keeps its
 * vertical padding, `bleed` or not, so its content needs no padding of its own (a `FullBleedLayout`
 * there is not `padded`); an empty `sidenav` draws no rail and no Menu.
 *
 * The edges need nothing from the app: with `viewport-fit=cover` every Container clears the
 * safe-area insets at the sides, the header the top one and the shell the bottom one; and an
 * element with an `id` anywhere inside lands below the sticky header when a link or focus scrolls
 * to it.
 *
 * `controls` stay in the row at every width, so keep them few (a theme toggle, the viewer's avatar);
 * on a phone a crowded `controls` clips, and the Menu button is never the part cut off. Pickers and
 * actions that do not fit a phone row go in `menuControls`: rendered once, from `md` they sit at the
 * row's end, before `header` and `controls`, and fold into the Menu with a `nav` that does not fit;
 * below `md` they are at the foot of the Menu, after `nav` and `subnav`. The markup is in the order
 * the row shows, so the focus moves as the eye does.
 */
export function AppShell({
  brand,
  nav,
  controls,
  menuControls,
  header,
  subnav,
  subnavPlacement = "below",
  sidenav,
  sidenavLabel = "Site",
  sidebarPreference,
  menuLabel = "Menu",
  footer,
  bleed = false,
  printChrome = true,
  density,
  skipLabel = "Skip to content",
  children,
  ...rest
}: {
  /** The brand: a logo and a name, in the header's brand type, with the gap between them. `AppShellBrand` makes both one link. */
  brand?: ReactNode;
  /** The end of the row: a picker, a theme toggle. Gap-2, vertically centred; no child shrinks, and a full-width control (a `Select` at its default) sizes to its content. */
  controls?: ReactNode;
  /**
   * Pickers and actions that do not fit a phone row, such as a project `Select` and a Sign out
   * `Button`. From `md` they sit at the row's end, before `header` and `controls`, and fold into the
   * Menu with the `nav`; below `md` they are at the foot of the Menu, after `nav` and `subnav`.
   * Rendered once, so a field keeps its state and ids stay unique.
   * `controls` stay in the row at every width, so keep those few.
   */
  menuControls?: ReactNode;
  /**
   * The escape hatch: a free node in the header row, after `brand` and `nav`.
   *
   * Only for a node no other slot covers: prefer `brand`, `nav` and `controls`.
   */
  header?: ReactNode;
  /**
   * The phone menu button's name, for an app in another language. Only drawn below `md` (below `lg`
   * with a `sidenav`), and only when `nav`, `subnav`, `menuControls` or `sidenav` is given.
   * @default Menu
   */
  menuLabel?: string;
  /** The page footer: small muted text in a `Container`, under a hairline. Hidden in print with `printChrome={false}`. */
  footer?: ReactNode;
  /**
   * Main without a Container, for a full-bleed layout. `"full"` also drops the width of the header
   * and footer and keeps their side padding, so the brand and the footer line up with a
   * `FullBleedLayout`'s `padded` content.
   *
   * For a layout that needs the whole width, such as `FullBleedLayout`; `SidebarLayout` needs no
   * `bleed`.
   * @default false
   */
  bleed?: boolean | "full";
  /**
   * Whether a print shows the header and footer. `false` prints only the page: the header and
   * footer are hidden, and main's Container drops its padding (the page margin is then `@page`'s).
   *
   * The screen is unchanged.
   * @default true
   */
  printChrome?: boolean;
  /**
   * The app's type step, set once here and nowhere else: `compact` sets text, headings and controls
   * one step down everywhere inside, for an app's dense chrome. Left out, text is 16px, as a site's.
   */
  density?: AppShellDensity | undefined;
  /**
   * The skip link's words, for an app in another language. The link is the page's first tab stop,
   * hidden until it has the focus, and moves the focus past the header to the main area.
   * @default Skip to content
   */
  skipLabel?: string;
  children: ReactNode;
} & ShellNavigation &
  Passthrough): ReactElement {
  const hideChromeInPrint = !printChrome;
  const mainId = `${useId()}-main`;
  const [row, setRow] = useState<HTMLElement | null>(null);
  const folded = useNavFold(row, !!nav);
  const { register, observe, sidebar } = useShellConstraints(sidebarPreference);
  return (
    <LayoutConstraintProvider register={register} sidebar={sidebar}>
      <DensityProvider type={density}>
        <div
          {...rest}
          data-sidebar-mode={sidebar}
          className={shellClass(subnav ? subnavPlacement : undefined)}
        >
          <SkipLink target={mainId} label={skipLabel} />
          <AppShellHeader
            brand={brand}
            nav={nav}
            controls={controls}
            menuControls={menuControls}
            subnav={subnav}
            subnavInRow={subnavPlacement === "row"}
            sidenav={sidenavMenu(sidenav, sidenavLabel)}
            menuLabel={menuLabel}
            folded={folded}
            onRow={setRow}
            hideChromeInPrint={hideChromeInPrint}
            wide={bleed === "full"}
          >
            {header}
          </AppShellHeader>
          <ShellBody
            observe={observe}
            mainId={mainId}
            sidenav={sidenav}
            sidenavLabel={sidenavLabel}
            bleed={bleed}
            hideChromeInPrint={hideChromeInPrint}
          >
            {children}
          </ShellBody>
          {shellFooter(footer, bleed === "full", hideChromeInPrint)}
        </div>
      </DensityProvider>
    </LayoutConstraintProvider>
  );
}

function shellFooter(footer: ReactNode, wide: boolean, hideChromeInPrint: boolean): ReactNode {
  return (
    footer && (
      <footer className={cx("border-t border-slate-200", hideChromeInPrint && "print:hidden")}>
        <ContainerFrame wide={wide} className="py-6 text-sm text-slate-500">
          {footer}
        </ContainerFrame>
      </footer>
    )
  );
}
