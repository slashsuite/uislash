import type { Meta, StoryObj } from "@storybook/react-vite";
import { Cluster, Pill } from "@slashsuite/ui-react";
import * as examples from "../../../packages/ui-react/docs/examples/Pill.examples.js";

const meta: Meta = { title: "Content/Pill" };
export default meta;
type S = StoryObj;

export const DoStatus: S = {
  render: examples.DoStatus,
};

export const DontStatus: S = {
  render: examples.DontStatus,
};

/** `title` is the tooltip, for the detail a short label leaves out, shown on hover, keyboard focus and a tap. It is not a place for anything a reader must see. */
export const WithTitle: S = {
  render: () => (
    <Cluster>
      <Pill tone="positive" dot title="Accepted on 12 Oct by Ada Lovelace">
        Accepted
      </Pill>
      <Pill href="#flakes" tone="warn" round title="3 stories changed between the last two builds">
        3 flaky
      </Pill>
    </Cluster>
  ),
};

export const DoLink: S = {
  render: examples.DoLink,
};

export const DontLink: S = {
  render: examples.DontLink,
};

export const DoIcon: S = {
  render: examples.DoIcon,
};

export const DontIcon: S = {
  render: examples.DontIcon,
};

/** `icon` leads the text where `dot` would, at every size and on a two-tone, link, button or removable pill. With both set, the icon is drawn. */
export const WithIcon: S = {
  render: () => (
    <Cluster>
      <Pill size="sm" icon="branch">
        main
      </Pill>
      <Pill icon="check" tone="positive" dot>
        Passed
      </Pill>
      <Pill size="lg" icon="alert" tone="danger" round>
        Failed
      </Pill>
      <Pill icon="speed" name="Build" tone="info">
        42 s
      </Pill>
      <Pill icon="review" href="#review" tone="warn">
        In review
      </Pill>
      <Pill icon="refresh" onClick={() => undefined} tone="accent">
        Rerun
      </Pill>
      <Pill icon="page" onRemove={() => undefined}>
        invoice.pdf
      </Pill>
    </Cluster>
  ),
};

/** `name` makes a two-tone `name: value` pill: the name keeps the tone's tint and the children, the value, sit on the surface beside it. Keep the name to a word or two. */
export const TwoTone: S = {
  render: () => (
    <Cluster>
      <Pill name="Weight">72 kg</Pill>
      <Pill name="Sleep" tone="info" round>
        7 h 20 min
      </Pill>
      <Pill name="Mood" tone="positive" dot>
        Good
      </Pill>
      <Pill name="Pain" tone="danger" href="#pain">
        3 / 10
      </Pill>
    </Cluster>
  ),
};

/** `onRemove` adds an x button after the text, named by `removeLabel`. On a link or button pill the x is a button beside it, not inside it. */
export const Removable: S = {
  render: () => (
    <Cluster>
      <Pill onRemove={() => undefined} removeLabel="Remove tag Urgent" tone="warn">
        Urgent
      </Pill>
      <Pill
        onClick={() => undefined}
        onRemove={() => undefined}
        removeLabel="Remove invoice.pdf"
        tone="info"
        round
      >
        invoice.pdf
      </Pill>
      <Pill href="#a" onRemove={() => undefined} removeLabel="Remove report.pdf" name="File">
        report.pdf
      </Pill>
    </Cluster>
  ),
};

/** `size` steps the text: `sm` for a dense row, `md` (the default), `lg` beside a heading. */
export const Sizes: S = {
  render: () => (
    <Cluster>
      <Pill size="sm" tone="positive">
        Paid
      </Pill>
      <Pill tone="positive">Paid</Pill>
      <Pill size="lg" tone="positive">
        Paid
      </Pill>
      <Pill size="sm" name="Weight">
        72 kg
      </Pill>
      <Pill size="lg" name="Weight">
        72 kg
      </Pill>
    </Cluster>
  ),
};

/** A titled Pill takes a tab stop, and its title shows as a tooltip on focus, hover and a tap. Held open by focusing it. */
export const TitleTooltip: S = {
  render: () => (
    <div className="px-6 pt-14 pb-6">
      <Pill tone="positive" dot title="Accepted on 12 Oct by Ada Lovelace">
        Accepted
      </Pill>
    </div>
  ),
  play: ({ canvasElement }) => {
    canvasElement.querySelector<HTMLElement>("[tabindex]")?.focus();
  },
};

export const Pills: S = {
  render: () => (
    <div className="flex gap-2">
      <Pill>neutral</Pill>
      <Pill tone="warn">warn</Pill>
      <Pill tone="positive">positive</Pill>
      <Pill tone="info">info</Pill>
      <Pill tone="danger">danger</Pill>
      <Pill tone="accent">accent</Pill>
    </div>
  ),
};

/** `href` makes a Pill a link (an in-app one through the app's router `<Link>`), `onClick` a button: all with a hover dim and the focus ring. */
export const PillsInteractive: S = {
  render: () => (
    <div className="flex items-center gap-2">
      <Pill href="#flakes" tone="warn" round>
        flaky
      </Pill>
      <Pill href="/flakes" tone="accent">
        router link
      </Pill>
      <Pill onClick={() => undefined} tone="info" dot>
        button
      </Pill>
    </div>
  ),
};

export const PillsRound: S = {
  render: () => (
    <div className="flex gap-2">
      <Pill round>neutral</Pill>
      <Pill tone="warn" round>
        warn
      </Pill>
      <Pill tone="positive" round>
        positive
      </Pill>
      <Pill tone="info" round>
        info
      </Pill>
      <Pill tone="danger" round>
        danger
      </Pill>
      <Pill tone="accent" round>
        accent
      </Pill>
      <Pill tone="info" round dot>
        sky
      </Pill>
    </div>
  ),
};

export const PillsWithDot: S = {
  render: () => (
    <div className="flex gap-2">
      <Pill dot>neutral</Pill>
      <Pill tone="warn" dot>
        warn
      </Pill>
      <Pill tone="positive" dot>
        positive
      </Pill>
      <Pill tone="info" dot>
        info
      </Pill>
      <Pill tone="danger" dot>
        danger
      </Pill>
      <Pill tone="accent" dot>
        accent
      </Pill>
    </div>
  ),
};

type Loading = StoryObj<{ loading: boolean }>;

/** A pill with no text yet is a bone of its size; one with its text draws it. */
export const Loading: Loading = {
  args: { loading: true },
  render: ({ loading }) => (
    <Cluster>
      <Pill loading={loading} tone="positive">
        {loading ? undefined : "Paid"}
      </Pill>
      <Pill loading={loading} round>
        {loading ? undefined : "Draft"}
      </Pill>
      <Pill loading={loading} size="lg">
        {loading ? undefined : "Overdue"}
      </Pill>
    </Cluster>
  ),
};
