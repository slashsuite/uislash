// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { AppShell, AppShellBrand, appShellRootClass, appShellRootClassFor } from "./AppShell.js";
import { schemeClass } from "./colourScheme.js";
import { Show } from "./Show.js";
import { follows, render, screen, user, within } from "./render.harness.js";

/** The `n`th copy of the "Section" subnav, in markup order: the Menu's phone copy first. */
function sectionNav(n: number): HTMLElement {
  const found = screen.getAllByRole("navigation", { name: "Section", hidden: true })[n];
  if (!found) throw new Error(`no subnav copy ${n}`);
  return found;
}

// jsdom has no layout, so these are the slot-order tests only. The nav that folds into the Menu
// from `md` when it does not fit is proved in the e2e (`appshell-nav-fold.spec.ts`),
// not here by faking a ResizeObserver measurement. The safe-area insets and where an anchor lands
// are read, not tested: a headless browser reports no insets, and a scroll position is not asserted.

describe("AppShell", () => {
  it("puts the header in the banner and the page in main", () => {
    render(<AppShell header={<a href="/">Logo</a>}>page</AppShell>);
    expect(within(screen.getByRole("banner")).getByRole("link", { name: "Logo" })).not.toBeNull();
    expect(within(screen.getByRole("main")).getByText("page")).not.toBeNull();
  });

  it("keeps the page in main when bleed", () => {
    render(
      <AppShell header="h" bleed>
        page
      </AppShell>,
    );
    expect(within(screen.getByRole("main")).getByText("page")).not.toBeNull();
  });

  it('keeps the page in main and the slots in order when bleed="full"', () => {
    render(
      <AppShell
        brand={<a href="/">Logo</a>}
        controls={<button type="button">Theme</button>}
        footer="foot"
        bleed="full"
      >
        page
      </AppShell>,
    );
    const main = screen.getByRole("main");
    expect(within(main).getByText("page")).not.toBeNull();
    const logo = within(screen.getByRole("banner")).getByRole("link", { name: "Logo" });
    const theme = within(screen.getByRole("banner")).getByRole("button", { name: "Theme" });
    const foot = within(screen.getByRole("contentinfo")).getByText("foot");
    expect(follows(logo, theme)).toBeTruthy();
    expect(follows(theme, main)).toBeTruthy();
    expect(follows(main, foot)).toBeTruthy();
  });

  it("has a footer only when given one", () => {
    const { unmount } = render(<AppShell header="h">page</AppShell>);
    expect(screen.queryByRole("contentinfo")).toBeNull();
    unmount();
    render(
      <AppShell header="h" footer="foot">
        page
      </AppShell>,
    );
    expect(within(screen.getByRole("contentinfo")).getByText("foot")).not.toBeNull();
  });

  it("draws the subnav twice: its own row from `md` and a phone copy in the menu", () => {
    render(
      <AppShell header="h" subnav={<nav aria-label="Section">tabs</nav>}>
        page
      </AppShell>,
    );
    // Each copy is `display: none` at the other width, so a screen reader meets one; jsdom applies
    // no class, so both are found. That the row never folds is proved in the e2e.
    const banner = screen.getByRole("banner");
    expect(
      within(banner).getAllByRole("navigation", { name: "Section", hidden: true }),
    ).toHaveLength(2);
  });

  it("has a skip link, the first tab stop, that moves the focus to main", async () => {
    render(
      <AppShell brand={<a href="/">Logo</a>} skipLabel="Naar inhoud">
        page
      </AppShell>,
    );
    await user().tab();
    const skip = screen.getByRole("link", { name: "Naar inhoud" });
    expect(document.activeElement).toBe(skip);
    const main = screen.getByRole("main");
    expect(skip.getAttribute("href")).toBe(`#${main.id}`);
    expect(main.tabIndex).toBe(-1);
  });

  it("reads the header slots in the order they show: brand, nav, menuControls, header, controls", () => {
    render(
      <AppShell
        brand={<a href="/">Logo</a>}
        nav={<nav aria-label="Main">tabs</nav>}
        menuControls={<button type="button">Sign out</button>}
        header={<span>extra</span>}
        controls={<button type="button">Theme</button>}
      >
        page
      </AppShell>,
    );
    // The nav and menuControls are rendered once, in the menu panel, which from `md` lays its
    // parts into the row; the focus follows this order.
    const brand = screen.getByRole("link", { name: "Logo" });
    const nav = screen.getByRole("navigation", { name: "Main", hidden: true });
    const signOut = screen.getByRole("button", { name: "Sign out", hidden: true });
    const extra = screen.getByText("extra");
    const theme = screen.getByRole("button", { name: "Theme" });
    expect(follows(brand, nav)).toBeTruthy();
    expect(follows(nav, signOut)).toBeTruthy();
    expect(follows(signOut, extra)).toBeTruthy();
    expect(follows(extra, theme)).toBeTruthy();
  });

  it("reads a subnav placed in the row after the nav and menuControls, before header and controls", () => {
    render(
      <AppShell
        brand={<a href="/">Logo</a>}
        nav={<nav aria-label="Main">tabs</nav>}
        menuControls={<button type="button">Sign out</button>}
        subnav={<nav aria-label="Section">pages</nav>}
        subnavPlacement="row"
        header={<span>extra</span>}
        controls={<button type="button">Theme</button>}
      >
        page
      </AppShell>,
    );
    // Three copies of the subnav, each `display: none` where it does not show: the phone's in the
    // Menu panel; the one in the row from the row step (1440px), which follows the panel's parts and
    // comes before `header` and `controls`; and the second row from `md` to the step, after
    // `controls`, as placed below. Which shows at a width is the e2e's.
    const brand = screen.getByRole("link", { name: "Logo" });
    const nav = screen.getByRole("navigation", { name: "Main", hidden: true });
    const signOut = screen.getByRole("button", { name: "Sign out", hidden: true });
    const phone = sectionNav(0);
    const inRow = sectionNav(1);
    const below = sectionNav(2);
    const extra = screen.getByText("extra");
    const theme = screen.getByRole("button", { name: "Theme" });
    expect(screen.getAllByRole("navigation", { name: "Section", hidden: true })).toHaveLength(3);
    expect(follows(brand, nav)).toBeTruthy();
    expect(follows(nav, phone)).toBeTruthy();
    expect(follows(phone, signOut)).toBeTruthy();
    expect(follows(signOut, inRow)).toBeTruthy();
    expect(follows(inRow, extra)).toBeTruthy();
    expect(follows(extra, theme)).toBeTruthy();
    expect(follows(theme, below)).toBeTruthy();
  });

  it("draws a subnav placed below in its own row, after the first row's controls", () => {
    render(
      <AppShell
        nav={<nav aria-label="Main">tabs</nav>}
        subnav={<nav aria-label="Section">pages</nav>}
        controls={<button type="button">Theme</button>}
      >
        page
      </AppShell>,
    );
    expect(follows(screen.getByRole("button", { name: "Theme" }), sectionNav(1))).toBeTruthy();
  });
});

describe("appShellRootClassFor", () => {
  it("joins the scheme's class and the root class, for the default and the app's own schemes", () => {
    const schemes = { light: "my-light", dark: "night" };
    expect(appShellRootClassFor("dark")).toBe(`dark ${appShellRootClass}`);
    expect(appShellRootClassFor("light")).toBe(appShellRootClass);
    expect(appShellRootClassFor("light", schemes)).toBe(
      `${schemeClass("light", schemes)} ${appShellRootClass}`,
    );
    expect(appShellRootClassFor("dark", schemes)).toBe(`night ${appShellRootClass}`);
  });
});

// A stand-in for a router's <Link>: it takes `to` and spreads the props it is handed.

describe("AppShellBrand", () => {
  it("is one link home named by the label, the logo hidden from assistive tech", () => {
    render(<AppShellBrand href="/" logo={<i>L</i>} label="Quotes" />);
    const link = screen.getByRole("link", { name: "Quotes" });
    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(link.getAttribute("href")).toBe("/");
    expect(within(link).getByText("L")).not.toBeNull();
  });

  it("is named by the label alone without a logo", () => {
    render(<AppShellBrand href="/" label="Quotes" />);
    expect(screen.getByRole("link", { name: "Quotes" })).not.toBeNull();
  });

  it("keeps the label in the link's name when collapse hides it on a phone", () => {
    render(<AppShellBrand href="/" logo={<i>L</i>} label="Quotes" collapse />);
    expect(screen.getByRole("link", { name: "Quotes" })).not.toBeNull();
  });
});

describe("Show in the header", () => {
  it("a Show in controls renders its children in the banner", () => {
    render(
      <AppShell
        controls={
          <Show from="sm" as="span">
            ada
          </Show>
        }
      >
        x
      </AppShell>,
    );
    expect(within(screen.getByRole("banner")).getByText("ada")).not.toBeNull();
  });
});
