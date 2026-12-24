import { useState } from "react";
import { suiteGroups, suiteTools, mark } from "./suite.js";
import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  AppShell,
  AppShellBrand,
  Button,
  Card,
  Cluster,
  ColourSchemeToggle,
  FullBleedLayout,
  PageHeader,
  Show,
  Stack,
  Tabs,
  ThreeColumnLayout,
} from "@slashsuite/ui-react";
import { layoutPage } from "../../../../packages/ui-react/docs/examples/DemoShell.js";

/** The header's nav measured against its row: the visual check shoots it at 1280, where it fits. */
const meta: Meta = {
  title: "Layout/AppShell",
  parameters: { layout: "fullscreen", bare: true },
  beforeEach: layoutPage,
};
export default meta;
type S = StoryObj;

const tenLinks = [
  "Overview",
  "Builds",
  "Snapshots",
  "Reviews",
  "Projects",
  "Members",
  "Baselines",
  "Billing",
  "Audit",
  "Settings",
];

/**
 * A nav of ten links, too wide for the row at a tablet's width. From `md` the nav sits in the row
 * while it fits; when it does not, it folds into the Menu, as on a phone, and comes back once the
 * screen is wide enough. Pick Tablet in the viewport toolbar to see the Menu, then go back to the
 * full width to see the links return.
 */
export const NavFolds: S = {
  render: () => (
    <AppShell
      brand={<AppShellBrand href="#" label="Hack Cove" />}
      nav={
        <Tabs
          label="Main"
          items={tenLinks.map((label, i) => ({ label, href: `#${label}`, selected: i === 0 }))}
        />
      }
      controls={<ColourSchemeToggle />}
    >
      <PageHeader
        title="Overview"
        description="Ten links: in the row when they fit, else in the Menu."
      />
    </AppShell>
  ),
};

/**
 * The same ten links with a `subnav` and a Sign out in `menuControls`. When the nav folds, Sign out
 * folds with it, at the foot of the Menu; the subnav is its own row and never folds. From `md`, Tab
 * goes brand, nav, Sign out, the theme toggle: the order the row shows.
 */
export const NavFoldsWithSubnav: S = {
  render: () => (
    <AppShell
      brand={<AppShellBrand href="#" label="Hack Cove" />}
      nav={
        <Tabs
          label="Main"
          items={tenLinks.map((label, i) => ({ label, href: `#${label}`, selected: i === 0 }))}
        />
      }
      menuControls={<Button variant="outline">Sign out</Button>}
      controls={<ColourSchemeToggle />}
      subnav={
        <Tabs
          label="Section"
          items={["Summary", "Runs", "Artifacts"].map((label, i) => ({
            label,
            href: `#${label}`,
            selected: i === 0,
          }))}
        />
      }
    >
      <PageHeader
        title="Overview"
        description="The nav and Sign out fold into the Menu; the subnav row stays."
      />
    </AppShell>
  ),
};

const tools = [
  { label: "Builds", fill: "#2563eb" },
  { label: "Shots", fill: "#db2777" },
  { label: "Flows", fill: "#16a34a" },
  { label: "Docs", fill: "#ca8a04" },
  { label: "Status", fill: "#0891b2" },
  { label: "Billing", fill: "#7c3aed" },
];

/** The suite's tools as tabs with their marks, quiet but for the current one. */
const toolTabs = (names: readonly { label: string; fill: string }[]) => (
  <Tabs
    label="Main"
    quietMarks
    items={names.map(({ label, fill }, i) => ({
      label: (
        <Cluster as="span" gap="xs">
          {mark(fill)}
          {label}
        </Cluster>
      ),
      href: `#${label}`,
      selected: i === 1,
    }))}
  />
);

const pages = (
  <Tabs
    label="Section"
    items={["Latest", "Branches", "Baselines", "Audit"].map((label, i) => ({
      label,
      href: `#${label}`,
      selected: i === 0,
    }))}
  />
);

/**
 * `subnavPlacement="row"`: from 1440px (the row step) the subnav sits in the header's one row, after
 * the nav and behind a divider, so the header stays 57px tall; from `md` to the step it is a second
 * row, as placed below. The tools' marks are quiet (`quietMarks`) but for the current tool. On a
 * phone the subnav is in the Menu, as with the default placement.
 */
export const SubnavInRow: S = {
  render: () => (
    <AppShell
      bleed="full"
      brand={<AppShellBrand href="#" label="Hack Cove" />}
      nav={toolTabs(tools)}
      subnav={pages}
      subnavPlacement="row"
      controls={<ColourSchemeToggle />}
    >
      <FullBleedLayout padded>
        <PageHeader title="Shots" description="One header row: the tools, then the tool's pages." />
      </FullBleedLayout>
    </AppShell>
  ),
};

/**
 * The same header in a contained width with more tools than fit: the tools fold into the Menu and the
 * subnav stays, in the row from 1440px and the second row below it. The subnav never folds.
 */
export const SubnavInRowFolds: S = {
  render: () => (
    <AppShell
      brand={<AppShellBrand href="#" label="Hack Cove" />}
      nav={toolTabs([
        ...tools,
        { label: "Releases", fill: "#ea580c" },
        { label: "Incidents", fill: "#dc2626" },
        { label: "Analytics", fill: "#4f46e5" },
      ])}
      subnav={pages}
      subnavPlacement="row"
      controls={<ColourSchemeToggle />}
    >
      <PageHeader title="Shots" description="The tools fold into the Menu; the pages stay." />
    </AppShell>
  ),
};

/**
 * A suite site's header, with the labels and widths of a real one: the brand's name hides from `md`
 * to `lg`, the tools' marks show from `lg`, and the tool's five pages are the subnav, placed in the
 * row. From 1440px (the row step) it is one row; below it the pages are a second row, so a page that
 * never hydrates shows every link from `md` with no scrolling.
 */
export const SuiteHeader: S = {
  render: () => (
    <AppShell
      bleed="full"
      brand={
        <AppShellBrand
          href="#"
          logo={mark("#0f172a")}
          label={<span className="md:sr-only lg:not-sr-only">slashslash.build</span>}
        />
      }
      nav={
        <Tabs
          label="Tools"
          quietMarks
          items={suiteTools.map(({ label, fill }) => ({
            label: (
              <Cluster as="span" gap="xs" wrap={false}>
                <Show from="lg" as="span">
                  {mark(fill)}
                </Show>
                {label}
              </Cluster>
            ),
            href: `#${label}`,
            selected: label === "PixelSlash",
          }))}
        />
      }
      subnav={
        <Tabs
          label="PixelSlash"
          items={["Overview", "How it works", "Compare", "Pricing", "Docs"].map((label, i) => ({
            label,
            href: `#${label}`,
            selected: i === 0,
          }))}
        />
      }
      subnavPlacement="row"
      controls={<ColourSchemeToggle size="sm" />}
    >
      <FullBleedLayout padded>
        <PageHeader
          title="PixelSlash"
          description="The suite's header: tools, then the tool's pages."
        />
      </FullBleedLayout>
    </AppShell>
  ),
};

/** A page long enough to scroll well past the rail, so the rail is seen to stick. */
const builds = Array.from({ length: 20 }, (_, i) => `Build ${140 - i}`);

/**
 * The suite's tools as a `sidenav`: the header keeps the brand and the toggle, and the tools and
 * their pages are a rail left of the page from `lg`, each tool a group that opens and closes, the
 * current one (PixelSlash) open. Below `lg` the rail is in the Menu. Twelve links in all.
 */
export const SuiteSidebar: S = {
  render: () => (
    <AppShell
      bleed="full"
      brand={<AppShellBrand href="#" logo={mark("#0f172a")} label="slashslash.build" />}
      sidenav={suiteGroups}
      controls={<ColourSchemeToggle size="sm" />}
    >
      <FullBleedLayout>
        <Stack gap="xl">
          <PageHeader
            title="PixelSlash"
            description="The suite in a rail: each tool and its pages, the current tool open."
            actions={<Button>Start a build</Button>}
          />
          <Stack gap="md">
            {builds.map((build) => (
              <Card key={build} title={build}>
                Every story in every theme, shot and compared with the baseline on main. A change
                that moves a pixel waits for a review; one that moves none passes on its own.
              </Card>
            ))}
          </Stack>
        </Stack>
      </FullBleedLayout>
    </AppShell>
  ),
};

function SharedRailPage() {
  const [view, setView] = useState<"overview" | "history" | "compare">("overview");
  return (
    <AppShell
      bleed="full"
      brand={<AppShellBrand href="#" logo={mark("#0f172a")} label="slashslash.build" />}
      sidenav={suiteGroups}
      sidenavOpen="all"
      sidenavHeader={<strong>Workspace</strong>}
      sidenavFooter={<Button href="#settings">Settings</Button>}
      sidenavDivider
      printChrome={false}
      footer="All systems operational"
    >
      <Stack gap="lg">
        <PageHeader
          title="PixelSlash"
          actions={
            <Cluster>
              <Button onClick={() => setView("history")}>Build history</Button>
              <Button onClick={() => setView("compare")}>Compare builds</Button>
            </Cluster>
          }
        />
        {view === "history" &&
          builds.map((build) => (
            <Card key={build} title={build}>
              Compared with the baseline on main.
            </Card>
          ))}
        {view === "compare" && (
          <ThreeColumnLayout
            left="Baseline"
            right="Changes"
            leftLabel="Previous build"
            rightLabel="New build"
          >
            Comparison
          </ThreeColumnLayout>
        )}
      </Stack>
    </AppShell>
  );
}

export const SharedRail: S = { render: () => <SharedRailPage /> };
