import { type MouseEvent, type ReactElement, type ReactNode, useState } from "react";
import { Button } from "./Button.js";
import { Dialog } from "./Dialog.js";
import type { Passthrough } from "./props.js";
import { Stack } from "./Stack.js";
import { Switch } from "./Switch.js";

/** One kind of cookie a person turns on or off as a whole. */
export type CookieCategory = {
  /** The key in `value` and in what `onSave` gets: "analytics". */
  id: string;
  /** The switch's label: "Analytics". */
  label: string;
  /** What the cookies in it do, under the label. */
  description: ReactNode;
  /** The site cannot work without it: always on, and its switch cannot be turned off. */
  required?: boolean | undefined;
};

export type CookiePreferencesProps = {
  /** The categories in the order they are listed, required ones first. */
  categories: CookieCategory[];
  /** The stored choice the switches start from; a category left out starts off. */
  value: Record<string, boolean>;
  /** Gets every category's choice (required ones `true`); the dialog then closes. */
  onSave: (next: Record<string, boolean>) => void;
  /** Called when the dialog closes: a save, its close button, Esc or the backdrop. */
  onClose: () => void;
  /** A muted line under the title. */
  description?: ReactNode;
  /**
   * The dialog's heading and accessible name.
   * @default Cookie preferences
   */
  title?: string | undefined;
  /**
   * Why a required category cannot be turned off: its switch's tooltip and description.
   * @default The site needs these to work.
   */
  requiredReason?: string | undefined;
  /**
   * The words of the button that saves every category on.
   * @default Accept all
   */
  acceptLabel?: string | undefined;
  /**
   * The words of the button that saves every optional category off.
   * @default Reject all
   */
  rejectLabel?: string | undefined;
  /**
   * The words of the button that saves the switches as they are.
   * @default Save choices
   */
  saveLabel?: string | undefined;
  /**
   * The name of the close button in the top corner, for an app in another language.
   * @default Close
   */
  closeLabel?: string | undefined;
} & Passthrough;

function choice(categories: CookieCategory[], on: (c: CookieCategory) => boolean) {
  return Object.fromEntries(categories.map((c) => [c.id, c.required === true || on(c)]));
}

/**
 * The per-category cookie choice, in a `Dialog`: mount it to open it. Each category is a `Switch`;
 * a required one is on and blocked, with its reason. The switches are a draft until Save choices;
 * Reject all and Accept all save at once. Close, Esc and the backdrop save nothing. It stores
 * nothing: `onSave` gets the choice and the app keeps it.
 */
export function CookiePreferences({
  categories,
  value,
  onSave,
  onClose,
  description,
  title = "Cookie preferences",
  requiredReason = "The site needs these to work.",
  acceptLabel = "Accept all",
  rejectLabel = "Reject all",
  saveLabel = "Save choices",
  closeLabel = "Close",
  ...rest
}: CookiePreferencesProps): ReactElement {
  const [draft, setDraft] = useState(() => choice(categories, (c) => value[c.id] === true));
  const save = (next: Record<string, boolean>) => (event: MouseEvent<HTMLButtonElement>) => {
    onSave(next);
    // Close the <dialog> itself, so it animates out before `onClose` unmounts it.
    event.currentTarget.closest("dialog")?.close();
  };
  return (
    <Dialog
      {...rest}
      title={title}
      description={description}
      onClose={onClose}
      closeLabel={closeLabel}
      footer={
        <>
          <Button variant="outline" onClick={save(choice(categories, () => false))}>
            {rejectLabel}
          </Button>
          <Button variant="outline" onClick={save(choice(categories, () => true))}>
            {acceptLabel}
          </Button>
          <Button onClick={save(draft)}>{saveLabel}</Button>
        </>
      }
    >
      <Stack gap="md">
        {categories.map((c) => (
          <Switch
            key={c.id}
            label={c.label}
            hint={c.description}
            checked={draft[c.id] === true}
            onChange={(on) => setDraft((d) => ({ ...d, [c.id]: on }))}
            disabledReason={c.required === true ? requiredReason : undefined}
          />
        ))}
      </Stack>
    </Dialog>
  );
}
