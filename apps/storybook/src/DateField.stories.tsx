import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  Button,
  Card,
  DateField,
  Dialog,
  DateRangePicker,
  Drawer,
  fromISODate,
  Input,
  Stack,
  Text,
} from "@slashsuite/ui-react";
import { type ReactNode, useState } from "react";
import { HtmlScope } from "./HtmlScope";
import { inOrder } from "../scripts/inOrder.js";
import * as examples from "../../../packages/ui-react/docs/examples/DateField.examples.js";

const meta: Meta = {
  title: "Forms/DateField",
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

const birthday = fromISODate("1990-05-17");

/**
 * Type into the first segment the way a browser does: one `beforeinput` per character, a microtask
 * apart so React renders between keystrokes. Not a frame: the visual capture freezes the page's
 * `requestAnimationFrame`.
 */
async function typeDigits(canvasElement: HTMLElement, digits: string): Promise<void> {
  canvasElement.querySelector<HTMLElement>('[role="spinbutton"]')?.focus();
  // Order matters: each digit is typed only once the one before it has gone in.
  await inOrder(Array.from(digits), async (data) => {
    await new Promise<void>((resolve) => queueMicrotask(resolve));
    document.activeElement?.dispatchEvent(
      new InputEvent("beforeinput", {
        data,
        inputType: "insertText",
        bubbles: true,
        cancelable: true,
      }),
    );
  });
}

export const Empty: S = {
  render: () => <DateField calendar label="Date of birth" hint="As on your ID document." />,
};

export const Filled: S = {
  render: () => <DateField calendar label="Date of birth" defaultValue={birthday} />,
};

/** The day is typed and the month segment is active. */
export const FocusedWhileTyping: S = {
  render: () => <DateField calendar locale="en-GB" label="Date of birth" />,
  play: ({ canvasElement }) => typeDigits(canvasElement, "17"),
};

/** 31/02/1990 does not exist: after focus leaves it stays as typed, with the error. */
export const Invalid: S = {
  render: () => <DateField calendar locale="en-GB" label="Date of birth" />,
  play: async ({ canvasElement }) => {
    await typeDigits(canvasElement, "31021990");
    await new Promise<void>((resolve) => queueMicrotask(resolve));
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  },
};

/** An error from outside, a server's say: shown in place of the hint, and the field is invalid. */
export const ExternalError: S = {
  render: () => (
    <DateField
      calendar
      label="Paid on"
      hint="The day the money moved."
      error="That date is before the invoice."
    />
  ),
};

/** `required` with only the day typed: when the form is checked, the field asks for the whole date. */
export const RequiredPartial: S = {
  render: () => (
    <form>
      <DateField calendar required locale="en-GB" label="Date of birth" />
    </form>
  ),
  play: async ({ canvasElement }) => {
    await typeDigits(canvasElement, "17");
    await new Promise<void>((resolve) => queueMicrotask(resolve));
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    canvasElement.querySelector("form")?.checkValidity();
  },
};

/** `minValue` and `maxValue` bound the date: a date typed outside them is invalid once focus leaves, with the message. */
export const OutOfRange: S = {
  render: () => (
    <DateField
      calendar
      locale="en-GB"
      label="Start date"
      minValue={fromISODate("2026-01-01") ?? undefined}
      maxValue={fromISODate("2026-12-31") ?? undefined}
    />
  ),
  play: async ({ canvasElement }) => {
    await typeDigits(canvasElement, "24122025");
    await new Promise<void>((resolve) => queueMicrotask(resolve));
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  },
};

export const Disabled: S = {
  render: () => <DateField calendar label="Date of birth" defaultValue={birthday} disabled />,
};

/** The calendar open: Monday-first, outside days dimmed, the selected day filled. */
export const Open: S = {
  render: () => (
    <div className="min-h-112">
      <DateField calendar label="Date of birth" defaultValue={birthday} defaultOpen />
    </div>
  ),
};

/** `locale` sets the order and the month names: en-ZA writes 2026/11/29. With no `locale` the field follows the browser's. */
export const Locale: S = {
  render: () => (
    <>
      <DateField label="Browser's locale" defaultValue={fromISODate("2026-11-29")} />
      <DateField label="en-GB" locale="en-GB" defaultValue={fromISODate("2026-11-29")} />
      <DateField label="en-ZA" locale="en-ZA" defaultValue={fromISODate("2026-11-29")} />
    </>
  ),
};

/** The field alone, with no calendar. */
export const FieldOnly: S = {
  render: () => <DateField label="Date of birth" hint="As on your ID document." />,
};

/** Open when the story loads; the button opens it again. */
function Opened({ children }: { children: (close: () => void) => ReactNode }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="p-6">
      <Button variant="outline" onClick={() => setOpen(true)}>
        Open
      </Button>
      {open && children(() => setOpen(false))}
    </div>
  );
}

/** A calendar field in a modal Dialog: the calendar must still open, take focus and pick a day. */
export const InDialog: S = {
  render: () => (
    <Opened>
      {(close) => (
        <Dialog title="Mark as paid" onClose={close}>
          <DateField calendar label="Paid on" />
        </Dialog>
      )}
    </Opened>
  ),
};

/** One field as a Dialog's whole body, by the name of the button that opens it. */
const ONLY_FIELD: Record<string, { width: "md" | "full"; field: ReactNode }> = {
  "Full, date": { width: "full", field: <DateField calendar label="Paid on" /> },
  "Full, search": {
    width: "full",
    field: <Input type="search" aria-label="Find" defaultValue="Corner" />,
  },
  "Small date": { width: "md", field: <DateField calendar size="sm" label="Paid on" /> },
  "Small search": {
    width: "md",
    field: <Input type="search" size="sm" aria-label="Find" defaultValue="Corner" />,
  },
  "Small range": { width: "md", field: <DateRangePicker size="sm" label="Period" /> },
};

function OnlyFieldDialogs() {
  const [shown, setShown] = useState<string | null>(null);
  const picked = shown === null ? undefined : ONLY_FIELD[shown];
  return (
    <Stack gap="sm">
      {Object.keys(ONLY_FIELD).map((name) => (
        <Button key={name} variant="outline" onClick={() => setShown(name)}>
          {name}
        </Button>
      ))}
      {picked && (
        <Dialog title="One field" width={picked.width} onClose={() => setShown(null)}>
          {picked.field}
        </Dialog>
      )}
    </Stack>
  );
}

/** Dialogs that hold one field and nothing else: the field's touch area must not make the body scroll. */
export const OnlyFieldInDialog: S = {
  render: () => <OnlyFieldDialogs />,
};

/** A calendar field in a modal Drawer: the calendar must still open, take focus and pick a day. */
export const InDrawer: S = {
  render: () => (
    <Opened>
      {(close) => (
        <Drawer title="Mark as paid" onClose={close}>
          <DateField calendar label="Paid on" />
        </Drawer>
      )}
    </Opened>
  ),
};

/** A date field in a Card, its calendar open: the popover paints over the card below it, not under it. */
export const CalendarInCard: S = {
  render: () => (
    <Stack gap="sm">
      <Card title="Visit">
        <DateField calendar label="Visit date" />
      </Card>
      <Card title="Below">
        <Text tone="muted">The calendar opens over this card.</Text>
      </Card>
    </Stack>
  ),
};

export const DoDate: S = {
  render: examples.DoDate,
};

export const DontDate: S = {
  render: examples.DontDate,
};

export const DoError: S = {
  render: examples.DoError,
};

export const DontError: S = {
  render: examples.DontError,
};

export const DoValue: S = {
  render: examples.DoValue,
};

export const DontValue: S = {
  render: examples.DontValue,
};

export const DoTypedOnly: S = {
  render: examples.DoTypedOnly,
};

export const DontTypedOnly: S = {
  render: examples.DontTypedOnly,
};

/** `sm`, `md` (the default) and `lg`, with the calendar and without. */
export const Sizes: S = {
  render: () => (
    <>
      {(["sm", "md", "lg"] as const).map((size) => (
        <DateField
          calendar
          key={size}
          label={`Calendar, ${size}`}
          size={size}
          defaultValue={birthday}
        />
      ))}
      {(["sm", "md", "lg"] as const).map((size) => (
        <DateField key={size} label={`Field, ${size}`} size={size} defaultValue={birthday} />
      ))}
    </>
  ),
};

/** While `loading` the label is drawn and the field is a bone of its height. */
export const Loading: StoryObj<{ loading: boolean }> = {
  args: { loading: true },
  render: ({ loading }) => (
    <DateField loading={loading} label="Delivery date" defaultValue={fromISODate("2026-11-20")} />
  ),
};
