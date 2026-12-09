import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button, CookieBanner, CookiePreferences, Stack } from "@slashsuite/ui-react";
import * as examples from "../../../packages/ui-react/docs/examples/CookieConsent.examples.js";

const meta: Meta = { title: "Content/Cookie consent" };
export default meta;
type S = StoryObj;

const CATEGORIES = [
  { id: "needed", label: "Needed", description: "Sign-in and the cart.", required: true },
  { id: "analytics", label: "Analytics", description: "Which pages people read." },
  { id: "ads", label: "Advertising", description: "Our ads on other sites." },
];

/** The banner in the flow, with and without a policy link, and the preferences behind a button. */
export const Default: S = {
  render: function Render() {
    const [open, setOpen] = useState(false);
    const [choice, setChoice] = useState<Record<string, boolean>>({ analytics: true });
    return (
      <Stack gap="md">
        <CookieBanner
          placement="inline"
          policyHref="#cookies"
          onAccept={() => undefined}
          onReject={() => undefined}
          onManage={() => setOpen(true)}
        >
          We use cookies to keep you signed in and, if you allow it, to see which pages people read.
        </CookieBanner>
        <CookieBanner
          placement="inline"
          onAccept={() => undefined}
          onReject={() => undefined}
          onManage={() => setOpen(true)}
        >
          This site uses cookies.
        </CookieBanner>
        <div>
          <Button variant="outline" onClick={() => setOpen(true)}>
            Cookie settings
          </Button>
        </div>
        {open && (
          <CookiePreferences
            categories={CATEGORIES}
            value={choice}
            onSave={setChoice}
            onClose={() => setOpen(false)}
          />
        )}
      </Stack>
    );
  },
};

/** The banner fixed to the bottom of the viewport, as a site shows it; Manage cookies opens the preferences. */
export const Fixed: S = {
  render: function Render() {
    const [open, setOpen] = useState(false);
    return (
      <>
        <CookieBanner
          policyHref="#cookies"
          onAccept={() => undefined}
          onReject={() => undefined}
          onManage={() => setOpen(true)}
        >
          We use cookies to keep you signed in and, if you allow it, to see which pages people read.
        </CookieBanner>
        {open && (
          <CookiePreferences
            categories={CATEGORIES}
            value={{}}
            onSave={() => undefined}
            onClose={() => setOpen(false)}
          />
        )}
      </>
    );
  },
};

export const DoConsent: S = {
  render: examples.DoConsent,
};

export const DontConsent: S = {
  render: examples.DontConsent,
};
