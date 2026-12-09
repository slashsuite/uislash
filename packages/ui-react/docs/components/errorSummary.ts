import type { ComponentPage } from "./types";

export const errorSummaryPage: ComponentPage = {
  slug: "error-summary",
  name: "ErrorSummary",
  summary: "A form's errors listed at its top, each a link to its field.",
  whenToUse:
    "A submitted form with errors in more than one field: the summary says how many things to fix and takes the reader to each.",
  pairs: ["ErrorSummary/Summary"],
  usage: {
    do: [
      'Put it first in a `FormLayout`\'s `children` (or a `Stack as="form"`), and pass one item per field in error, in the order the fields appear.',
      "Give each item's `message` the same text as that field's `error`, so the reader sees one wording in both places.",
      "Pass `htmlFor` to each `Field` in the summary, and the same id as the item's `field`: the link needs a fixed id. A `Checkbox`, `Combobox`, `NumberField`, `RadioGroup` and `DateField` take it as `id`.",
      "Leave `items` empty until a submit fails: the summary renders nothing, and takes the focus when it gets items. To move the focus again after a second failed submit with the same errors, give it a new `key`.",
      "The submit's own failure (the server refused it, no connection) stays `FormLayout`'s `error`.",
    ],
    dont: [
      "Do not list the errors as plain text in a danger `Callout`: the reader cannot get to a field from it, and an alert interrupts the field errors already being read.",
      "Do not put one in a `Dialog`: a dialog form already moves the focus to its first invalid field after a submit.",
    ],
  },
  accessibility: [
    "It is a region named by its title, a heading one below the heading that holds it (an `h2` under `FormLayout`'s `h1`).",
    "It takes the focus when it appears with items, so a screen reader reads its title and list once. It is not an alert: each field's own error is announced politely, and an alert would cut those off.",
    "A link moves the focus to its field's control, or to the first invalid or focusable element inside the element with that id, and leaves the URL as it is. Without JavaScript it is a plain `#id` link.",
  ],
  api: ["ErrorSummary"],
  types: ["ErrorSummaryItem"],
};
