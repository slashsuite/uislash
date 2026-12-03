import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import {
  BottomSheet,
  Button,
  Cluster,
  ListRow,
  Pill,
  SectionHeading,
  Text,
  Stack,
} from "@slashsuite/ui-react";
import * as examples from "../../../packages/ui-react/docs/examples/BottomSheet.examples.js";

const meta: Meta = {
  title: "Feedback/BottomSheet",
  parameters: { layout: "fullscreen", bare: true },
};
export default meta;
type S = StoryObj;

const SNAPS = [0.25, 0.5, 0.9] as const;

const SHOPS = Array.from({ length: 20 }, (_, i) => ({
  name: `Shop ${i + 1}`,
  street: `${12 + i} Long Street`,
  km: (0.2 + i * 0.3).toFixed(1),
}));

const rows = (count: number) => (
  <Stack divided>
    {SHOPS.slice(0, count).map((shop) => (
      <ListRow key={shop.name} secondary={shop.street} trailing={`${shop.km} km`}>
        {shop.name}
      </ListRow>
    ))}
  </Stack>
);

/** The heading and the count, in `header`: they stay put while the list scrolls. */
const HEADER = (
  <>
    <SectionHeading>Shops nearby</SectionHeading>
    <Pill>20</Pill>
  </>
);

/**
 * A dummy full-screen view (a map) with pins that stay pressable behind the sheet, and the sheet in
 * the story's own state. The line at the top prints the snap and the height the sheet reported.
 */
function Shops({ start, inlineFrom }: { start: number; inlineFrom?: "md" | "lg" }) {
  const [snap, setSnap] = useState(start);
  const [height, setHeight] = useState<number | null>(null);
  const [pins, setPins] = useState(0);
  const sheet = (
    <BottomSheet
      label="Shops"
      snaps={SNAPS}
      snap={snap}
      onSnapChange={setSnap}
      onHeightChange={setHeight}
      inlineFrom={inlineFrom}
      header={HEADER}
      footer={<Button>Show all on the map</Button>}
    >
      {rows(20)}
    </BottomSheet>
  );
  return (
    <div
      className={
        inlineFrom
          ? "relative h-dvh overflow-hidden bg-slate-100 md:grid md:grid-cols-[1fr_24rem]"
          : "relative h-dvh overflow-hidden bg-slate-100"
      }
    >
      <div className="p-4">
        <Cluster>
          {["Pin A", "Pin B", "Pin C"].map((pin) => (
            <Button key={pin} variant="outline" size="sm" onClick={() => setPins((n) => n + 1)}>
              {pin}
            </Button>
          ))}
        </Cluster>
        <Text>
          Pins pressed: {pins}. Snap {snap + 1} of {SNAPS.length}
          {height === null ? "" : `, ${Math.round(height)}px`}.
        </Text>
      </div>
      {inlineFrom ? (
        // A flush sheet placed the way an app places it: the app pads the column it sits in.
        <div className="md:p-4">{sheet}</div>
      ) : (
        sheet
      )}
    </div>
  );
}

/** At its first snap over the view: the handle steps it up, a drag moves it, Escape brings it back. */
export const Default: S = { render: () => <Shops start={0} /> };

/** At its second snap: the list scrolls under the header, and the view behind is still pressable. */
export const Expanded: S = { render: () => <Shops start={1} /> };

/**
 * `inlineFrom="md"`: a sheet over the view on a phone, and from `md` up the same list in its own
 * column beside the view, in flow, with no handle.
 */
export const Inline: S = { render: () => <Shops start={0} inlineFrom="md" /> };

/** The view followed by more page, so the document itself can scroll: a fling in the body must not move it. */
export const ScrollingPage: S = {
  render: () => (
    <>
      <Shops start={0} />
      <div className="flex flex-col gap-3 p-6">
        {Array.from({ length: 30 }, (_, i) => (
          <Text key={i}>Page content below the view, line {i + 1}.</Text>
        ))}
      </div>
    </>
  ),
};

const docsView: S["decorators"] = [
  (Story) => (
    <examples.Frame>
      <Story />
    </examples.Frame>
  ),
];

export const DoHeader: S = {
  decorators: docsView,
  render: examples.DoHeader,
};

export const DontHeader: S = {
  decorators: docsView,
  render: examples.DontHeader,
};
