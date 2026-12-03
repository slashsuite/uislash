import type { ReactNode } from "react";
import { AppShell, Tabs, appShellRootClassFor } from "@slashsuite/ui-react";

/** A Layout story's `beforeEach`: what an app does once on its own `<html>` (reserve the scrollbar), undone when the story is left. */
export function layoutPage(): () => void {
  const root = document.documentElement;
  // The light scheme adds no class, so this is only the shell's own root class.
  const shellClasses = appShellRootClassFor("light").split(" ");
  root.classList.add(...shellClasses);
  return () => root.classList.remove(...shellClasses);
}

const nav = ["Overview", "Builds", "Snapshots", "Reviews", "Projects", "Members", "Settings"];

/** An app's shell: the brand and a long nav in their slots (on a phone both are in its menu). Every Layout story renders inside it. */
export function DemoShell({
  brand,
  subnav,
  menuLabel,
  controls,
  menuControls,
  navLabels = nav,
  footer,
  bleed = false,
  printChrome = true,
  children,
}: {
  /** Replaces the default brand link. */
  brand?: ReactNode;
  subnav?: ReactNode;
  menuLabel?: string;
  controls?: ReactNode;
  menuControls?: ReactNode;
  /** The nav's link labels; the default is the long seven-link nav every Layout story shows. */
  navLabels?: readonly string[];
  footer?: ReactNode;
  bleed?: boolean | "full";
  printChrome?: boolean;
  children: ReactNode;
}) {
  return (
    <AppShell
      brand={
        brand ?? (
          <a href="#" aria-label="Hack Cove">
            Hack Cove
          </a>
        )
      }
      nav={
        <Tabs
          label="Main"
          items={navLabels.map((label, index) => ({
            label,
            href: `#${label}`,
            selected: index === 1,
          }))}
        />
      }
      controls={controls}
      menuControls={menuControls}
      subnav={subnav}
      {...(menuLabel === undefined ? {} : { menuLabel })}
      footer={footer}
      bleed={bleed}
      printChrome={printChrome}
    >
      {children}
    </AppShell>
  );
}
