import { type KeyboardEvent, type ReactElement, type ReactNode, useContext } from "react";
import {
  Button,
  ComboBox as AriaComboBox,
  ComboBoxStateContext,
  type Key,
  FieldError,
  Group,
  Input,
  ListBox,
  ListBoxItem,
  Popover,
  Text,
} from "react-aria-components";
import { CONTROL_WIDTH, type ControlProps, controlHeight } from "./control.js";
import { cx } from "./cx.js";
import { fieldFlags, FieldLabel, frameClass, iconButtonLook, useLabelClass } from "./DateField.js";
import { pickerButton, useDialogContainer } from "./DateFieldCalendar.js";
import { controlText, useFieldType, useTypeStep } from "./density.js";
import { ErrorLine } from "./Field.js";
import { WaitingField } from "./fieldWait.js";
import { iconGlyph } from "./icons.js";
import { Pill } from "./Pill.js";
import { definedProps, type Passthrough } from "./props.js";
import type { SelectItem } from "./Select.js";
import { type LoadingProps, useLoading } from "./skeleton.js";

/** The value props of one choice, the default. */
type OneChoice = {
  /**
   * Picks many items: the value is a `string[]`, each pick a removable chip under the field, Enter
   * on an option toggles it and keeps the list open, and Backspace in an empty field drops the last
   * pick. Left out, it picks one.
   */
  multiple?: false | undefined;
  /** The chosen item's `value` (with `multiple`, every chosen `value`), controlled, with `onChange`. `null` is nothing chosen. */
  value?: string | null | undefined;
  /** The item's `value` it starts with (with `multiple`, the `value`s), uncontrolled. */
  defaultValue?: string | null | undefined;
  /** Called with the chosen item's `value`, or `null` when cleared; with `multiple`, every chosen `value` after each pick or removal. */
  onChange?: ((value: string | null) => void) | undefined;
};

/** The value props of many choices, with `multiple`. */
type ManyChoices = {
  /**
   * Picks many items: the value is a `string[]`, each pick a removable chip under the field, Enter
   * on an option toggles it and keeps the list open, and Backspace in an empty field drops the last
   * pick. Left out, it picks one.
   */
  multiple: true;
  /** The chosen item's `value` (with `multiple`, every chosen `value`), controlled, with `onChange`. `null` is nothing chosen. */
  value?: readonly string[] | undefined;
  /** The item's `value` it starts with (with `multiple`, the `value`s), uncontrolled. */
  defaultValue?: readonly string[] | undefined;
  /** Called with the chosen item's `value`, or `null` when cleared; with `multiple`, every chosen `value` after each pick or removal. */
  onChange?: ((value: string[]) => void) | undefined;
};

export type ComboboxProps = {
  /** The field's visible label, above it. Without one, name the field with `aria-label`. */
  label?: ReactNode;
  /** A muted line under the field that says more; it stays while an error shows under it. */
  hint?: ReactNode;
  /** Marks the field invalid and shows this in red under the hint, announced politely. */
  error?: ReactNode;
  /** The choices, in order; typing filters them by label. */
  items: readonly SelectItem[];
  /** Posts the chosen item's `value` in a form under this key; with `multiple`, one entry per pick. */
  name?: string | undefined;
  /** Disables the field and its button. */
  disabled?: boolean | undefined;
  /** Marks a choice required: the field is `aria-required`, and an empty one is invalid. */
  required?: boolean | undefined;
  /**
   * The line the list shows when nothing matches what was typed, for an app in another language.
   * @default No matches
   */
  emptyLabel?: string | undefined;
} & (OneChoice | ManyChoices) &
  ControlProps &
  LoadingProps &
  Passthrough;

/** `Omit` over each arm of a union, so the arms stay apart. */
type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

/** An option's look, from React Aria's state: hovered or keyed, chosen, blocked. */
function optionClass(state: { isFocused: boolean; isSelected: boolean; isDisabled: boolean }) {
  return cx(
    "flex items-center justify-between gap-2 rounded-md px-2 py-1.5 outline-none",
    state.isFocused && "bg-slate-100",
    state.isSelected && "font-medium",
    state.isDisabled ? "cursor-not-allowed text-slate-400" : "cursor-pointer",
    !state.isDisabled && (state.isSelected ? "text-violet-700" : "text-slate-900"),
  );
}

/** The hint and, under it, the error line: the given `error`, or React Aria's own message. */
function ComboNotes({ hint, error }: { hint: ReactNode; error: ReactNode }): ReactElement {
  const { note } = useFieldType();
  return (
    <>
      {hint ? (
        <Text slot="description" className={cx("text-slate-500", note)}>
          {hint}
        </Text>
      ) : null}
      <FieldError className="block">
        {(validation) => <ErrorLine error={error || validation.validationErrors.join(" ")} />}
      </FieldError>
    </>
  );
}

/** The picks of a `multiple` combobox: a wrapping row of chips under the field, each removable. */
function ComboChips({
  items,
  disabled,
}: {
  items: readonly SelectItem[];
  disabled: boolean;
}): ReactElement | null {
  const state = useContext(ComboBoxStateContext);
  const picked = pickedKeys(state?.value);
  if (!state || picked.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {picked.map((key) => {
        const label = items.find((item) => item.value === key)?.label ?? key;
        return disabled ? (
          <Pill key={key} size="sm">
            {label}
          </Pill>
        ) : (
          <Pill
            key={key}
            size="sm"
            removeLabel={`Remove ${label}`}
            onRemove={() => {
              state.setValue(picked.filter((other) => other !== key));
              state.commitValidation();
            }}
          >
            {label}
          </Pill>
        );
      })}
    </div>
  );
}

/** A multiple combobox's value as strings: React Aria holds it as `Key[]`. */
function pickedKeys(value: unknown): string[] {
  return Array.isArray(value) ? value.map((key: Key) => String(key)) : [];
}

/**
 * The keys a `multiple` combobox adds: Backspace in an empty field drops the last pick, and Tab
 * closes the list first, so leaving the field does not toggle the option it was on.
 */
function useMultipleKeys(): {
  onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void;
  onKeyDownCapture: (event: KeyboardEvent<HTMLInputElement>) => void;
} {
  const state = useContext(ComboBoxStateContext);
  const onKeyDownCapture = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === "Tab" && state?.isOpen) state.close();
  };
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key !== "Backspace" || event.repeat || event.nativeEvent.isComposing) return;
    if (!state || state.inputValue !== "") return;
    const picked = pickedKeys(state.value);
    if (picked.length > 0) state.setValue(picked.slice(0, -1));
  };
  return { onKeyDown, onKeyDownCapture };
}

/** The input and its chevron, inside the combobox so a `multiple` one can read its state. */
function ComboInput({
  multiple,
  size,
  attrs,
}: {
  multiple: boolean;
  size: NonNullable<ControlProps["size"]>;
  attrs: object;
}): ReactElement {
  const step = useTypeStep();
  const keys = useMultipleKeys();
  return (
    <Group className={(state) => cx(frameClass(state), controlHeight(size), "pr-1")}>
      <Input
        {...definedProps(attrs)}
        {...(multiple ? keys : {})}
        className={cx(
          "h-full min-w-0 flex-1 rounded-lg bg-white px-3 text-slate-900 outline-none",
          controlText(size, step, true),
        )}
      />
      <Button className={cx(iconButtonLook, pickerButton(size), "cursor-pointer")}>
        {iconGlyph("chevron-down")}
      </Button>
    </Group>
  );
}

/** React Aria's value props for either mode, keeping `undefined` uncontrolled. */
function valueProps(choice: OneChoice | ManyChoices) {
  if (choice.multiple) {
    const { value, defaultValue, onChange } = choice;
    return {
      selectionMode: "multiple" as const,
      ...(value === undefined ? {} : { value: [...value] }),
      ...(defaultValue === undefined ? {} : { defaultValue: [...defaultValue] }),
      onChange: (next: Key | Key[] | null) => onChange?.(pickedKeys(next)),
    };
  }
  const { value, defaultValue, onChange } = choice;
  return {
    selectionMode: "single" as const,
    ...(value === undefined ? {} : { value }),
    ...(defaultValue === undefined ? {} : { defaultValue }),
    onChange: (next: Key | Key[] | null) =>
      onChange?.(next === null || Array.isArray(next) ? null : String(next)),
  };
}

/** A combobox drawn: the label, the input with its chevron, the notes and the list in a popover. */
function ShownCombobox(props: DistributiveOmit<ComboboxProps, keyof LoadingProps>): ReactElement {
  const {
    label,
    hint,
    error,
    disabled,
    required,
    items,
    multiple,
    value: _value,
    defaultValue: _defaultValue,
    onChange: _onChange,
    name,
    emptyLabel = "No matches",
    size = "md",
    width = "full",
    ...rest
  } = props;
  const many = multiple === true;
  const step = useTypeStep();
  const { container, findDialog } = useDialogContainer();
  return (
    <AriaComboBox<SelectItem, "single" | "multiple">
      {...fieldFlags(disabled, required)}
      {...(error ? { isInvalid: true } : {})}
      {...valueProps(props)}
      {...(!many && name ? { name, formValue: "key" as const } : {})}
      defaultItems={items}
      menuTrigger="focus"
      allowsEmptyCollection
      ref={findDialog}
      className={cx("flex flex-col gap-1.5", CONTROL_WIDTH[width])}
    >
      <FieldLabel label={label} required={required} />
      <ComboInput multiple={many} size={size} attrs={rest} />
      {many ? <ComboPicks items={items} disabled={disabled === true} name={name} /> : null}
      <ComboNotes hint={hint} error={error} />
      <Popover
        {...(container ? { UNSTABLE_portalContainer: container } : {})}
        placement="bottom start"
        className="w-(--trigger-width) rounded-xl border border-slate-200 bg-white p-1 shadow-lg"
      >
        <ListBox<SelectItem>
          className={cx("max-h-72 overflow-auto outline-none", controlText(size, step, true))}
          renderEmptyState={() => <p className="px-2 py-1.5 text-slate-500">{emptyLabel}</p>}
        >
          {(item) => (
            <ListBoxItem
              id={item.value}
              textValue={item.label}
              isDisabled={item.disabled ?? false}
              className={optionClass}
            >
              {({ isSelected }) => (
                <>
                  {item.label}
                  {many && isSelected ? iconGlyph("check") : null}
                </>
              )}
            </ListBoxItem>
          )}
        </ListBox>
      </Popover>
    </AriaComboBox>
  );
}

/** A `multiple` combobox's chips and, under `name`, its hidden inputs. */
function ComboPicks({
  items,
  disabled,
  name,
}: {
  items: readonly SelectItem[];
  disabled: boolean;
  name: string | undefined;
}): ReactElement {
  return (
    <>
      <ComboChips items={items} disabled={disabled} />
      {name ? <ComboHidden name={name} /> : null}
    </>
  );
}

/**
 * One hidden input per pick under `name`, so an empty pick posts nothing, as a `<select multiple>`
 * does: React Aria's own inputs post one empty entry then.
 */
function ComboHidden({ name }: { name: string }): ReactElement {
  const state = useContext(ComboBoxStateContext);
  return (
    <>
      {pickedKeys(state?.value).map((key) => (
        <input key={key} type="hidden" name={name} value={key} />
      ))}
    </>
  );
}

/**
 * A text field that filters a list of choices as the person types, for a choice from more items
 * than a `Select` reads well (a country, a time zone, a teammate): React Aria's `ComboBox`. Typing
 * narrows the list by label; arrow keys move through it, Enter picks, Escape closes it. The chevron
 * opens the whole list. Its value is the chosen item's `value`, posted under `name`. `label`, `hint`,
 * `error`, `required` and `disabled` are a `DateField`'s; `size` and `width` an `Input`'s. Inside a
 * modal `Dialog` the list draws in the dialog. While `loading` the label is drawn and the field is a
 * bone of its height. With `multiple` it picks many: each pick is a removable chip under the field,
 * its value a `string[]`, posted as one entry per pick under `name`.
 */
export function Combobox({ loading, loadingLabel, ...field }: ComboboxProps): ReactElement {
  const labelClass = useLabelClass();
  if (useLoading(loading).loading) {
    return (
      <WaitingField
        own={loading}
        loadingLabel={loadingLabel}
        label={field.label}
        look={labelClass}
        size={field.size}
        attrs={field}
      />
    );
  }
  return <ShownCombobox {...field} />;
}
