import type { ReactNode } from "react";
import {
  ArticleLayout,
  Button,
  Card,
  CardGrid,
  CardGridRow,
  CardGridSpan,
  CenteredLayout,
  DocsLayout,
  ErrorPage,
  Forbidden,
  FullBleedLayout,
  Maintenance,
  Tabs,
  NotFound,
  Offline,
  Overline,
  ProseLayout,
  SidebarLayout,
  SideColumn,
  StickyBar,
  Text,
} from "@slashsuite/ui-react";
import { DemoShell } from "../../../packages/ui-react/docs/examples/DemoShell.js";
import { InboxPage, DetailPage, FormPage, ListPage, ProsePage, StatTiles } from "./layout/pages";

/** An AppShell in a box that scrolls under its sticky header; `bleed` is for the full-height layouts. */
function PageBox({
  label,
  bleed = false,
  children,
}: {
  label: string;
  bleed?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <Overline>{label}</Overline>
      <div className="h-96 overflow-y-auto rounded-xl border border-slate-200">
        <DemoShell bleed={bleed}>{children}</DemoShell>
      </div>
    </div>
  );
}

/** A list page, its detail page, then a form: they share one left edge and one first-block y. */
export function PageSequence() {
  return (
    <div className="flex flex-col gap-6">
      <PageBox label="List">
        <ListPage />
      </PageBox>
      <PageBox label="Detail">
        <DetailPage />
      </PageBox>
      <PageBox label="ThreeColumnLayout">
        <InboxPage />
      </PageBox>
      <PageBox label="Form">
        <FormPage />
      </PageBox>
    </div>
  );
}

/** The layouts for a `bleed` shell: FullBleedLayout, plain and padded, a StickyBar on its own and CenteredLayout. */
export function GalleryBleedPages() {
  return (
    <div className="flex flex-col gap-6">
      <PageBox label="FullBleedLayout" bleed>
        <FullBleedLayout aside={<Text>Panel</Text>}>
          <div className="flex h-full min-h-48 items-center justify-center bg-slate-100">
            <Text>Fills the width</Text>
          </div>
        </FullBleedLayout>
      </PageBox>
      <PageBox label="FullBleedLayout padded" bleed>
        <FullBleedLayout padded aside={<Text>Panel</Text>}>
          <Card title="Padded canvas">
            <Text>Given the other layouts' page padding.</Text>
          </Card>
        </FullBleedLayout>
      </PageBox>
      <PageBox label="StickyBar" bleed>
        <StickyBar>
          <Text strong>Sticks under the header</Text>
        </StickyBar>
        <div className="p-4">
          <Text>The page scrolls under the bar.</Text>
        </div>
      </PageBox>
      <PageBox label="CenteredLayout">
        <CenteredLayout title="Sign in" description="Use your Hack Cove account.">
          <Button>Continue</Button>
        </CenteredLayout>
      </PageBox>
    </div>
  );
}

/** The page sequence, then ProseLayout in its two widths, then ArticleLayout. */
export function GalleryPages() {
  return (
    <div className="flex flex-col gap-6">
      <PageSequence />
      <PageBox label="ProseLayout">
        <ProsePage />
      </PageBox>
      <PageBox label="ProseLayout width wide">
        <ProseLayout width="wide" title="Pricing" description="Pay for what you review.">
          <StatTiles columns={3} />
        </ProseLayout>
      </PageBox>
      <PageBox label="ArticleLayout">
        <ArticleLayout
          title="Brewing a pale ale at home"
          description="Everything you need for a first brew."
          author="Sam Mokoena"
          date="12 November 2026"
          readingTime="6 min read"
          related={["Stout in a weekend", "Your first lager"].map((title) => (
            <Card key={title} title={title}>
              <Text>A recipe and the kit that brews it.</Text>
            </Card>
          ))}
        >
          <Text>Heat the water to 67°C, stir in the grain and hold it there for an hour.</Text>
        </ArticleLayout>
      </PageBox>
    </div>
  );
}

/** SideColumn at its default width with a folded aside, and at `asideWidth="third"`. */
function SideColumnBoxes() {
  return (
    <>
      <PageBox label="SideColumn">
        <SideColumn
          aside={
            <Card title="Reply agent">
              <Text>A 24rem column when both columns fit.</Text>
            </Card>
          }
          asideLabel="Ask the reply agent"
          fold
        >
          <Card title="Thread">
            <Text>The main area takes the room left.</Text>
          </Card>
        </SideColumn>
      </PageBox>
      <PageBox label="SideColumn third">
        <SideColumn
          asideWidth="third"
          aside={
            <Card title="Facts">
              <Text>One third when both columns fit.</Text>
            </Card>
          }
        >
          <Card title="Record">
            <Text>Two thirds when both columns fit.</Text>
          </Card>
        </SideColumn>
      </PageBox>
    </>
  );
}

/** CardGrid's `align="regions"`, `CardGridRow` and `minColumns`, in a shell box. */
function GridRegions() {
  return (
    <PageBox label="CardGrid align regions, a full row, two on a phone">
      <CardGrid columns={3} align="regions" minColumns={2}>
        <CardGridRow>
          <Card title="Plans" dashed>
            <Text>CardGridRow: one card across the row.</Text>
          </Card>
        </CardGridRow>
        <Card title="Free" footer={<Text>Footer</Text>}>
          <Text>One line.</Text>
        </Card>
        <Card title="Studio, for small teams who ship every week" footer={<Text>Footer</Text>}>
          <Text>Its body starts level with the others.</Text>
        </Card>
        <Card title="Agency" footer={<Text>Footer</Text>}>
          <Text>One line.</Text>
        </Card>
      </CardGrid>
    </PageBox>
  );
}

/** A `CardGridSpan` beside a card, in a shell box. */
function GridSpan() {
  return (
    <PageBox label="CardGrid with a span">
      <CardGrid columns={3}>
        <CardGridSpan from="sm">
          <Card title="Enterprise" footer={<Text>Footer</Text>}>
            <Text>CardGridSpan: two columns wide.</Text>
          </Card>
        </CardGridSpan>
        <Card title="Schools" footer={<Text>Footer</Text>}>
          <Text>One line.</Text>
        </Card>
      </CardGrid>
    </PageBox>
  );
}

/** The CardGrid layouts and SidebarLayout, each in a shell box. */
export function GalleryGridPages() {
  return (
    <div className="flex flex-col gap-6">
      <PageBox label="CardGrid">
        <StatTiles columns={4} />
      </PageBox>
      <GridSpan />
      <PageBox label="CardGrid columns auto, align start">
        <CardGrid columns="auto" minWidth="sm" align="start">
          <Card title="Dashboard">
            <Text>One line.</Text>
          </Card>
          <Card title="Settings">
            <Text>
              A longer note that wraps onto a few lines, so this card is taller than its neighbours.
            </Text>
          </Card>
          <Card title="Billing" footer={<Text>Footer</Text>}>
            <Text>One line.</Text>
          </Card>
        </CardGrid>
      </PageBox>
      <GridRegions />
      <PageBox label="SidebarLayout">
        <SidebarLayout
          aside={
            <Tabs
              orientation="vertical"
              label="Organisations"
              items={[
                { label: "Hack Cove", href: "#hc", selected: true },
                { label: "Acme", href: "#acme" },
              ]}
            />
          }
        >
          <Text>The canvas.</Text>
        </SidebarLayout>
      </PageBox>
      <PageBox label="SidebarLayout, current link low in a long rail">
        <SidebarLayout
          asideLabel="All sections"
          aside={
            <Tabs
              orientation="vertical"
              label="Sections"
              items={Array.from({ length: 60 }, (_, i) => ({
                label: `Section ${i + 1}`,
                href: `#section-${i + 1}`,
                selected: i === 44,
              }))}
            />
          }
        >
          <Text>Section 45, scrolled into view in the rail.</Text>
        </SidebarLayout>
      </PageBox>
      <PageBox label="DocsLayout">
        <DocsLayout
          nav={[
            { title: "Guides", items: [{ label: "Install", href: "#install", selected: true }] },
          ]}
          asideLabel="Docs"
          title="Install"
          contents={[
            { id: "gallery-setup", label: "Setup", level: 2 },
            { id: "gallery-keys", label: "Keys", level: 3 },
          ]}
          current="gallery-setup"
          next={{ label: "First build", href: "#first-build" }}
        >
          <Text>The article.</Text>
        </DocsLayout>
      </PageBox>
      <SideColumnBoxes />
    </div>
  );
}

/** The status pages: NotFound, ErrorPage, Offline, Maintenance and Forbidden. */
export function GalleryStatusPages() {
  return (
    <div className="flex flex-col gap-6">
      <PageBox label="NotFound">
        <NotFound />
      </PageBox>
      <PageBox label="ErrorPage">
        <ErrorPage detail="Request 4f2a91 failed" onRetry={() => {}} />
      </PageBox>
      <PageBox label="Offline">
        <Offline onRetry={() => {}} />
      </PageBox>
      <PageBox label="Maintenance">
        <Maintenance />
      </PageBox>
      <PageBox label="Forbidden">
        <Forbidden />
      </PageBox>
    </div>
  );
}
