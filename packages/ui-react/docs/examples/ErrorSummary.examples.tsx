import { Callout, ErrorSummary, Field, Input, Stack } from "@slashsuite/ui-react";

/** Each error is a link to its field, with the same words as the field's own error. */
export const DoSummary = () => (
  <Stack gap="md">
    <ErrorSummary
      items={[
        { field: "do-email", message: "Enter an email address with an @" },
        { field: "do-postcode", message: "Enter a postcode" },
      ]}
    />
    <Field label="Email" htmlFor="do-email" error="Enter an email address with an @">
      <Input id="do-email" defaultValue="sam.example.com" />
    </Field>
    <Field label="Postcode" htmlFor="do-postcode" error="Enter a postcode">
      <Input id="do-postcode" />
    </Field>
  </Stack>
);

/** Plain text in an alert: no way to reach a field, and it cuts off the field errors being read. */
export const DontSummary = () => (
  <Stack gap="md">
    <Callout tone="danger" title="There is a problem">
      Enter an email address with an @. Enter a postcode.
    </Callout>
    <Field label="Email" error="Enter an email address with an @">
      <Input defaultValue="sam.example.com" />
    </Field>
    <Field label="Postcode" error="Enter a postcode">
      <Input />
    </Field>
  </Stack>
);
