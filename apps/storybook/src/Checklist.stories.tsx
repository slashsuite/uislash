import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, waitFor, within } from "storybook/test";
import { Checklist } from "@slashsuite/ui-react";
import * as examples from "../../../packages/ui-react/docs/examples/Checklist.examples.js";
import { launchChecks } from "./GalleryChecklist.js";

const meta: Meta = { title: "Data/Checklist" };
export default meta;
type S = StoryObj;

export const Default: S = {
  render: () => <Checklist title="Launch readiness" items={launchChecks} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("region", { name: "Launch readiness 2/4 done, 1 N/A" }),
    ).toBeVisible();
    await expect(canvas.getAllByText("Done")).toHaveLength(2);
    await expect(canvas.getByText("Open")).toBeVisible();
    await expect(canvas.getByText("N/A")).toBeVisible();
  },
};

function Editor() {
  const [items, setItems] = useState(launchChecks);
  return (
    <Checklist
      title="Launch readiness"
      items={items}
      onChange={(id, change) =>
        setItems((rows) => rows.map((row) => (row.id === id ? { ...row, ...change } : row)))
      }
    />
  );
}

export const Editable: S = {
  render: () => <Editor />,
  play: async ({ canvasElement, userEvent }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);
    await userEvent.click(canvas.getByRole("button", { name: "Load test at twice peak, Open" }));
    await userEvent.click(await page.findByRole("menuitem", { name: "N/A..." }));
    const dialog = within(await page.findByRole("dialog"));
    const submit = dialog.getByRole("button", { name: "Mark N/A" });
    await userEvent.click(submit);
    await expect(
      dialog.getByRole("textbox", { description: "Say why this item does not apply." }),
    ).toBeVisible();
    await userEvent.type(dialog.getByRole("textbox"), "Internal preview only");
    await userEvent.click(submit);
    await waitFor(() =>
      expect(canvas.getByRole("button", { name: "Load test at twice peak, N/A" })).toHaveFocus(),
    );
    await expect(page.queryByRole("dialog")).not.toBeInTheDocument();
    await expect(await canvas.findByText("N/A: Internal preview only")).toBeVisible();
    await expect(
      await canvas.findByRole("region", { name: "Launch readiness 2/4 done, 2 N/A" }),
    ).toBeVisible();
  },
};

export const ManyItems: S = {
  render: () => (
    <Checklist
      title="Launch readiness"
      items={Array.from({ length: 14 }, (_, i) => ({
        id: String(i),
        title: `Restore backup for site ${i + 1}`,
        state: i < 8 ? "done" : "open",
      }))}
    />
  ),
};
export const LongText: S = {
  render: () => (
    <Checklist
      title="Launch readiness for the public release"
      items={[
        {
          id: "checkout",
          title:
            "Confirm that the checkout flow supports every currency listed in the international store",
          state: "na",
          reason:
            "The first release only includes the catalogue. Checkout will open when the store starts taking orders.",
          note: "https://example.org/decisions/abcdefghijklmnopqrstuvwxyzabcdefghijklmnopqrstuvwxyzabcdefghijklmnopqrstuvwxyz",
        },
      ]}
    />
  ),
  play: async ({ canvasElement }) => {
    const rows = within(canvasElement).getAllByRole("listitem");
    await expect(rows.filter((row) => row.scrollWidth > row.clientWidth)).toHaveLength(0);
  },
};
export const Loading: StoryObj<{ loading: boolean }> = {
  args: { loading: true },
  render: ({ loading }) => (
    <Checklist title="Launch readiness" loading={loading} items={loading ? [] : launchChecks} />
  ),
};
export const DoStates: S = { render: examples.DoStates };
export const DontStates: S = { render: examples.DontStates };
