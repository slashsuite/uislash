import type { ReactElement } from "react";
import * as ui from "./index.js";

/** The side-column layouts', the wide grid cell's, the article's and the closing band's cases of `CASES` (`passthrough.harness.tsx`), each given the probe attributes `a`. */
export function layoutCases(a: Record<string, string>): Record<string, () => ReactElement> {
  return {
    AppShellAccount: () => (
      <ui.AppShellAccount
        name="Alex"
        identity="alex@orbit.test"
        action={<ui.Button>Sign out</ui.Button>}
        {...a}
      />
    ),
    CardGridSpan: () => (
      <ui.CardGridSpan from="sm" {...a}>
        x
      </ui.CardGridSpan>
    ),
    ThreeColumnLayout: () => (
      <ui.ThreeColumnLayout left="l" leftLabel="List" right="r" rightLabel="Facts" {...a}>
        x
      </ui.ThreeColumnLayout>
    ),
    SideColumn: () => (
      <ui.SideColumn aside="a" {...a}>
        x
      </ui.SideColumn>
    ),
    SidebarLayout: () => (
      <ui.SidebarLayout aside="r" {...a}>
        x
      </ui.SidebarLayout>
    ),
    DocsLayout: () => (
      <ui.DocsLayout nav={[]} asideLabel="Docs" title="t" {...a}>
        x
      </ui.DocsLayout>
    ),
    ArticleLayout: () => (
      <ui.ArticleLayout title="T" {...a}>
        x
      </ui.ArticleLayout>
    ),
    CallToAction: () => <ui.CallToAction title="T" actions="a" {...a} />,
  };
}
