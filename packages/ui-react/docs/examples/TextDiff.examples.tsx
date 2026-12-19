import { TextDiff } from "@slashsuite/ui-react";

/** Keep the lines around the change so readers can place it. */
export const DoChange = () => (
  <TextDiff
    label="Report delivery, version 2 to 3"
    lines={[
      { change: "unchanged", text: "Export a monthly report as PDF." },
      { change: "removed", text: "Email the report to team leads." },
      { change: "added", text: "Post the report on the shared page." },
      { change: "unchanged", text: "Show totals per region." },
    ]}
  />
);

/** Repeating both paragraphs makes readers hunt for the one sentence that changed. */
export const DontChange = () => (
  <TextDiff
    label="Report delivery, version 2 to 3"
    lines={[
      {
        change: "removed",
        text: "Export a monthly report as PDF. Email the report to team leads. Show totals per region.",
      },
      {
        change: "added",
        text: "Export a monthly report as PDF. Post the report on the shared page. Show totals per region.",
      },
    ]}
  />
);
