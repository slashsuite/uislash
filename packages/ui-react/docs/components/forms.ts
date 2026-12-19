import { groupPages } from "./groups";
import { datePages } from "./dates";
import { errorSummaryPage } from "./errorSummary";
import { signOffPage } from "./signOff";
import { numberPages } from "./numbers";
import type { ComponentSection } from "./types";

export const forms: ComponentSection = {
  title: "Forms",
  icon: "field",
  description: "Fields, controls and how a form is laid out.",
  pages: [
    {
      slug: "field",
      name: "Field",
      summary: "A label over one control, with a hint or an error under it.",
      whenToUse:
        "Every text, select or file control: it gets a label, visible unless its purpose is plain from what surrounds it.",
      pairs: ["Field/Label", "Field/Error"],
      usage: {
        do: [
          "Wrap every `Input`, `Textarea` and `Select` in a `Field`, with no `htmlFor` and no `id` on the control: the `Field` links its label, hint and error to the control itself, and the `label` is always in the accessibility tree. Pass `htmlFor` only when something else must name the control by a fixed id.",
          '`labelHidden` draws no label text but keeps it for assistive tech: use it only when the control\'s purpose is plain from what surrounds it (a search box in a toolbar). Otherwise leave the label visible; a placeholder is not a label. With `layout="row"` it draws as a column.',
          "A `hint` is the one line of help under the control.",
          "`required` puts a red asterisk after the label (hidden from a screen reader, which hears the control's own required state) and marks the control required.",
          "A validation message is `error`, not `hint`: a red line with an alert icon under the hint, which stays in view while the value is fixed.",
          'Inside a `FormGrid` a `Field` takes one column; `span="full"` runs it across both.',
          "A `Checkbox`, a `Switch`, a `RadioGroup`, a `DateField` and a `NumberField` draw their own `label` and note (a `hint`, and an `error` under it); do not wrap them in a `Field`. A group of them is a `Fieldset`.",
          '`layout="row"` puts the label beside the control, for a compact setting or a drawer row: the hint or error sits under the control, and stacked rows line their controls up.',
        ],
      },
      accessibility: [
        "The label is a real `<label>` tied to the control, so clicking the text focuses the control and a screen reader reads it as the control's name.",
        "An `error` is not an alert: its text is announced once, politely, through the page's one live region for field errors (the open dialog's, inside a dialog), so several errors at once queue rather than interrupt each other.",
        "The control is described by the hint and then the error through `aria-describedby`, so a screen reader on the control hears both.",
        'The control is `aria-invalid="false"` until an error shows; an `error` marks it `aria-invalid` and turns its edge red. A value the browser finds invalid (`required`, `type="email"`) turns the edge red too, once the user has changed it or tried to submit.',
      ],
      api: ["Field"],
    },
    {
      slug: "input",
      name: "Input",
      summary: "A single-line text input.",
      whenToUse: "A short piece of text: a name, an amount, a search term.",
      pairs: ["Input/Amount", "Input/Number", "Input/Search"],
      stories: ["ControlHeights"],
      usage: {
        do: [
          "Put an `Input` in a `Field`. Without one, name it with `aria-label`.",
          'A search box is `type="search"` with an `icon`; the clear button appears by itself.',
          '`prefix` is short text inside the border before the value, such as a currency symbol. It is for a plain field, not one with an `icon` or `type="search"`.',
          'A figure is `numeric`: an amount is `<Input prefix="R" numeric />` in a `Field`, and a count or a whole number is `<Input numeric inputMode="numeric" />`. It right-aligns the digits in tabular figures and brings up the number keypad. A unit other than a currency goes in the `label` ("UIF rate (%)").',
          '`size="sm"` is for a dense form or a table row, `size="lg"` for a sign-in or search form that stands alone; `md` is the default.',
          'A field beside a `Button` that changes size with the screen takes the same responsive size, `size={{ base: "lg", md: "md" }}`, so the two stay one height at both widths.',
          "`width` is `full` by default; `xs`, `sm`, `md` and `lg` are fixed widths for a short value; `fill` grows to the room beside other items in a row; `auto` is as wide as the browser makes it.",
          "A paragraph is a `Textarea`; a choice from a list is a `Select`; a date is a `DateField`.",
        ],
        dont: [
          'Do not use `type="number"` for an amount or a count a person types: the browser drops "1 250" and "12,400.00", the mouse wheel changes the value under a scrolling page, and the spinner arrows sit where the figure should end.',
        ],
      },
      accessibility: [
        "An `Input` is a native `<input>`: it takes `type`, `inputMode`, `autoComplete`, `required`, `disabled` and the `aria-*` and `data-*` props.",
        'A `type="search"` field shows a clear button while it has a value, named "Clear search" or by `clearLabel`; it is hidden when the field is disabled or read-only. Escape clears it too, and in a `Dialog` only the second Escape, in the empty field, closes the dialog.',
        "The `icon` is decorative and hidden from assistive tech.",
        'A `numeric` field is a text field with a number keypad (`inputMode="decimal"` unless you pass your own), so it is read and kept exactly as typed.',
        "In a `Field`, the `Field` around it gives it its label and its hint or error as `aria-describedby`, and an error marks it `aria-invalid` with a red edge.",
        "The focus ring comes from the component.",
      ],
      api: ["Input"],
      types: ["ControlSize", "ControlWidth"],
    },
    {
      slug: "textarea",
      name: "Textarea",
      summary: "A multi-line text input.",
      whenToUse: "Text that runs to a sentence or a paragraph: a review, a note, a message.",
      pairs: ["Textarea/LongText"],
      usage: {
        do: [
          "Put a `Textarea` in a `Field`, as with an `Input`.",
          "`rows` is 3 unless you set it; set more for a long answer.",
          "`size` and `width` are the same choices as on `Input`. In a `Field` it fills the row; on its own it is as wide as its longest choice.",
          "One line of text is an `Input`.",
          "`mono` sets the monospace face, for pasted CSV or statement text where the columns must line up.",
        ],
      },
      accessibility: [
        "A `Textarea` is a native `<textarea>`: it takes `name`, `required`, `disabled`, `maxLength` and the `aria-*` props.",
        "In a `Field`, the `Field` around it gives it its label and its hint or error as `aria-describedby`, and an error marks it `aria-invalid` with a red edge.",
        "The focus ring comes from the component.",
      ],
      api: ["Textarea"],
    },
    {
      slug: "select",
      name: "Select",
      summary: "Choose one option from a list.",
      whenToUse: "One choice from a list of about five or more: a category, a country, a rating.",
      pairs: ["Select/Choice"],
      usage: {
        do: [
          "Put a `Select` in a `Field` and give it its choices as `items` (`{ value, label, disabled? }`); set `defaultValue` or control it with `value` and `onChange`.",
          "A yes or no is a `Checkbox`.",
          "Two to five modes switched in place are a `SegmentedControl`.",
          "`size` and `width` are the same choices as on `Input`.",
        ],
      },
      accessibility: [
        "A `Select` is a native `<select>`, so it keeps the browser's arrow, its keyboard handling and its mobile picker.",
        "In a `Field`, the `Field` around it gives it its label and its hint or error as `aria-describedby`, and an error marks it `aria-invalid` with a red edge.",
        "The focus ring comes from the component.",
      ],
      api: ["Select"],
      types: ["SelectItem"],
    },
    ...numberPages,
    {
      slug: "checkbox",
      name: "Checkbox",
      summary: "A yes or no, with its label.",
      whenToUse: "An on/off option the person ticks: a setting, a filter, a row to select.",
      siblings: [
        {
          slug: "checklist",
          when: "Each row is a check that is done, open or not applicable, with a count.",
        },
      ],
      pairs: ["Checkbox/Label", "Checkbox/Row", "Checkbox/DisabledReason"],
      usage: {
        do: [
          "Give a `Checkbox` a `label`; the whole label is the click target.",
          'In a table cell leave the `label` out, use `size="sm"` and name the box with `aria-label`. `size="lg"` matches a large `Input`.',
          "A `hint` is a muted line under the label for an option that needs a sentence, and an `error` goes under it in red. The box always sits on the label's first line.",
          "A setting that takes effect the moment it is flipped, usually by saving it, is a `Switch`. A `Checkbox` is ticked and then submitted with the form.",
          "Choosing one of several is a `RadioGroup`, a `Select` or a `SegmentedControl`, not a row of checkboxes.",
          "Several checkboxes for one question go in a `Fieldset`.",
          '`variant="card"` is an option card, the label its title and the `hint` its description, for a few options that each need a sentence; give every box in the `Fieldset` the same variant.',
          "Say why the box cannot change with `disabledReason`.",
        ],
        dont: ["Do not wrap a `Checkbox` in a `Field`; it is its own label."],
      },
      accessibility: [
        'A native `<input type="checkbox">` inside a `<label>`, so clicking the text toggles it and the label is its name.',
        "A bare box has no name of its own: `aria-label` is required.",
        'A `hint` and an `error` are the box\'s `aria-describedby`, added to any you pass; an `error` is announced politely, not as an alert, and marks the box `aria-invalid`. `indeterminate` draws a dash for a group partly ticked and is read out as "mixed".',
        "`disabledReason` sets `aria-disabled` and keeps the box in the tab order; a click and Space do nothing, and the reason shows as a tooltip on hover, keyboard focus and a tap, read out as its description (the native `title` without CSS anchor positioning).",
        "The focus ring comes from the component.",
      ],
      api: ["Checkbox"],
    },
    {
      slug: "switch",
      name: "Switch",
      summary: "An on/off setting that takes effect at once.",
      whenToUse:
        "A setting that acts the moment it is flipped, usually by saving it to a server: a flag per environment, notifications on or off.",
      pairs: ["Switch/Label", "Switch/Row", "Switch/DisabledReason"],
      usage: {
        do: [
          "Control it: you own `checked`, and `onChange` gets the next value. There is no uncontrolled mode.",
          'Give a `Switch` a `label`; the whole label is the click target. In a table cell leave the `label` out, use `size="sm"` and name it with `aria-label`: one of the two is required.',
          "Keep `checked` as it was while the change saves and pass `busy`: a click or a key does nothing, and it keeps its colour and its focus. Flip `checked` when the save lands.",
          "A `hint` is a muted line under the label for a setting that needs a sentence, and an `error` goes under it in red; the switch sits on the label's first line.",
          "`size` is `sm`, `md` (default) or `lg`, the same scale as a `Checkbox`.",
          "Say why it cannot flip with `disabledReason`.",
          "A value sent with a form, ticked and then submitted, is a `Checkbox`. One of several is a `RadioGroup`, a `Select` or a `SegmentedControl`.",
        ],
        dont: ["Do not wrap a `Switch` in a `Field`; it is its own label."],
      },
      accessibility: [
        'A native `<button type="button" role="switch">` with `aria-checked`, inside a `<label>`, so clicking the text flips it and the label is its name. Space and Enter flip it.',
        "A bare switch has no name of its own: `aria-label` is required.",
        "`busy` sets `aria-busy` and `aria-disabled` and keeps focus on the switch; `disabled` is the native one and takes it out of the tab order.",
        "`disabledReason` sets `aria-disabled` and keeps the switch in the tab order; a click, Space and Enter do nothing, and the reason shows as a tooltip on hover, keyboard focus and a tap, read out as its description (the native `title` without CSS anchor positioning).",
        "A `hint` and an `error` are the switch's `aria-describedby`, added to any you pass; an `error` is announced politely, not as an alert, and marks the switch `aria-invalid`.",
        "The thumb's slide stops under `prefers-reduced-motion`. The focus ring comes from the component.",
      ],
      api: ["Switch"],
    },
    {
      slug: "radio-group",
      name: "RadioGroup",
      summary: "One choice from a few options, all in view.",
      whenToUse:
        "A setting or answer with two to five options the person should see side by side: a visibility, a delivery method, a type.",
      pairs: ["RadioGroup/Choice"],
      usage: {
        do: [
          "Give the `RadioGroup` a `label` that names the question, and a `Radio` per option with its own `label` and a `value`.",
          "Keep the choice with `defaultValue`, or control it with `value` and `onChange(value)`. `name` posts it in a form.",
          'A `hint` on a `Radio` is a muted line under its label, for the option that needs a sentence; a `hint` on the group is a line under the group\'s label. When every option needs one (a plan, a delivery speed), `variant="card"` makes each a bordered card, the label its title.',
          "An `error` on the group is a red line under the options and marks every circle red; it is the same wording rule as `Field`'s. The group draws its own label and error, so it is never put in a `Field`.",
          "`disabled` on the group disables every option; on a `Radio` it disables that one. Say why in the group's `hint`.",
          "`required` marks a choice the form cannot submit without; the group is `aria-required`.",
          "`size` (`sm`, `md` the default, `lg`) sets every circle and label, to match the `Input`s around it.",
          "More than five options, or a list that grows, is a `Select`. Several ticks are `Checkbox`es. Switching a view in place is a `SegmentedControl`.",
        ],
      },
      accessibility: [
        'The group is a `role="radiogroup"` named by its label; each `Radio` is a native `<input type="radio">` inside its `<label>`, so clicking the words chooses it.',
        "The group is one tab stop. The arrow keys move between the options and choose, wrapping at each end and skipping a disabled one.",
        "An `error` is announced politely, not as an alert, and the group is `aria-invalid`; a `hint` is the option's `aria-describedby`.",
        "The focus ring is drawn round the option that has focus, by the component.",
      ],
      api: ["RadioGroup", "Radio"],
    },
    {
      slug: "file-drop",
      name: "FileDrop",
      summary: "A dashed zone that takes a file by click or drop.",
      whenToUse: "Uploading a file: a statement, a photo, an import.",
      pairs: ["FileDrop/Chosen"],
      usage: {
        do: [
          "Say what the zone wants in its children, and restrict the type with `accept`.",
          "Show the chosen file's name in the children from `onChange`; the zone does not do it for you.",
          '`size="sm"` is a compact chip or tile, `size="lg"` a roomy drop zone; `md` is the default.',
          "`multiple`, `name` and `disabled` go on the zone like any file input; say why it is disabled in its `Field` hint.",
          "Put a `FileDrop` in a `Field` when it needs a label of its own above it.",
        ],
      },
      accessibility: [
        'A real `<input type="file">` covers the whole zone, invisible, so a click opens the file dialog, a dragged file is taken as by any file input, and the browser\'s keyboard handling applies.',
        "The zone is a `<label>`, so its children are the input's accessible name.",
        "The zone shows the keyboard focus ring while the input has focus.",
        "In a `Field`, the `Field` around it adds its label to the input's name and its hint or error as `aria-describedby`, and an error marks the input `aria-invalid` and turns the dashed edge red.",
      ],
      api: ["FileDrop"],
    },
    {
      slug: "form-row",
      name: "FormRow",
      summary: "How a form is laid out: a two-column grid, and an inline-edit row.",
      whenToUse:
        "`FormGrid` lays Fields out in two columns; `FormRow` puts several controls and a save button on one line.",
      siblings: [
        {
          slug: "form-layout",
          when: "The whole page is one form, with Save and Cancel at its end.",
        },
        {
          slug: "stack",
          when: 'The fields run one under another in a `Card`: a `Stack as="form"` of `Field`s.',
        },
      ],
      pairs: ["FormRow/InlineEdit", "FormRow/TwoColumns"],
      usage: {
        do: [
          'A form of several fields is a `FormGrid` of `Field`s: two columns once the grid is 36rem wide (its own width, so one in a `Dialog`), one below. A long control, such as a `Textarea`, takes `span="full"`.',
          "A line of controls to edit one record in place is a `FormRow` of `FormRowField`s, with the save `Button` as `actions`.",
          "`FormRowField` `span` 1 to 4 is its share of the row's width.",
          "The `hint` or `error` goes on the `FormRow`, once, under the whole line. A `FormRowField` has no hint or error, and a `Field` does not belong inside a `FormRow`.",
          "A `FormRow` inside a `FormGrid` runs across both columns.",
        ],
      },
      accessibility: [
        "`FormRowField` renders a `<label>` tied to its control by `htmlFor`, as `Field` does.",
        "The row's `error` sits under its hint and is announced politely, as `Field`'s is.",
        "Narrower than 36rem (the row's own width) the fields and the action stack in reading order.",
      ],
      api: ["FormRow", "FormRowField", "FormGrid"],
      types: ["FormRowSpan"],
    },
    errorSummaryPage,
    signOffPage,
    ...datePages,
    ...groupPages,
    {
      slug: "fieldset",
      name: "Fieldset",
      summary: "A named group of controls: checkboxes, a set of fields, or filter chips.",
      whenToUse: "Several controls that answer one question or belong together, under one name.",
      siblings: [
        { slug: "tabs", when: "One choice switches the panel right under the row." },
        {
          slug: "segmented-control",
          when: "Exactly one of two to five options is on: a mode or a range.",
        },
        {
          slug: "button",
          when: "One toggle on its own, not a named group: a `Button` with `pressed`.",
        },
      ],
      pairs: ["Fieldset/Group", "Fieldset/Facets", "Fieldset/Radio"],
      usage: {
        do: [
          "Several checkboxes answering one question: a `Fieldset` with the `Checkbox`es straight inside.",
          "A set of fields that belong together (opening hours, a low and high pair): a `Fieldset` round `Field`s, in a `FormGrid` for a row.",
          'The filter chips of one facet: a `Fieldset` round a `ButtonGroup` of `variant="outline"` `size="sm"` `Button`s with `pressed`. One `Fieldset` per facet; stack several in a `Stack`.',
          "The `label` names the group in the `Field` label's look. A `hint` is one muted line under the group, and an `error` goes under it in red.",
          "One choice of several is a `RadioGroup`, which is its own group: never put it in a `Fieldset`. One control is a `Field`, or a `Checkbox` or `Switch` on its own.",
        ],
      },
      accessibility: [
        "A `<fieldset>` named by its `<legend>`, so a screen reader announces the group's name on entering it.",
        "The hint and then the error are the group's `aria-describedby`; the error is announced politely when it appears.",
        "`disabled` on the group disables every control in it.",
      ],
      api: ["Fieldset"],
    },
  ],
};
