import type { Meta, StoryObj } from "@storybook/react-vite";
import { Breadcrumbs } from "@slashsuite/ui-react";
import * as examples from "../../../packages/ui-react/docs/examples/Breadcrumbs.examples.js";

const meta: Meta = { title: "Navigation/Breadcrumbs" };
export default meta;
type S = StoryObj;

export const DoTrail: S = {
  render: examples.DoTrail,
};

export const DontTrail: S = {
  render: examples.DontTrail,
};

export const DoHierarchy: S = {
  render: examples.DoHierarchy,
};

export const DontHierarchy: S = {
  render: examples.DontHierarchy,
};

const link = (href: string, label: string) => ({ label, href });

export const Two: S = {
  render: () => <Breadcrumbs items={[link("/", "Projects"), "Hack Cove"]} />,
};

export const Four: S = {
  render: () => (
    <Breadcrumbs
      items={[link("/", "Org"), link("/project", "Project"), link("/build", "Build"), "Snapshot"]}
    />
  ),
};

export const PlainParents: S = {
  render: () => <Breadcrumbs items={["Org", "Project", "Build", "Snapshot"]} />,
};

/** Too long for its row, the trail wraps: each long parent truncates and shows its whole name in a tooltip on hover or focus, and the current page is never cut. */
export const LongTruncates: S = {
  render: () => (
    <div className="flex w-72">
      <Breadcrumbs
        items={[
          link("/", "An organisation with a very long name"),
          link("/project", "A project whose name keeps going well past the width"),
          link("/build", "Build 2026-10-22"),
          "The snapshot you are looking at right now, with an even longer title",
        ]}
      />
    </div>
  ),
};

/** At a phone's width the trail wraps: each line starts with a crumb, and the line above ends with its separator. */
export const WrapsNarrow: S = {
  render: () => (
    <div className="flex max-w-[390px]">
      <Breadcrumbs
        items={[
          link("/", "Northwind Labs"),
          link("/project", "Checkout web"),
          link("/builds", "Builds"),
          link("/build", "Branch saved-payment-methods-v2"),
          "Payment step with a saved card selected, on a small phone",
        ]}
      />
    </div>
  ),
};

/** A crumb object links with `href`, an in-app one through the app's `LinkProvider`; the last links to this page with `aria-current="page"`. */
export const LinkCrumbs: S = {
  render: () => (
    <Breadcrumbs
      items={[
        { label: "Quotes", href: "/quotes" },
        { label: "Docs", href: "https://example.com/docs", external: true },
        { label: "Quote 12", href: "/quotes/12" },
      ]}
    />
  ),
};
