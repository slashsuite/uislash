import { Button, ButtonGroup, SignOff, Stack, Text } from "@slashsuite/ui-react";

/** Name the role and show which version the reviewer approved. */
export const DoDecision = () => (
  <SignOff
    role="Product owner"
    subject="Release plan"
    version="v3"
    decision={{
      outcome: "approved",
      by: "Sam Lee",
      date: "12 March 2026",
      dateTime: "2026-03-12",
      version: "v3",
    }}
  />
);

/** Two buttons leave out the role, the version and the reason for rejection. */
export const DontDecision = () => (
  <Stack gap="md">
    <Text>Release plan</Text>
    <ButtonGroup>
      <Button>Approve</Button>
      <Button variant="outline">Reject</Button>
    </ButtonGroup>
  </Stack>
);
