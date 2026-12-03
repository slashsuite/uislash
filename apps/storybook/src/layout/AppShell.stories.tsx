import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  AppShell,
  AppShellBrand,
  Caption,
  LinkProvider,
  Avatar,
  Button,
  Card,
  Code,
  ColourSchemeToggle,
  Tabs,
  PageHeader,
  Select,
  Stack,
  Text,
  Cluster,
  Show,
  FullBleedLayout,
} from "@slashsuite/ui-react";
import { DemoShell, layoutPage } from "../../../../packages/ui-react/docs/examples/DemoShell.js";

/** Each page story here keeps the page title at the logo's x; the visual check shoots each at 1280. */
const meta: Meta = {
  title: "Layout/AppShell",
  parameters: { layout: "fullscreen", bare: true },
  beforeEach: layoutPage,
};
export default meta;
type S = StoryObj;

const subnav = (
  <Tabs
    label="Project"
    items={["Latest", "Branches", "Baselines", "Flaky", "Ignore boxes", "Audit"].map(
      (label, i) => ({
        label,
        href: `#${label}`,
        selected: i === 0,
      }),
    )}
  />
);

/** Taller than the viewport: the header stays put while main scrolls. */
export const LongPage: S = {
  render: () => (
    <DemoShell subnav={subnav} footer="Hack Cove · MIT">
      <PageHeader title="Builds" description="Every build of every branch." />
      <Stack>
        {Array.from({ length: 12 }, (_, i) => (
          <Card key={i} title={`Build ${12 - i}`}>
            <Text>Captured 48 stories in 4 themes.</Text>
          </Card>
        ))}
      </Stack>
    </DemoShell>
  ),
};

/**
 * `bleed="full"` drops the header's, subnav's and footer's width as well as main's and keeps their
 * side padding, so the brand, the subnav, the page title and the footer all start at one x with a
 * `padded` `FullBleedLayout`, and the band runs across that column at any width.
 */
export const BleedFull: S = {
  render: () => (
    <DemoShell bleed="full" subnav={subnav} footer="Hack Cove · MIT">
      <FullBleedLayout padded>
        <Stack>
          <PageHeader title="Snapshots" description="Every snapshot of the latest build." />
          <div className="flex h-48 items-center justify-center rounded-lg bg-slate-100">
            <Text>A band across the whole padded column</Text>
          </div>
          <Card title="Button / Primary">
            <Text>Changed 0.4% in catppuccin-latte.</Text>
          </Card>
        </Stack>
      </FullBleedLayout>
    </DemoShell>
  ),
};

/** Shorter than the viewport: the title starts at the same x as on the long page. */
export const ShortPage: S = {
  render: () => (
    <DemoShell>
      <PageHeader title="About" />
      <Text>One short paragraph.</Text>
    </DemoShell>
  ),
};

/**
 * The page canvas and the type face come from the theme: switch the toolbar theme and the page
 * behind the card, the card that lifts off it and the sans and mono faces all follow, with no CSS in
 * the app.
 */
export const ThemeCanvas: S = {
  render: () => (
    <DemoShell>
      <PageHeader title="Canvas" description="The page behind the cards." />
      <Card title="On the canvas">
        <Text>
          Body text in the theme's sans face, and <Code>mono_in_the_theme_face</Code> beside it.
        </Text>
      </Card>
    </DemoShell>
  ),
};

const personal =
  "Overview Tasks Inbox Calendar Budget Habits Notes Reading Travel Health Journal Contacts Photos Files Goals Settings".split(
    " ",
  );

/**
 * A subnav of twelve links, far wider than the header. From `md` the row fades out on the side that
 * still has links; scroll it to the end and that fade goes. On a phone it is in the menu, all twelve
 * reachable (see `PhoneMenu`).
 */
export const OverflowingSubnav: S = {
  render: () => (
    <DemoShell
      subnav={
        <Tabs
          label="Personal"
          items={personal.map((label, i) => ({ label, href: `#${label}`, selected: i === 0 }))}
        />
      }
    >
      <PageHeader title="Personal" description="Too wide for one row; the row fades at its edge." />
    </DemoShell>
  ),
};

/**
 * On a phone (below `md`, 768 px) the header is one 56px row: the brand, the controls and a Menu
 * button. The `nav` and the `subnav` are in the menu it opens, so every link is reachable and the
 * page never scrolls sideways. It is a native `<details>`: Enter and Space open it, Tab walks into
 * the links, Escape closes it and returns to the button, and it works on a page that never hydrates.
 * Pick Phone (375) in the viewport toolbar and open it.
 */
export const PhoneMenu: S = {
  globals: { viewport: { value: "phone", isRotated: false } },
  render: () => (
    <DemoShell subnav={subnav} controls={<ColourSchemeToggle />}>
      <PageHeader title="Phone menu" description="Nav and subnav behind one button." />
      <Text>The header is the same height on every page.</Text>
    </DemoShell>
  ),
};

/** `menuLabel` names the phone menu's button, for an app in another language. */
export const MenuLabel: S = {
  globals: { viewport: { value: "phone", isRotated: false } },
  render: () => (
    <DemoShell subnav={subnav} menuLabel="Navigatie">
      <PageHeader title="Menu label" description="The button reads Navigatie." />
    </DemoShell>
  ),
};

const advisers = [
  { value: "a", label: "Ada Lovelace" },
  { value: "b", label: "Grace Hopper" },
];

/**
 * The three header slots, none with a wrapper or `className` from the app: `brand` is the logo and
 * name at the brand type with the logo gap, `nav` is a `Tabs` of links, and `controls` sits at the end of
 * the row, gap-2 and vertically centred. No child of `controls` shrinks, and the `Select` sizes to
 * its content, so the toggle keeps its square.
 */
export const HeaderSlots: S = {
  render: () => (
    <DemoShell
      controls={
        <>
          <Select aria-label="Adviser" defaultValue="a" items={advisers} />
          <ColourSchemeToggle />
        </>
      }
    >
      <PageHeader title="Header slots" description="Brand, nav and controls." />
    </DemoShell>
  ),
};

const pick = (label: string, items: { value: string; label: string }[]) => (
  <Select aria-label={label} defaultValue={items[0]?.value} items={items} />
);
const projectPicker = pick("Project", [
  { value: "web", label: "Web app" },
  { value: "api", label: "API" },
]);
const environmentPicker = pick("Environment", [
  { value: "production", label: "Production" },
  { value: "staging", label: "Staging" },
]);

/**
 * `menuControls`: pickers and actions that do not fit a phone row. From `md` the two Selects and
 * Sign out sit at the row's end, before `controls` (the theme toggle); below `md` they are at the
 * foot of the Menu, after the nav. They are rendered once, so a picker keeps its value at every width. Pick
 * Phone (375) in the viewport toolbar and open the Menu. Its nav is four links, so the row fits the
 * header's Container in any theme's fallback font, which the e2e relies on.
 */
export const MenuControls: S = {
  render: () => (
    <DemoShell
      navLabels={["Overview", "Builds", "Reviews", "Settings"]}
      controls={<ColourSchemeToggle />}
      menuControls={
        <>
          {projectPicker}
          {environmentPicker}
          <Button variant="outline">Sign out</Button>
        </>
      }
    >
      <PageHeader title="Menu controls" description="In the row from md, in the Menu on a phone." />
    </DemoShell>
  ),
};

/**
 * More `controls` than a phone row holds: below `md` they clip at the end of the row, and the Menu
 * button stays on screen beside them, so the nav is always reachable. Pickers like these belong in
 * `menuControls` (see `MenuControls`).
 */
export const CrowdedControls: S = {
  render: () => (
    <DemoShell
      controls={
        <>
          {projectPicker}
          {environmentPicker}
          <Button variant="outline">Sign out</Button>
        </>
      }
    >
      <PageHeader
        title="Crowded controls"
        description="The Menu button is never the one clipped."
      />
    </DemoShell>
  ),
};

/** A `Show from="sm"` in `controls`: the viewer's name shows from `sm` up and is gone on a phone, so the toggle keeps its place. Narrow the viewport to see it. */
export const HideBelow: S = {
  render: () => (
    <DemoShell
      controls={
        <>
          <Show from="sm">
            <Cluster gap="xs">
              <Avatar name="Ada Lovelace" size="sm" />
              <Text as="span">Ada Lovelace</Text>
            </Cluster>
          </Show>
          <ColourSchemeToggle />
        </>
      }
    >
      <PageHeader title="Hide below" description="The viewer chip shows from sm up." />
    </DemoShell>
  ),
};

/** `AppShellBrand`: a logo and a label inside one link, so the whole brand is the way home. */
export const LinkedBrand: S = {
  render: () => (
    <DemoShell
      brand={<AppShellBrand href="#" logo={<Avatar name="Quotes" size="sm" />} label="Quotes" />}
    >
      <PageHeader title="Linked brand" description="Logo and label are one link." />
    </DemoShell>
  ),
};

const squareLogo = (
  <svg viewBox="0 0 20 20" fill="currentColor">
    <rect x="2" y="2" width="16" height="16" rx="4" />
  </svg>
);

/** `logoSize`: `sm` (20px), `md` (24px, the default) and `lg` (32px); an `<img>` or `<svg>` logo fills the box. */
export const LogoSizes: S = {
  render: () => (
    <DemoShell brand={<AppShellBrand href="#" logoSize="sm" logo={squareLogo} label="Quotes" />}>
      <PageHeader title="Logo sizes" description="sm in the header; sm, md and lg below." />
      <Stack>
        {(["sm", "md", "lg"] as const).map((size) => (
          <AppShellBrand
            key={size}
            href="#"
            logoSize={size}
            logo={squareLogo}
            label={`Quotes, ${size}`}
          />
        ))}
      </Stack>
    </DemoShell>
  ),
};

/** `collapse`: below the `sm` breakpoint only the logo shows; the label is visually hidden and still names the link. Narrow the viewport to see it. */
export const CollapsedBrand: S = {
  render: () => (
    <DemoShell
      brand={
        <AppShellBrand href="#" logo={<Avatar name="Quotes" size="sm" />} label="Quotes" collapse />
      }
    >
      <PageHeader title="Collapsed brand" description="Logo only below sm." />
    </DemoShell>
  ),
};

/** The same brand drawn by the app's own router link, set once on a `LinkProvider` (here a stand-in `<a>`). */
export const RouterBrand: S = {
  render: () => (
    <LinkProvider
      link={({ href, ...rest }) => <a {...rest} href={`#${href}`} data-router={href} />}
    >
      <DemoShell
        brand={<AppShellBrand logo={<Avatar name="Quotes" size="sm" />} label="Quotes" href="/" />}
      >
        <PageHeader
          title="Router brand"
          description="Drawn by the app's router link through LinkProvider."
        />
      </DemoShell>
    </LinkProvider>
  ),
};

/**
 * `printChrome={false}`: on screen nothing changes. On paper the header and footer are gone and main
 * has no padding, so the page margin is `@page`'s. Try it with Print preview, or emulate print media.
 */
export const HiddenInPrint: S = {
  render: () => (
    <DemoShell footer="Hack Cove · MIT" printChrome={false}>
      <PageHeader title="Printed page" description="Only this prints." />
      <Text>The header and footer above and below are hidden in print.</Text>
    </DemoShell>
  ),
};

/**
 * `density="compact"`, set once on the shell: text, headings and controls inside are one type step
 * down, for an app's dense chrome. A site leaves it out and reads at 16px.
 */
export const Compact: S = {
  render: () => (
    <AppShell
      density="compact"
      brand={<span>Hack Cove</span>}
      nav={
        <Tabs
          label="Main"
          items={[
            { label: "Builds", href: "#builds", selected: true },
            { label: "Settings", href: "#settings" },
          ]}
        />
      }
    >
      <PageHeader title="Builds" description="Every build of every branch, one step down." />
      <Card title="Build 12">
        <Text>Compared against main: 3 changed, 1 new.</Text>
        <Caption>Started 2 minutes ago</Caption>
      </Card>
    </AppShell>
  ),
};
