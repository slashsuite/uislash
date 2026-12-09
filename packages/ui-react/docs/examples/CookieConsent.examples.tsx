import { useState } from "react";
import { Button, Callout, CookieBanner, CookiePreferences } from "@slashsuite/ui-react";

/** A banner with Accept all and Reject all side by side, and Manage cookies to choose per category. */
export const DoConsent = () => {
  const [managing, setManaging] = useState(false);
  const [choice, setChoice] = useState<Record<string, boolean>>({});
  return (
    <>
      <CookieBanner
        placement="inline"
        policyHref="#cookies"
        onAccept={() => undefined}
        onReject={() => undefined}
        onManage={() => setManaging(true)}
      >
        We use cookies to keep you signed in and, if you allow it, to see which pages people read.
      </CookieBanner>
      {managing && (
        <CookiePreferences
          categories={[
            {
              id: "needed",
              label: "Needed",
              description: "Sign-in and the cart. The site does not work without them.",
              required: true,
            },
            {
              id: "analytics",
              label: "Analytics",
              description: "Which pages people read, with no names.",
            },
            { id: "ads", label: "Advertising", description: "Our ads on other sites." },
          ]}
          value={choice}
          onSave={setChoice}
          onClose={() => setManaging(false)}
        />
      )}
    </>
  );
};

/** One Accept button in a Callout: rejecting is harder than accepting, and there is no way to choose. */
export const DontConsent = () => (
  <Callout title="We use cookies">
    By using this site you accept our cookies. <Button size="sm">OK</Button>
  </Callout>
);
