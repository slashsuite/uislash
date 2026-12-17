import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  AppShell,
  AppShellBrand,
  Card,
  Cluster,
  Field,
  Input,
  SidebarLayout,
  SideColumn,
  Stack,
  TextLink,
  ThreeColumnLayout,
} from "@slashsuite/ui-react";
import { layoutPage } from "../../../../packages/ui-react/docs/examples/DemoShell.js";
import { ListPage, DetailPage } from "./pages.js";
import { suiteGroups } from "./suite.js";

const meta: Meta = {
  title: "Layout/AppShell",
  parameters: { layout: "fullscreen", bare: true },
  beforeEach: layoutPage,
};
export default meta;
const pairs = {
  "xs/xs": ["xs", "xs"],
  "xs/sm": ["xs", "sm"],
  "sm/xs": ["sm", "xs"],
  "sm/sm": ["sm", "sm"],
} as const;
const routes = ["List", "Detail", "Local", "xs/xs", "xs/sm", "sm/xs", "sm/sm"] as const;
type Route = (typeof routes)[number];
function Page({ route }: { route: Route }) {
  const draft = (
    <div role="region" aria-label="Draft">
      <Field label="Draft note" htmlFor="draft">
        <Input id="draft" />
      </Field>
    </div>
  );
  const folders = <TextLink href="#quotes">All quotes</TextLink>;
  if (route === "Detail") return <DetailPage>{draft}</DetailPage>;
  if (route === "List")
    return (
      <SideColumn asideWidth="sm" aside={<Card title="Summary">Four quotes</Card>}>
        <Stack>
          {draft}
          <ListPage />
        </Stack>
      </SideColumn>
    );
  if (route === "Local")
    return (
      <SidebarLayout asideLabel="Folders" aside={folders}>
        <Stack>
          {draft}
          <ListPage />
        </Stack>
      </SidebarLayout>
    );
  const [leftWidth, rightWidth] = pairs[route];
  return (
    <ThreeColumnLayout
      left={folders}
      leftLabel="Folders"
      right={<Card title="Client">Naledi Mokoena</Card>}
      rightLabel="Client details"
      leftWidth={leftWidth}
      rightWidth={rightWidth}
    >
      <Stack>
        {draft}
        <ListPage />
      </Stack>
    </ThreeColumnLayout>
  );
}
function Matrix({ initial }: { initial?: Route }) {
  const [route, setRoute] = useState(initial ?? "List");
  const [preference] = useState<"rail" | "expanded">(() =>
    localStorage.getItem("suite.sidebar") === "rail" ? "rail" : "expanded",
  );
  return (
    <AppShell
      data-testid="shell"
      bleed="full"
      brand={<AppShellBrand href="#" label="Slash Suite" />}
      sidenav={suiteGroups}
      sidebarPreference={preference}
      onSidebarPreferenceChange={(next) => localStorage.setItem("suite.sidebar", next)}
    >
      <Stack>
        {!initial && (
          <nav aria-label="Pages">
            <Cluster>
              {routes.map((name) => (
                <TextLink
                  key={name}
                  href={"#" + name}
                  aria-current={name === route ? "page" : undefined}
                  onClick={(event) => {
                    event.preventDefault();
                    setRoute(name);
                  }}
                >
                  {name}
                </TextLink>
              ))}
            </Cluster>
          </nav>
        )}
        <Page key={route} route={route} />
      </Stack>
    </AppShell>
  );
}
export const AdaptiveList: StoryObj = { render: () => <Matrix initial="List" /> };
export const AdaptiveDetail: StoryObj = { render: () => <Matrix initial="Detail" /> };
export const AdaptiveLocal: StoryObj = { render: () => <Matrix initial="Local" /> };
export const AdaptiveXsXs: StoryObj = { render: () => <Matrix initial="xs/xs" /> };
export const AdaptiveXsSm: StoryObj = { render: () => <Matrix initial="xs/sm" /> };
export const AdaptiveSmXs: StoryObj = { render: () => <Matrix initial="sm/xs" /> };
export const AdaptiveSmSm: StoryObj = { render: () => <Matrix initial="sm/sm" /> };
export const Routes: StoryObj = { render: () => <Matrix /> };
