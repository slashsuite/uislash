import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, within } from "storybook/test";
import { CardGrid, SignOff, type SignOffDecision } from "@slashsuite/ui-react";
import * as examples from "../../../packages/ui-react/docs/examples/SignOff.examples.js";

const meta: Meta = { title: "Forms/SignOff" };
export default meta;
type S = StoryObj;

const plan = { role: "Product owner", person: "Sam Lee", subject: "Release plan", version: "v3" };
const signed = { by: "Ana Diaz", version: "v3", date: "12 March 2026", dateTime: "2026-03-12" };
const actions = { onApprove: fn(), onRefuse: fn(), onSendBack: fn() };
const refused = { ...signed, outcome: "refused", reason: "Add the costs." } as const;

export const Waiting: S = { render: () => <SignOff {...plan} {...actions} /> };
export const Approved: S = {
  render: () => <SignOff {...plan} decision={{ ...signed, outcome: "approved" }} />,
};
export const Refused: S = { render: () => <SignOff {...plan} decision={refused} /> };
export const SentBack: S = {
  render: () => (
    <SignOff
      {...plan}
      decision={{ ...signed, outcome: "sentBack", reason: "Name the delivery team." }}
    />
  ),
};
export const Stale: S = {
  render: () => <SignOff {...plan} {...actions} decision={{ ...refused, version: "v2" }} />,
};
export const SideBySide: S = {
  render: () => (
    <CardGrid columns={2}>
      <SignOff {...plan} decision={{ ...signed, by: "Sam Lee", outcome: "approved" }} />
      <SignOff
        role="Privacy officer"
        person="Ana Diaz"
        subject="Privacy pack"
        version="v3"
        {...actions}
      />
    </CardGrid>
  ),
};
export const Blocked: S = {
  render: () => (
    <SignOff {...plan} {...actions} approveDisabledReason="Complete the checks first." />
  ),
};
export const Loading: S = { render: () => <SignOff {...plan} loading /> };
export const LongText: S = {
  render: () => (
    <SignOff
      role="Product owner for international operations and customer support"
      subject="Release plan for the next round of regional service updates"
      version="v3"
      decision={{
        ...refused,
        reason:
          "Include the full breakdown of delivery costs from https://example.org/reports/annualdeliverycostsbyregionanddistributioncentreandproductcategory",
      }}
    />
  ),
};

function Review() {
  const [decision, save] = useState<SignOffDecision>();
  return (
    <SignOff {...plan} decision={decision} onRefuse={(reason) => save({ ...refused, reason })} />
  );
}
export const RefuseFlow: S = {
  render: () => <Review />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Refuse" }));
    const dialog = within(canvas.getByRole("dialog"));
    await userEvent.click(dialog.getByRole("button", { name: "Refuse" }));
    await expect(
      dialog.getByRole("textbox", { name: "Reason", description: /Give a reason\./ }),
    ).toBeVisible();
    await userEvent.type(
      dialog.getByRole("textbox", { name: "Reason" }),
      "Include delivery costs.",
    );
    await userEvent.click(dialog.getByRole("button", { name: "Refuse" }));
    await expect(await canvas.findByText("Refused")).toBeVisible();
    await expect(canvas.getByText("Include delivery costs.")).toBeVisible();
  },
};
export const DoDecision: S = { render: examples.DoDecision };
export const DontDecision: S = { render: examples.DontDecision };
