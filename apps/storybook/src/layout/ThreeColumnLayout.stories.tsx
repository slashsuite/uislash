import type { Meta, StoryObj } from "@storybook/react-vite";
import { layoutPage } from "../../../../packages/ui-react/docs/examples/DemoShell.js";
import * as examples from "../../../../packages/ui-react/docs/examples/ThreeColumnLayout.examples.js";

const meta: Meta = {
  title: "Page layouts/ThreeColumnLayout",
  parameters: { layout: "fullscreen", bare: true },
  beforeEach: layoutPage,
};
export default meta;
export const FullPage: StoryObj = { render: examples.FullPage };
export const DoWorkspace: StoryObj = { render: examples.DoWorkspace };
export const DontWorkspace: StoryObj = { render: examples.DontWorkspace };
