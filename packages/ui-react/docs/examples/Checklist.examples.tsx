import { Checkbox, Checklist, Stack } from "@slashsuite/ui-react";

/** Say why a check does not apply so readers can distinguish it from unfinished work. */
export const DoStates = () => (
  <Checklist
    title="Launch readiness"
    items={[
      { id: "notice", title: "Privacy notice published", state: "done" },
      {
        id: "payments",
        title: "Payment provider in live mode",
        state: "na",
        reason: "No payments in this release",
      },
    ]}
  />
);

/** An unticked box leaves readers guessing whether the check still needs work. */
export const DontStates = () => (
  <Stack>
    <Checkbox label="Privacy notice published" defaultChecked />
    <Checkbox label="Payment provider in live mode" />
  </Stack>
);
