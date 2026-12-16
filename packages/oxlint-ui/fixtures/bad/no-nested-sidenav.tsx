import { AppShell as Shell } from "@slashsuite/ui-react";
export const page = (
  <Shell sidenav={main}>
    <Shell sidenav={other} />
    // expect: uislash/no-nested-sidenav
  </Shell>
);
