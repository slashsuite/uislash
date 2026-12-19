import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { TextDiff, type TextDiffLine } from "@slashsuite/ui-react";
import * as examples from "../../../packages/ui-react/docs/examples/TextDiff.examples.js";

const meta: Meta = { title: "Text/TextDiff" };
export default meta;
type S = StoryObj;

const lines: readonly TextDiffLine[] = [
  { change: "unchanged", text: "Export a monthly report as PDF." },
  { change: "removed", text: "Send the report to every team lead by email." },
  { change: "added", text: "Post the report to the shared reports page." },
  { change: "added", text: "Keep each report for twelve months." },
  { change: "unchanged", text: "Show totals per region." },
];

export const Default: S = {
  render: () => <TextDiff label="Scope, version 2 to 3" lines={lines} />,
  play: async ({ canvasElement }) => {
    const figure = within(canvasElement).getByRole("figure", { name: "Scope, version 2 to 3" });
    const items = within(figure).getAllByRole("listitem");
    await expect(items).toHaveLength(5);
    await expect(
      within(figure).getByText("Send the report to every team lead by email."),
    ).toHaveTextContent(/^Removed: Send the report to every team lead by email\.$/);
    await expect(
      within(figure).getByText("Post the report to the shared reports page."),
    ).toHaveTextContent(/^Added: Post the report to the shared reports page\.$/);
  },
};
export const LongLines: S = {
  render: () => (
    <div className="max-w-xs">
      <TextDiff
        lines={[
          {
            change: "removed",
            text: "Send the report to every team lead by email after the regional totals have been checked and approved.",
          },
          {
            change: "added",
            text: "https://reports.example.com/archive/monthlyreportsforallsalesregionsfromjanuarythroughdecember.pdf",
          },
        ]}
      />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const figure = within(canvasElement).getByRole("figure");
    await expect(figure.scrollWidth).toBeLessThanOrEqual(figure.clientWidth);
  },
};
export const OnlyAdded: S = {
  render: () => (
    <TextDiff
      lines={[
        { change: "added", text: "Post the report to the shared reports page." },
        { change: "added", text: "Keep each report for twelve months." },
        { change: "added", text: "Show totals per region." },
      ]}
    />
  ),
};
export const Labels: S = {
  render: () => (
    <TextDiff label="Scope, version 2 to 3" lines={lines} removedLabel="Out" addedLabel="In" />
  ),
};
export const DoChange: S = { render: examples.DoChange };
export const DontChange: S = { render: examples.DontChange };
