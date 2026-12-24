import type { ReactElement, ReactNode } from "react";
import { ContainerFrame } from "./Container.js";
import { cx } from "./cx.js";
import { useSidebarMode } from "./layoutConstraints.js";
import {
  AppShellRail,
  type AppShellNavGroup,
  type SidebarControls,
  type ShellSidenav,
} from "./AppShellRail.js";
/**
 * The main area, the skip link's target: focusable from script only, so it takes the focus with no
 * ring of its own. In a Container unless `bleed`; beside a rail (`inRow`) the row is the Container,
 * so main only grows and keeps the vertical padding, `bleed` or not.
 */
function ShellMain({
  id,
  bleed,
  hideChromeInPrint,
  inRow = false,
  divider = false,
  children,
}: {
  id: string;
  bleed: boolean;
  hideChromeInPrint: boolean;
  inRow?: boolean;
  divider?: boolean;
  children: ReactNode;
}): ReactElement {
  if (inRow) {
    return (
      <main
        id={id}
        tabIndex={-1}
        className={cx(
          "flex min-w-0 flex-1 flex-col py-8 outline-none",
          divider &&
            "lg:min-h-[calc(100dvh-var(--app-header))] lg:border-s border-slate-200 lg:ps-8",
          divider && hideChromeInPrint && "print:border-s-0! print:min-h-0! print:ps-0!",
          hideChromeInPrint && "print:p-0",
        )}
      >
        {children}
      </main>
    );
  }
  return (
    <main id={id} tabIndex={-1} className="flex flex-1 flex-col outline-none">
      {bleed ? (
        children
      ) : (
        <ContainerFrame className={cx("py-8", hideChromeInPrint && "print:p-0")}>
          {children}
        </ContainerFrame>
      )}
    </main>
  );
}

/**
 * Main, alone or beside the `sidenav` rail. With a rail one Container holds both side by side, so
 * the rail starts at the brand's x and main gets no Container of its own.
 */
export function ShellBody({
  observe,
  sidebarControls,
  mainId,
  sidenav,
  sidenavLabel,
  railOptions,
  bleed,
  hideChromeInPrint,
  children,
}: {
  sidebarControls: SidebarControls;
  observe: (frame: HTMLElement | null) => (() => void) | undefined;
  mainId: string;
  sidenav: AppShellNavGroup[] | undefined;
  sidenavLabel: string;
  railOptions: {
    sidenavOpen: ShellSidenav["sidenavOpen"];
    sidenavDivider: boolean | undefined;
    sidenavHeader: ReactNode;
    sidenavFooter: ReactNode;
  };
  bleed: boolean | "full";
  hideChromeInPrint: boolean;
  children: ReactNode;
}): ReactElement {
  const { mode, measured } = useSidebarMode();
  const divider = !!railOptions.sidenavDivider && (!measured || mode !== "overlay");
  if (!sidenav?.length) {
    return (
      <ShellMain id={mainId} bleed={bleed !== false} hideChromeInPrint={hideChromeInPrint}>
        {children}
      </ShellMain>
    );
  }
  return (
    <ContainerFrame
      ref={observe}
      wide={bleed === "full"}
      className={cx("flex flex-1", !divider && "lg:gap-10", hideChromeInPrint && "print:p-0")}
    >
      <AppShellRail
        {...railOptions}
        controls={sidebarControls}
        groups={sidenav}
        label={sidenavLabel}
        hideChromeInPrint={hideChromeInPrint}
      />
      <ShellMain
        id={mainId}
        bleed={bleed !== false}
        hideChromeInPrint={hideChromeInPrint}
        inRow
        divider={divider}
      >
        {children}
      </ShellMain>
    </ContainerFrame>
  );
}
