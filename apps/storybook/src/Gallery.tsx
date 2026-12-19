import { Fragment, type ReactNode } from "react";
import {
  Breadcrumbs,
  Callout,
  Caption,
  Card,
  Checkbox,
  DateField,
  DateTimeField,
  Field,
  Fieldset,
  fromISODate,
  fromISODateTime,
  Markdown,
  Combobox,
  NumberField,
  Overline,
  Pagination,
  PageHeading,
  SectionHeading,
  SiteSearch,
  Stepper,
  Slider,
  Select,
  SubsectionHeading,
  Text,
} from "@slashsuite/ui-react";
import { GalleryBars } from "./GalleryBars";
import { GalleryMedia } from "./GalleryMedia";
import { GalleryShop } from "./GalleryShop";
import { GalleryControls } from "./GalleryControls";
import { GalleryButtons } from "./GalleryButtons";
import { GalleryBottomSheet } from "./GalleryBottomSheet";
import { GalleryChat } from "./GalleryChat";
import { GalleryChoice } from "./GalleryChoice";
import { GalleryData, GalleryDataTables } from "./GalleryData";
import { GalleryKeyValues } from "./GalleryKeyValues";
import { GalleryForm, GalleryNameField, GalleryNotes } from "./GalleryForm";
import { GalleryContainer, GalleryLayout } from "./GalleryLayout";
import { GalleryPills } from "./GalleryPills";
import { GallerySwitchers } from "./GallerySwitchers";
import { GalleryText } from "./GalleryText";
import { GalleryLinkedRows } from "./GalleryLinkedRows";
import { GalleryLinks } from "./GalleryLinks";
import { GalleryLoading } from "./GalleryLoading";
import { GalleryMorph } from "./GalleryMorph";
import {
  GalleryBleedPages,
  GalleryGridPages,
  GalleryPages,
  GalleryStatusPages,
} from "./GalleryPages";

import {
  GalleryAvatars,
  GalleryChips,
  GalleryCopy,
  GalleryDialogs,
  GalleryHeader,
  GalleryNavigationProgress,
  GalleryPageFade,
  GalleryToast,
} from "./GalleryBlocks";
import { CompactApp, TypeSpecimen } from "./typeSteps";

/**
 * One slice of the Gallery: a few blocks that sit together on the page. Overview / Gallery and
 * Overview / All themes draw them all in one page for people; the visual check shoots each slice on
 * its own (Overview / Gallery sections), because PixelSlash ends a build on a shot over 24.5 Mpx
 * (19140px tall at 1280 wide) and the whole page passed that. A new block goes into the slice it
 * belongs with; when a slice grows tall (the visual run names any shot near the limit), split it.
 */
export type GallerySection = { id: string; title: string; render: () => ReactNode };

export const gallerySections: GallerySection[] = [
  {
    id: "headings",
    title: "Headings",
    render: () => (
      <>
        <GalleryHeader />

        <div className="flex flex-col gap-2">
          <PageHeading>PageHeading</PageHeading>
          <SectionHeading>SectionHeading</SectionHeading>
          <SubsectionHeading>SubsectionHeading</SubsectionHeading>
          <Overline>Overline</Overline>
        </div>

        <div className="flex flex-col gap-2">
          <Text>
            Text with a{" "}
            <Text as="span" strong>
              strong run
            </Text>{" "}
            inside it.
          </Text>
          <Caption>Caption: fine print and metadata.</Caption>
        </div>
      </>
    ),
  },
  { id: "text", title: "Text", render: () => <GalleryText /> },
  {
    id: "type-steps",
    title: "Type steps",
    render: () => (
      <div className="flex flex-col gap-6">
        <TypeSpecimen />
        <CompactApp>
          <TypeSpecimen />
        </CompactApp>
      </div>
    ),
  },
  {
    id: "pills-and-bars",
    title: "Pills and bars",
    render: () => (
      <>
        <GalleryPills />

        <GalleryBars />
      </>
    ),
  },
  { id: "loading", title: "Loading", render: () => <GalleryLoading /> },
  {
    id: "data",
    title: "Data",
    render: () => (
      <>
        <Card title="Section" count={3}>
          <div className="flex flex-col gap-4">
            <Markdown md={"## What I did\n- **HC-42** shipped\n- plain item"} />
          </div>
        </Card>

        <GalleryData />
      </>
    ),
  },
  { id: "tables", title: "Tables", render: () => <GalleryDataTables /> },
  {
    id: "buttons",
    title: "Buttons and avatars",
    render: () => (
      <>
        <GalleryButtons />

        <GalleryAvatars />

        <GalleryMedia />

        <GalleryCopy />
      </>
    ),
  },
  {
    id: "fields",
    title: "Fields",
    render: () => (
      <>
        <div className="flex max-w-sm flex-col gap-3">
          <GalleryNameField />
          <GalleryNotes />
          <Select
            aria-label="Rating"
            defaultValue={5}
            items={[
              { value: String(5), label: "★★★★★ (5)" },
              { value: String(4), label: "★★★★ (4)" },
              { value: String(3), label: "★★★ (3)" },
              { value: String(2), label: "★★ (2)" },
              { value: String(1), label: "★ (1)" },
            ]}
          />
          <Checkbox label="Open now" defaultChecked />
          <DateField calendar label="Date of birth" defaultValue={fromISODate("1990-05-17")} />
          <DateField label="Visited on" hint="The day you were there." />
          <DateTimeField label="Arrives at" defaultValue={fromISODateTime("2026-11-29T14:05")} />
          <NumberField label="Quantity" defaultValue={2} minValue={1} width="sm" />
          <Combobox
            label="Country"
            defaultValue="nl"
            items={[
              { value: "nl", label: "Netherlands" },
              { value: "nz", label: "New Zealand" },
              { value: "za", label: "South Africa" },
            ]}
          />
          <Field label="Overlay opacity">
            <Slider
              defaultValue={0.6}
              min={0}
              max={1}
              step={0.05}
              formatOptions={{ style: "percent" }}
            />
          </Field>
          <Fieldset label="What is wrong?" error="Pick at least one.">
            <Checkbox label="Wrong hours" />
            <Checkbox label="Closed for good" />
          </Fieldset>
        </div>

        <GalleryForm />
      </>
    ),
  },
  {
    id: "choices",
    title: "Controls and choices",
    render: () => (
      <>
        <GalleryControls />

        <GalleryChoice />
      </>
    ),
  },
  {
    id: "navigation",
    title: "Navigation and notices",
    render: () => (
      <>
        <Breadcrumbs
          items={[
            { label: "Org", href: "#org" },
            { label: "Project", href: "#project" },
            "Build",
            "Snapshot",
          ]}
        />

        <Pagination label="Pages" page={3} pageCount={10} pageHref={(page) => `#page-${page}`} />

        <Stepper
          label="Rollout progress"
          steps={["Staff", "Approval", "Pilot", "All users"]}
          current={2}
          gates={{
            Approval: { state: "waiting", condition: "Waits for privacy approval." },
            "All users": { state: "locked", condition: "Unlocks after a successful pilot." },
          }}
        />

        <SiteSearch
          label="Search components"
          items={[
            { label: "Dialog", description: "A modal window.", href: "#dialog" },
            { label: "Tabs", description: "Switch a view in place.", href: "#tabs" },
          ]}
        />

        <Callout tone="warn" title="Draft.">
          This page has not yet been reviewed by a lawyer.
        </Callout>

        <GalleryLinks />

        <GalleryLinkedRows />

        <GalleryChips />

        <GallerySwitchers />
      </>
    ),
  },
  {
    id: "details",
    title: "Details and overlays",
    render: () => (
      <>
        <GalleryKeyValues />

        <GalleryChat />

        <GalleryPageFade />

        <GalleryMorph />

        <GalleryNavigationProgress />

        <GalleryToast />

        <GalleryDialogs />

        <GalleryBottomSheet />
      </>
    ),
  },
  {
    id: "layout",
    title: "Layout",
    render: () => (
      <>
        <GalleryLayout />

        <GalleryContainer />
      </>
    ),
  },
  { id: "marketing-and-shop", title: "Marketing and shop", render: () => <GalleryShop /> },
  { id: "page-layouts", title: "Page layouts", render: () => <GalleryPages /> },
  { id: "page-grids", title: "Grids and sidebars", render: () => <GalleryGridPages /> },
  { id: "page-bleed", title: "Full-bleed pages", render: () => <GalleryBleedPages /> },
  {
    id: "status-pages",
    title: "Status pages",
    render: () => (
      <>
        <GalleryStatusPages />

        <Text tone="muted">nothing here yet</Text>
      </>
    ),
  },
];

/** Every component in @slashsuite/ui-react, once each. Colour comes from the components and the theme only. */
export function Gallery() {
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      {gallerySections.map((section) => (
        <Fragment key={section.id}>{section.render()}</Fragment>
      ))}
    </div>
  );
}

/** One slice of the Gallery on its own, at the Gallery's width. */
export function GallerySlice({ id }: { id: string }) {
  const section = gallerySections.find((candidate) => candidate.id === id);
  if (section === undefined) throw new Error(`the Gallery has no section "${id}"`);
  return <div className="flex max-w-3xl flex-col gap-6">{section.render()}</div>;
}
