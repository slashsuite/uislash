import type { ComponentPage } from "./types";

/** The page frame's pages: they open the Layout section of the rail, AppShell then SiteFooter. */
export const framePages: ComponentPage[] = [
  {
    slug: "app-shell",
    name: "AppShell",
    summary: "The page frame: header, optional subnav or sidenav, main and footer.",
    whenToUse:
      "Every page of an app sits in one `AppShell`; it is the only place the page canvas, the font and the header live.",
    pairs: [
      "AppShellDocs/Brand",
      "AppShellDocs/RouterBrand",
      "AppShellDocs/HideBelow",
      "AppShellDocs/Anchor",
      "AppShellDocs/Sidenav",
    ],
    stories: ["AppShell", "AppShellNav", "DashboardNavigation", "AdaptiveMatrix"],
    usage: {
      do: [
        'For a dashboard, copy `Layout/AppShell › Dashboard Navigation`: `<AppShell sidenavMode="fixed" sidenavHeader={teamSelect} sidenav={[work, { ...projects, control: environmentSwitch }, { ...settings, placement: "end" }]} sidenavFooter={account}>{page}</AppShell>`. Keep the selected team, environment and page in the parent. The 14rem rail keeps every group open from `lg`. The links scroll above the account. Below `lg`, Menu opens a modal drawer. Translate Close with `sidebarCloseLabel`.',
        'Place `<AppShellAccount name={viewer.name} identity={viewer.email} roles={viewer.roles} action={<form method="post" action="/sign-out"><Button type="submit">Sign out</Button></form>} />` in `sidenavFooter`. Use `nameProps` for data attributes on the visible name and `label` to translate Account. Give guests a Sign in button in that slot. Replace the account with a status while checking and a Retry button on failure.',
        "Give each fixed link a visible label and a decorative `icon`. Put the small environment switch in the Projects group. For a property dashboard, use a portfolio selector and groups for Properties, Leases and Settings with the same account footer.",
        'Fill the slots and write no wrapper: `brand`, `nav` (`Tabs` of links), `controls` (a picker, a `ColourSchemeToggle`), then an optional `subnav` row and `footer`. A suite of tools, each with its own pages, is one `sidenav` in place of `nav` and `subnav`: `AppShellNavGroup`s (a tool\'s `label`, `mark` and `items`, the tool the page belongs to `current`), a rail left of the page from `lg` with the current tool open, and in the Menu below `lg`; `sidenavLabel` names the rail (`Site` by default). Only a `sidenav` accepts `sidebarPreference` (`expanded` or `rail`). Give each `AppShellNavItem` with `iconOnly: true` an `icon` and a text `label` for its accessible name. From `lg`, `expanded` shows a 14rem sidebar, `rail` a 4rem strip of tool buttons and `overlay` a button in the header. Collapse and expand change the preference. Save it with `onSidebarPreferenceChange`. If expansion cannot fit, the panel opens over the page. Translate the controls with `sidebarExpandLabel`, `sidebarCollapseLabel` and `sidebarCloseLabel`. With a `sidenav`, the shell measures the row shared by the rail and main. It automatically combines the widest minimum requested by mounted layouts with `sidebarPreference` (default `expanded`). No route setup is needed. Use `bleed="full"` for full width. Set `sidenavOpen="all"` to start every group open in the expanded desktop rail, even without script. The Menu and overlay keep their usual opening behaviour. Place `sidenavHeader` above the groups and `sidenavFooter` below them, before `menuControls` in the Menu. The expanded rail, overlay and Menu render separate copies, so avoid fixed ids and keep state in their parent. The slim rail hides both slots. Add `sidenavDivider` for a vertical rule beside either inline rail. Main then fills at least the viewport below the header, which can push the page footer below the fold.',
        '`brand` is an `AppShellBrand`: logo and label in one link. `collapse` leaves only the logo below `sm`. `logoSize` is `sm` (20px), `md` (24px, the default, an `Avatar size="sm"`) or `lg` (32px); an `<img>` or `<svg>` logo fills it.',
        'A header control that only matters on a wide screen, such as the viewer\'s name, goes in a `Show from="sm"` (or `md`, `lg`) in `controls`; put a `Cluster` inside it to keep an avatar and a name together.',
        "Header, main and footer each sit in a `Container`, so a page never sets its own width or padding.",
        "`controls` stay in the row at every width, so keep them few (a theme toggle, the viewer's avatar). Pickers and actions that do not fit a phone row go in `menuControls`: from `md` they sit at the row's end before `controls` and fold into the Menu with the `nav`, and below `md` they are at the foot of the Menu.",
        "`nav` and `subnav` fold into one Menu button below `md`, and the `nav` also from `md` whenever it does not fit the row, so a nav of any length stays reachable with no sideways scroll; `menuLabel` renames the button (`Menu` by default), for a translated app.",
        "Put `appShellRootClassFor(scheme)` on the app's own `<html>`. `AppShell` never touches `<html>`. A theme sets the canvas colour and font.",
      ],
      dont: [
        "Do not add a `Container` inside the shell.",
        "Do not give a `sidenav` a `nav` or a `subnav` as well: the sidenav is the whole navigation, and the types refuse both.",
      ],
    },
    accessibility: [
      "The header is a `<header>` (the banner landmark), main is `<main>` and the footer is `<footer>`.",
      "`AppShellBrand` is one link named by its `label`; the logo is `aria-hidden`. With `collapse` the label is visually hidden below `sm` and still names the link.",
      "On a phone `nav` and `subnav` sit behind one Menu button that opens the browser's own popover: it opens with no JavaScript, from the keyboard (Enter or Space) and for a screen reader, Escape or a click outside closes it and returns focus to the button, and following a link closes it. The panel is not in the header's flow, so the header is the same height on every page.",
      "Keep `menuControls` state in the parent for a fixed sidenav. With header navigation, `menuControls` render once, in the Menu below `md` and in the row from `md`, so a field keeps its value and its label names one control. The header's markup is in the order it shows, so Tab moves through it as the eye does. A crowded `controls` clips beside the Menu button, never over it, so the nav stays reachable.",
      "From `md` a `nav` too wide for the header row folds into the Menu instead of scrolling, and comes back when the screen is wide enough. A `subnav` row that is wider than the screen scrolls sideways and never wraps; a link that takes focus scrolls into view, and the side with more to reach fades out.",
      "In a short fixed sidenav, buttons named for the first and last groups move focus to the ends of the list. The account panel shows the full identity. Escape returns focus to the account button. A second Escape closes the drawer.",
      "Give `nav` and `subnav` `Tabs` of links, so each is a labelled `<nav>`.",
      "A `sidenav` rail is an `<aside>` (a complementary landmark) named by `sidenavLabel`, between the header and main in the markup and the Tab order. In fixed mode the group labels are static. Below `lg`, the modal Menu keeps focus inside until Close, Escape or a link returns it to Menu. In adaptive mode each tool is a native `<details>`: its summary (the mark, hidden from assistive tech, and the name) opens and closes it with Enter or Space and no script, and its pages are a `<nav>` named by the tool, the selected page `aria-current`. The current tool is open in the server's markup, and a tool the user opens stays open. Hover or focus a rail button to read its name. Enter or Space opens that tool and focuses its selected page or its first link. Escape closes the panel and returns focus to the opener.",
    ],
    api: ["AppShell", "AppShellBrand", "AppShellAccount"],
    types: [
      "AppShellDensity",
      "AppShellNavGroup",
      "AppShellNavItem",
      "SidebarPreference",
      "SidebarMode",
      "LayoutConstraint",
    ],
    functions: [
      {
        name: "useSidebarMode",
        text: "Read the resolved `expanded`, `rail` or `overlay` mode. Keep CSS breakpoints until `measured` is true. Before measurement or outside a shell with a sidenav, the hook returns `overlay` with `measured: false`. The shell sets `data-sidebar-mode` only after measurement.",
        example: "const { mode, measured } = useSidebarMode();",
      },
      {
        name: "appShellRootClassFor",
        text: "Everything the app's `<html>` takes from the scheme the server knows: that scheme's class and the class that always reserves the scrollbar, so centred content does not shift between a short page and a long one.",
        example: "<html className={appShellRootClassFor(scheme, schemes)}>",
      },
    ],
  },
  {
    slug: "site-footer",
    name: "SiteFooter",
    summary: "A site's footer: the brand, a contact line, the site's links and the fine print.",
    whenToUse:
      "The footer of a marketing site or a docs site, in `AppShell`'s `footer` slot. An app with no footer leaves the slot empty.",
    pairs: ["SiteFooter/Footer"],
    stories: ["SiteFooter"],
    usage: {
      do: [
        "Put it in `AppShell`'s `footer` slot: `<AppShell footer={<SiteFooter ... />}>`.",
        "`brand` is the site's mark, linked to `brandHref` (the `LinkProvider`'s `home` by default, else `/`) and named by `brandLabel`. `children` is the contact line beside it, at body size.",
        "`links` are the site's own pages (Privacy, Terms, GitHub, a mail address), one wrapping row; `external` opens one in a new tab. `notes` are lines of fine print under them (a licence, a legal name, a credit), one paragraph each.",
        "Links go through the app's `LinkProvider`, like every link.",
      ],
      dont: [
        "Do not add link columns, a newsletter form or social icons: a site footer is this and nothing else.",
      ],
    },
    accessibility: [
      "It is not a `<footer>`: `AppShell` draws the one `contentinfo` landmark around its slot, so the page has exactly one.",
      "The brand is one link named by `brandLabel`, or by its own text.",
      "The links are a list, so a screen reader counts them.",
    ],
    api: ["SiteFooter"],
    types: ["SiteFooterLink"],
  },
];
