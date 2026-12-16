import { AppShell as Shell } from "@slashsuite/ui-react";
export const page = (
  <Shell sidenav>
    <Shell // expect: uislash/no-nested-sidenav
      sidenav
    />
  </Shell>
);
