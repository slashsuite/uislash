import { Button, Text, Tooltip } from "@slashsuite/ui-react";

/** A short description on a term: the page says what it needs, and the tooltip explains the word. */
export const DoTooltip = () => (
  <Text>
    Billed by{" "}
    <Tooltip text="The plan bills per seat: each person who can sign in counts once a month.">
      seat
    </Tooltip>
    , at <Tooltip text="Before VAT">£8</Tooltip> a month
  </Text>
);

/** A button inside a Tooltip: two tab stops for one thing, and the reason why it is there is hidden. */
export const DontTooltip = () => (
  <Tooltip text="Deletes every build in the project">
    <Button tone="danger">Delete</Button>
  </Tooltip>
);
