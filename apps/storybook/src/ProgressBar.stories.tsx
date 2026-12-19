import { expect, within } from "storybook/test";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { type BarTone, Caption, Cluster, Text, ProgressBar } from "@slashsuite/ui-react";
import * as examples from "../../../packages/ui-react/docs/examples/ProgressBar.examples.js";

const meta: Meta = { title: "Data/ProgressBar", parameters: { layout: "padded" } };
export default meta;
type S = StoryObj;

const tones: BarTone[] = ["accent", "positive", "warn", "danger"];

export const Default: S = {
  render: () => (
    <div className="max-w-sm">
      <ProgressBar value={60} label="Kitchen funded" />
    </div>
  ),
};

export const Tones: S = {
  render: () => (
    <div className="flex max-w-sm flex-col gap-3">
      {tones.map((tone, i) => (
        <ProgressBar key={tone} value={25 * (i + 1)} tone={tone} label={`${tone} progress`} />
      ))}
    </div>
  ),
};

export const Sizes: S = {
  render: () => (
    <div className="flex max-w-sm flex-col gap-3">
      <ProgressBar value={45} size="sm" label="sm, 6px" />
      <ProgressBar value={45} label="md, 8px (the default)" />
      <ProgressBar value={45} size="lg" label="lg, 12px" />
    </div>
  ),
};

export const Bounds: S = {
  render: () => (
    <div className="flex max-w-sm flex-col gap-3">
      <ProgressBar value={0} label="Empty" />
      <ProgressBar value={3} max={12} label="Three of twelve" />
      <ProgressBar value={140} tone="positive" label="Over, held at full" />
    </div>
  ),
};

export const DoProgress: S = {
  render: examples.DoProgress,
};

export const DontProgress: S = {
  render: examples.DontProgress,
};

export const DoScale: S = {
  render: examples.DoScale,
};

export const DontScale: S = {
  render: examples.DontScale,
};

/** While `loading` the bar is one bone, since 0 is a real value. */
export const Loading: StoryObj<{ loading: boolean }> = {
  args: { loading: true },
  render: ({ loading }) => (
    <div className="max-w-md">
      <ProgressBar loading={loading} value={60} label="Upload" />
    </div>
  ),
};

export const DoGoal: S = { render: examples.DoGoal };
export const DontGoal: S = { render: examples.DontGoal };

const rows = [
  ["Orders through the new checkout", 60, 35, 80],
  ["Sign-ups completed online", 85, 60, 75],
  ["Requests answered in a day", 72, 50, 90],
  ["Returns processed in a week", 50, 65, 85],
] as const;

function row(name: string, value: number, baseline?: number, goal?: number) {
  return (
    <li key={name}>
      <Cluster justify="between">
        <Text as="span">{name}</Text>
        <Caption as="span">{value}%</Caption>
      </Cluster>
      <ProgressBar
        label={name}
        value={value}
        {...(baseline !== undefined && {
          baseline: { value: baseline, label: `Baseline ${baseline}%` },
        })}
        {...(goal !== undefined && { goal: { value: goal, label: `Goal ${goal}%` } })}
      />
    </li>
  );
}

export const Markers: S = {
  render: () => (
    <ul className="flex max-w-sm flex-col gap-4">
      {row("Orders filled", 55, undefined, 75)}
      {row("Orders shipped", 65, 40)}
      {row("Orders delivered", 60, 35, 80)}
      {row("Ahead of goal", 90, 45, 85)}
      {row("Goal beyond the scale", 70, 50, 110)}
      {row("Starting from zero", 40, 0, 65)}
      {row("Matching baseline and goal", 45, 70, 70)}
    </ul>
  ),
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    await expect(page.getByText("Baseline 35%")).toBeVisible();
    await expect(page.getByText("Goal 80%")).toBeVisible();
    await expect(
      page.getByRole("progressbar", { name: "Orders delivered" }),
    ).toHaveAccessibleDescription("Baseline 35% Goal 80%");
  },
};

export const MarkerList: S = {
  render: () => (
    <ul className="flex max-w-md flex-col gap-4">
      {rows.map(([name, value, baseline, goal]) => row(name, value, baseline, goal))}
    </ul>
  ),
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    await expect(page.getAllByRole("progressbar")).toHaveLength(4);
    await Promise.all(
      rows.map(([name, , baseline, goal]) =>
        expect(page.getByRole("progressbar", { name })).toHaveAccessibleDescription(
          `Baseline ${baseline}% Goal ${goal}%`,
        ),
      ),
    );
  },
};
