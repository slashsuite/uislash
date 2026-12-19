import { useState } from "react";
import { Button, ConfirmDialog, Stack, Stepper, Text } from "@slashsuite/ui-react";

/** A few short step names, the current one given: the reader sees what is done and what is left. */
export const DoProgress = () => (
  <Stepper
    label="Checkout progress"
    steps={["Cart", "Shipping", "Payment", "Review"]}
    current={2}
  />
);

/** Sentences for step names crowd the row and hide where the reader is. */
export const DontProgress = () => (
  <Stepper
    label="Checkout progress"
    steps={[
      "Check the items in your cart",
      "Tell us where to send it",
      "Pay with a card or a transfer",
      "Read it all back once more",
    ]}
    current={2}
  />
);

export const rollout = {
  label: "Rollout progress",
  steps: ["0. Staff on isolated test data", "1. Pilot", "2. All users", "3. Retire old flow"],
  current: 2,
  gates: {
    "1. Pilot": {
      state: "waiting",
      condition: "Waits for privacy clearance from the information officer.",
    },
    "2. All users": {
      state: "locked",
      condition: "Unlocks after two pilot weeks without a critical incident.",
    },
    "3. Retire old flow": {
      state: "locked",
      condition: "Unlocks when everyone uses the new flow.",
    },
  },
} as const;

export const Gated = () => <Stepper {...rollout} />;

export const GatedWithStop = () => {
  const [open, setOpen] = useState(false);
  const [stopped, setStopped] = useState(false);
  return (
    <Stack>
      <Gated />
      {stopped && <Text>Rollout stopped</Text>}
      <Button tone="danger" disabled={stopped} onClick={() => setOpen(true)}>
        Stop rollout
      </Button>
      {open && (
        <ConfirmDialog
          title="Stop rollout?"
          description="No more users will receive the new flow."
          confirm="Stop"
          busyLabel="Stopping…"
          onConfirm={() => setStopped(true)}
          onClose={() => setOpen(false)}
        />
      )}
    </Stack>
  );
};
