import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button, DateTimeField, Dialog, fromISODateTime } from "@slashsuite/ui-react";
import { useState } from "react";
import { HtmlScope } from "./HtmlScope";
import * as examples from "../../../packages/ui-react/docs/examples/DateTimeField.examples.js";

const meta: Meta = {
  title: "Forms/DateTimeField",
  decorators: [
    (Story) => (
      <HtmlScope>
        <examples.Frame>
          <Story />
        </examples.Frame>
      </HtmlScope>
    ),
  ],
};
export default meta;
type S = StoryObj;

const at = fromISODateTime("2026-11-29T14:05");

export const Empty: S = {
  render: () => <DateTimeField label="Starts at" hint="Your local time." />,
};

/** The clock follows the locale: AM/PM in en-US, 24-hour in en-GB. */
export const Locale: S = {
  render: () => (
    <>
      <DateTimeField label="en-US" locale="en-US" defaultValue={at} />
      <DateTimeField label="en-GB" locale="en-GB" defaultValue={at} />
    </>
  ),
};

/** `calendar` adds the calendar button; a day picked there keeps the time typed. */
export const Calendar: S = {
  render: () => (
    <DateTimeField calendar label="Starts at" hint="Your local time." defaultValue={at} />
  ),
};

/** The calendar open on the field's day: it picks the day, and the time stays in its segments. */
export const Open: S = {
  render: () => (
    <div className="min-h-112">
      <DateTimeField calendar label="Starts at" defaultValue={at} defaultOpen />
    </div>
  ),
};

/** A calendar field in a modal Dialog: the calendar must still open, take focus and pick a day. */
export const InDialog: S = {
  render: function InDialog() {
    const [open, setOpen] = useState(true);
    return (
      <div className="p-6">
        <Button variant="outline" onClick={() => setOpen(true)}>
          Open
        </Button>
        {open && (
          <Dialog title="Book a slot" onClose={() => setOpen(false)}>
            <DateTimeField calendar label="Starts at" defaultValue={at} />
          </Dialog>
        )}
      </div>
    );
  },
};

/** An error from outside, a server's say: shown under the hint, and the field is invalid. */
export const ExternalError: S = {
  render: () => (
    <DateTimeField
      label="Starts at"
      hint="Your local time."
      defaultValue={at}
      error="That slot is taken."
    />
  ),
};

export const Disabled: S = {
  render: () => (
    <DateTimeField label="Starts at" hint="Locked once booked." defaultValue={at} disabled />
  ),
};

/** `sm`, `md` (the default) and `lg`. */
export const Sizes: S = {
  render: () => (
    <>
      {(["sm", "md", "lg"] as const).map((size) => (
        <DateTimeField key={size} label={`Starts at, ${size}`} size={size} defaultValue={at} />
      ))}
    </>
  ),
};

/** While `loading` the label is drawn and the field is a bone of its height. */
export const Loading: StoryObj<{ loading: boolean }> = {
  args: { loading: true },
  render: ({ loading }) => <DateTimeField loading={loading} label="Starts at" defaultValue={at} />,
};

export const DoMoment: S = {
  render: examples.DoMoment,
};

export const DontMoment: S = {
  render: examples.DontMoment,
};
