import type { Case } from "./cases.js";
const lines = (...text: string[]) => `${text.join("\n")}\n`;

export const SIDEBAR_CASES: Case[] = [
  {
    name: "JSX prose and generics leave subsequent siblings in their own scope",
    path: "src/routes.tsx",
    source: lines(
      'import { AppShell as Frame } from "@slashsuite/ui-react";',
      "export const prose = <p>Don't</p>;",
      "export const forced = <Frame sidebarMode />;",
      "export const first = <Frame sidenav={x}><div>{f<string>()}</div></Frame>;",
      "export const second = <Frame sidenav={y} />;",
      "export const outer = <Frame sidenav={x as Array<Item>}>",
      "  <p>Don't nest</p>",
      "  <Frame sidenav={b} sidebarMode />",
      "</Frame>;",
      'export const example = <p>import "@slashsuite/ui-react/AppShellRail"</p>;',
      "export const wrapped = <Frame sidenav><p>Don't</p><Wrap><p>it's</p><Frame sidenav/></Wrap></Frame>;",
    ),
    expect: [
      ["no-forced-sidebar-mode", 3],
      ["no-forced-sidebar-mode", 8],
      ["no-nested-sidenav", 8],
    ],
  },
  {
    name: "references and destructuring keys do not shadow a shell",
    path: "src/routes.tsx",
    source: lines(
      'import { AppShell as Frame } from "@slashsuite/ui-react";',
      "export function pane(props: P) { const { Frame: other } = props; return <Frame sidebarMode/>; }",
      "export function area() { if (Frame) { return <Frame sidebarMode/>; } }",
      "export function view(props: P) { const { other: Frame } = props; return <Frame sidebarMode/>; }",
    ),
    expect: [
      ["no-forced-sidebar-mode", 2],
      ["no-forced-sidebar-mode", 3],
    ],
  },
  {
    name: "private rail module literals in static imports and re-exports",
    path: "src/routes.ts",
    source: lines(
      'import type { Rail as R } from "@hackcove/ui-react/src/AppShellRail.tsx";',
      "export type { X } from",
      '  "@slashsuite/ui-react/dist/layout/AppShellRail.js";',
      'export * from "@slashsuite/ui-react/AppShellRail";',
      'import "@slashsuite/ui-react/src/AppShellRail";',
    ),
    expect: [
      ["no-private-shell-rail", 1],
      ["no-private-shell-rail", 3],
      ["no-private-shell-rail", 4],
      ["no-private-shell-rail", 5],
    ],
  },
  {
    name: "aliased managed shells and explicit forced attributes",
    path: "src/routes.tsx",
    source: lines(
      'import { AppShell as Frame, AppShell } from "@hackcove/ui-react";',
      "export const page = <Frame sidenav={links}",
      " sidebarMode={mode}>",
      " <AppShell sidenav={more}",
      "   forceSidebarMode />",
      "</Frame>;",
    ),
    expect: [
      ["no-forced-sidebar-mode", 3],
      ["no-nested-sidenav", 4],
      ["no-forced-sidebar-mode", 5],
    ],
  },
  {
    name: "local panels, wrappers, preferences and spreads",
    path: "src/routes.tsx",
    source: lines(
      'import { AppShell as Frame, SidebarLayout } from "@slashsuite/ui-react";',
      'import { AppShell } from "./local";',
      "export const page = <Frame sidenav={links} sidebarPreference={choice} {...props}>",
      " <SidebarLayout><nav/><aside/><Frame sidenav={local}/></SidebarLayout>",
      " <><Frame sidenav={local}/></>",
      " {show && <Frame sidenav={local}/>}",
      " <Frame {...props}/><AppShell sidebarMode sidenav={more}/>",
      "</Frame>;",
      "export const other = <Frame><Frame sidenav={local}/></Frame>;",
    ),
    expect: [],
  },
  {
    name: "comments, strings, types and unrelated imports supply no bindings",
    path: "src/routes.tsx",
    source: lines(
      '// import {AppShell as Frame} from "@slashsuite/ui-react";',
      '/* import "@hackcove/ui-react/AppShellRail"; */',
      'import type { AppShell as Typed } from "@slashsuite/ui-react";',
      'import { type AppShell as TypeOnly, Card as AppShell } from "@slashsuite/ui-react";',
      'import { Rail } from "@other/ui-react/AppShellRail";',
      'export const example = `import { AppShell as Frame } from "@slashsuite/ui-react";`;',
      "export const page = <><Frame sidebarMode/><AppShell sidebarMode/><Typed sidebarMode/><TypeOnly sidebarMode/></>;",
    ),
    expect: [],
  },
  {
    name: "shadowing stays local to the parameter or block",
    path: "src/routes.tsx",
    source: lines(
      'import { AppShell /* shell */ as Frame } from "@slashsuite/ui-react";',
      "export function pane({Frame}: Props): JSX.Element { return <Frame sidebarMode/>; }",
      "export const local = (Frame: Component) => <Frame forceSidebarMode/>;",
      "export function other() { const Frame = Local; return <Frame sidebarMode/>; }",
      'export const sample = "<Frame sidebarMode/>"; // <Frame sidebarMode/>',
      "export const page = <Frame /* sidebarMode */ forceSidebarMode/>;",
    ),
    expect: [["no-forced-sidebar-mode", 6]],
  },
];
