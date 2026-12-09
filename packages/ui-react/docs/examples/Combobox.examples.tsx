import { Checkbox, Combobox, Fieldset, Select } from "@slashsuite/ui-react";

/** A choice from a long list is a `Combobox`: typing a few letters finds it. */
export const DoTimeZone = () => (
  <Combobox
    label="Time zone"
    defaultValue="Europe/Amsterdam"
    width="md"
    items={[
      "Africa/Johannesburg",
      "America/New_York",
      "Asia/Singapore",
      "Asia/Tokyo",
      "Australia/Sydney",
      "Europe/Amsterdam",
      "Europe/London",
      "Pacific/Auckland",
    ].map((zone) => ({ value: zone, label: zone.replace("_", " ") }))}
  />
);

/** A `Select` of a long list makes the person scroll through every entry for theirs. */
export const DontTimeZone = () => (
  <Select
    aria-label="Time zone"
    defaultValue="Europe/Amsterdam"
    items={[
      "Africa/Johannesburg",
      "America/New_York",
      "Asia/Singapore",
      "Asia/Tokyo",
      "Australia/Sydney",
      "Europe/Amsterdam",
      "Europe/London",
      "Pacific/Auckland",
    ].map((zone) => ({ value: zone, label: zone.replace("_", " ") }))}
  />
);

/** Many picks from a long list are a `Combobox multiple`: type to find each, and the picks show as chips. */
export const DoTags = () => (
  <Combobox
    label="Tags"
    multiple
    defaultValue={["design", "forms", "themes"]}
    width="md"
    items={[
      "Accessibility",
      "Analytics",
      "API",
      "Billing",
      "Build",
      "Design",
      "Docs",
      "Email",
      "Forms",
      "i18n",
      "Mobile",
      "Onboarding",
      "Performance",
      "Privacy",
      "Search",
      "Security",
      "Settings",
      "Storage",
      "Testing",
      "Themes",
    ].map((tag) => ({ value: tag.toLowerCase(), label: tag }))}
  />
);

/** A checkbox per tag makes the person read every one of twenty to find theirs. */
export const DontTags = () => (
  <Fieldset label="Tags">
    {[
      "Accessibility",
      "Analytics",
      "API",
      "Billing",
      "Build",
      "Design",
      "Docs",
      "Email",
      "Forms",
      "i18n",
      "Mobile",
      "Onboarding",
      "Performance",
      "Privacy",
      "Search",
      "Security",
      "Settings",
      "Storage",
      "Testing",
      "Themes",
    ].map((tag) => (
      <Checkbox key={tag} label={tag} defaultChecked={tag === "Design"} />
    ))}
  </Fieldset>
);
