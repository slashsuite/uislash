import type { Meta, StoryObj } from "@storybook/react-vite";
import { Text, Tooltip } from "@slashsuite/ui-react";
import * as examples from "../../../packages/ui-react/docs/examples/Tooltip.examples.js";

const meta: Meta = { title: "Feedback/Tooltip" };
export default meta;
type S = StoryObj;

/** A tooltip on a term, shown on hover, keyboard focus and a tap. Held open by focusing it. */
export const Default: S = {
  render: () => (
    <div className="px-6 pt-14 pb-6">
      <Text>
        Billed by <Tooltip text="Each person who can sign in counts once a month">seat</Tooltip>
      </Text>
    </div>
  ),
  play: ({ canvasElement }) => {
    canvasElement.querySelector<HTMLElement>("[tabindex='0']")?.focus();
  },
};

export const DoTooltip: S = {
  render: examples.DoTooltip,
};

export const DontTooltip: S = {
  render: examples.DontTooltip,
};
