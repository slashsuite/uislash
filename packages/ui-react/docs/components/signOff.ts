import type { ComponentPage } from "./types";

export const signOffPage: ComponentPage = {
  slug: "sign-off",
  name: "SignOff",
  summary: "One role's decision on a version of a record.",
  whenToUse:
    "A reviewer can approve a record, refuse it or send it back. An edit calls for another decision.",
  pairs: ["SignOff/Decision"],
  usage: {
    do: [
      "Store the decision in your app and pass it back as `decision`. Set `by` to whoever signed, including a deputy. Format `date` for the reader and supply its ISO value in `dateTime`.",
      "Pass the version on screen now as `version`. A decision on another version is stale. The card keeps the old result and asks for a new decision.",
      "Give only the callbacks the reviewer may use. Check permissions and the version again when saving. Reject the promise with an error to keep the dialog open and explain what went wrong.",
      "Put two roles side by side in a `CardGrid` with `columns={2}`.",
    ],
    dont: [
      "Do not pass the decision's own version as `version` to hide that the record changed.",
      "Do not use it for a yes-or-no before one action. Use a `ConfirmDialog`.",
    ],
  },
  accessibility: [
    "The card is an article named by the role. A word beside the heading gives the state even without colour.",
    "Refuse and Send back require a reason. The field shows its own error on an empty submit.",
    "Focus returns to the button that opened the dialog. When the saved decision removes that button, focus moves to the status.",
  ],
  api: ["SignOff"],
  types: ["SignOffDecision", "SignOffOutcome", "SignOffLabels"],
};
