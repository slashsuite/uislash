import { expect, it } from "vitest";
import {
  AppShell,
  AppShellAccount,
  Button,
  type AppShellNavGroup,
  type AppShellNavItem,
  type SidebarPreference,
  type SwitchLink,
} from "./index.js";

const home: SwitchLink = { href: "/", label: "Home" };
const tools: AppShellNavItem = { href: "/tools", iconOnly: true, icon: <svg />, label: "Tools" };
const sidenav: AppShellNavGroup[] = [{ label: "Site", items: [home, tools] }];
const preference: SidebarPreference = "expanded";

it("accepts a preference alongside grouped links", () => {
  const shell = (
    <AppShell sidenav={sidenav} sidebarPreference={preference}>
      Page
    </AppShell>
  );
  expect(shell).toMatchObject({ props: { sidebarPreference: "expanded" } });
});

export const header = (
  <AppShell nav="Home" subnav="Pages">
    Page
  </AppShell>
);
export const both = (
  // @ts-expect-error header and sidebar navigation conflict
  <AppShell sidenav={sidenav} nav="Home">
    Page
  </AppShell>
);
export const second = (
  // @ts-expect-error a sidebar excludes a second header row
  <AppShell sidenav={sidenav} subnav="Pages">
    Page
  </AppShell>
);
// @ts-expect-error a preference needs a sidebar
export const missing = <AppShell sidebarPreference="rail">Page</AppShell>;
export const overlay = (
  // @ts-expect-error overlay is computed
  <AppShell sidenav={sidenav} sidebarPreference="overlay">
    Page
  </AppShell>
);
export const forced = (
  // @ts-expect-error consumers cannot force a mode
  <AppShell sidenav={sidenav} sidebarMode="rail">
    Page
  </AppShell>
);
// @ts-expect-error the icon needs a name
export const unnamed: AppShellNavItem = { href: "/", iconOnly: true, icon: <svg /> };
// @ts-expect-error an element cannot name an icon-only link
export const markup: AppShellNavItem = { ...tools, label: <span /> };
// @ts-expect-error icon-only links need an icon
export const missingIcon: AppShellNavItem = { href: "/", iconOnly: true, label: "Home" };
// @ts-expect-error sidebar controls require a sidenav
export const noRail = <AppShell sidebarExpandLabel="Show">Page</AppShell>;
// @ts-expect-error sidenavOpen requires a sidenav
export const noRailOpen = <AppShell sidenavOpen="all">Page</AppShell>;
// @ts-expect-error sidenavHeader requires a sidenav
export const noRailHeader = <AppShell sidenavHeader="Workspace">Page</AppShell>;
// @ts-expect-error sidenavFooter requires a sidenav
export const noRailFooter = <AppShell sidenavFooter="Settings">Page</AppShell>;
// @ts-expect-error sidenavDivider requires a sidenav
export const noRailDivider = <AppShell sidenavDivider={true}>Page</AppShell>;
// @ts-expect-error fixed navigation requires grouped links
export const noFixedRail = <AppShell sidenavMode="fixed">Page</AppShell>;
// @ts-expect-error only the end placement is supported
export const badPlacement: AppShellNavGroup = { label: "Tools", placement: "bottom", items: [] };

it("accepts a footer with an app-owned form and a marker on the name", () => {
  const account = (
    <AppShellAccount
      name="Alex"
      identity="alex@orbit.test"
      nameProps={{ "data-viewer": "" }}
      action={
        <form method="post">
          <Button type="submit">Sign out</Button>
        </form>
      }
    />
  );
  const shell = (
    <AppShell sidenav={sidenav} sidenavFooter={account}>
      Home
    </AppShell>
  );
  expect(shell).toMatchObject({ props: { sidenavFooter: account } });
});

export const mixedAccount = (
  // @ts-expect-error a visitor status cannot carry a previous member identity
  <AppShellAccount status="Sign in" identity="alex@orbit.test" action={<Button>Sign in</Button>} />
);

export const nonTextSetting = (
  <AppShellAccount
    status="Guest"
    action={<Button>Sign in</Button>}
    settings={{
      label: "Settings",
      // @ts-expect-error the trigger needs a text label to announce the current page
      items: [{ href: "#models", label: <span>Models</span> }],
    }}
  />
);
