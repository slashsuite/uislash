import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button, ErrorSummary, Field, FormLayout, Input } from "@slashsuite/ui-react";
import * as examples from "../../../packages/ui-react/docs/examples/ErrorSummary.examples.js";

const meta: Meta = { title: "Forms/ErrorSummary" };
export default meta;
type S = StoryObj;

/** Two errors, each a link to its field. */
export const Default: S = {
  render: () => (
    <div className="max-w-xl">
      <ErrorSummary
        items={[
          { field: "email", message: "Enter an email address with an @" },
          { field: "postcode", message: "Enter a postcode" },
        ]}
      />
    </div>
  ),
};

/** A form after a failed submit: the summary first in the children, with the focus on it. */
export const InFormLayout: S = {
  render: () => (
    <FormLayout
      title="Delivery details"
      actions={<Button type="submit">Save</Button>}
      onSubmit={(event) => event.preventDefault()}
    >
      <ErrorSummary
        items={[
          { field: "summary-email", message: "Enter an email address with an @" },
          { field: "summary-postcode", message: "Enter a postcode" },
        ]}
      />
      <Field label="Email" htmlFor="summary-email" error="Enter an email address with an @">
        <Input id="summary-email" defaultValue="sam.example.com" />
      </Field>
      <Field label="Postcode" htmlFor="summary-postcode" error="Enter a postcode">
        <Input id="summary-postcode" />
      </Field>
    </FormLayout>
  ),
};

export const DoSummary: S = {
  render: examples.DoSummary,
};

export const DontSummary: S = {
  render: examples.DontSummary,
};
