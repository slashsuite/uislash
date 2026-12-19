import type { ComponentPage } from "./types";

export const rowPages: ComponentPage[] = [
  {
    slug: "list-row",
    name: "ListRow",
    summary: "A full-width row in a list: a label, content before it and a value at the far end.",
    whenToUse:
      "A short list where each row opens something, toggles a section or holds its own buttons.",
    siblings: [
      {
        slug: "checklist",
        when: "Each row is a check that is done, open or not applicable, with a count.",
      },
      { slug: "table", when: "The records are read and compared across columns." },
      { slug: "key-value-list", when: "One record's fields, each label beside its value." },
      { slug: "meta-list", when: "A few facts inline on one line, not rows to open." },
    ],
    pairs: ["ListRow/List", "ListRow/RowActions", "ListRowReason/DisabledReason"],
    stories: ["ListRowPanel", "LinkedControls", "ListRowStatus"],
    usage: {
      do: [
        "Put the rows in a `Stack divided` in a `Card flush`: the Stack draws the line between rows. `trailing` is a value, a count or a `Pill`; `leading` is an `Avatar` or an icon.",
        "A row with `onClick` is a button; with `href` it is a link. `external` opens a link in a new tab.",
        "`expanded` makes the row the header of a collapsible section: you own the state and the section, and pass `aria-controls` to name it.",
        "`selected` marks the one row whose detail is open; set it on a single row of a list. `focused` marks the row the keyboard cursor is on in a list you move through yourself: an inset accent ring, apart from `selected`'s fill.",
        'A button row (`onClick`) or a link row (`href`) can hold its own link or button in `trailing`: it sits above the row\'s button or link and takes its own click, with no class from you, so a row that selects can still carry a "View" link to its page. A row with no `href` and no `onClick` has no action of its own: its buttons go in `actions`, after `trailing`. They are always shown: an action that appears only on hover is one a touch or keyboard user cannot find. A long list keeps one action per row in view and the rest in a `Menu`.',
        'A row\'s own link or button goes in `trailing`, never in the label. `size="sm"` is the dense padding for a list that must fit more rows, `size="lg"` the roomy one for a short list of big targets; `md` is the default.',
        'A compact bordered list for read-only data, such as the lines of a split, is a `Card flush` around rows with no action at `size="sm"` in a `Stack divided`, with the amount in `trailing`. There is no separate part: a row with no action has no hover fill and no click target.',
        "`stripe` marks a row's status with a stripe on its leading edge, as a `Table` row's does; name the status in the row's words too. `leadingWidth=\"thumbnail\"` gives a picture a fixed width, a step narrower on a phone (a screen narrower than `sm`), where `trailing` moves under the label so the label keeps its room.",
      ],
      dont: [
        "Do not add your own indent or a wrapper around the row.",
        "Do not lay out records with several columns to compare as rows: that is a `Table`.",
      ],
    },
    accessibility: [
      'A button row is a `<div>` with a native `<button type="button">` stretched over it, named by the label alone; a link row is a `<div>` with a real link stretched over it, named by the whole row; a row with no `href` and no `onClick` is a plain `<div>` with no click target.',
      '`selected` sets `aria-current="true"` on the row.',
      "`expanded` sets `aria-expanded` and draws a chevron, which is hidden from assistive tech.",
      "A button or link row has a focus ring from the component; a button row's `disabled` fades the row and disables its button, so a tap on the row itself does nothing; a link or button in `trailing` still works.",
      "A button row with `disabledReason` fades and its button is `aria-disabled`, still in the tab order; a click, Enter and Space do nothing, and the reason shows as a tooltip on hover, keyboard focus and a tap, read out as its description (the native `title` without CSS anchor positioning).",
      "A static row's `actions` are always shown, never hidden until hover.",
      "A `stripe` is drawn only, hidden from assistive tech: the row's words say the status.",
    ],
    api: ["ListRow"],
  },
  {
    slug: "checklist",
    name: "Checklist",
    summary: "Independent checks with a count of completed and inapplicable items.",
    whenToUse: "A review where each check is done, open or needs a reason to mark it N/A.",
    siblings: [
      { slug: "list-row", when: "Rows with no done, open or N/A state." },
      { slug: "checkbox", when: "A yes or no the person ticks in a form." },
    ],
    pairs: ["Checklist/States"],
    usage: {
      do: [
        "Include the unique `id` in `title` if readers need it. Mark failed or reopened checks `open` with a `note`. Give every N/A item a `reason`. To edit, save changes in `onChange` and pass updated `items` back. Report failed Done or Open saves yourself. The N/A dialog shows a rejected save’s message.",
      ],
      dont: ["Do not add a signature as a check. Keep sign-off separate."],
    },
    accessibility: [
      "The heading and count name the region. Use `countLabel` to spell out slashes. Each state has a mark and a word. Menu buttons name the check and state. Arrows browse, Enter selects and Escape cancels the reason dialog.",
    ],
    api: ["Checklist"],
    types: ["ChecklistItem", "ChecklistChange", "ChecklistCount"],
  },
];
