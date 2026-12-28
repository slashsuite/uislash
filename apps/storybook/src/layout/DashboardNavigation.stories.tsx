import { useSyncExternalStore, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  AppShell,
  AppShellBrand,
  Button,
  Card,
  Caption,
  IconButton,
  PageHeader,
  Pill,
  SegmentedControl,
  Select,
  Stack,
  Text,
} from "@slashsuite/ui-react";
import { layoutPage } from "../../../../packages/ui-react/docs/examples/DemoShell.js";

export default {
  title: "Layout/AppShell",
  parameters: { layout: "fullscreen", bare: true },
  beforeEach: layoutPage,
} satisfies Meta;

const sections = [
  { label: "Work", pages: ["Home", "Queue", "Timeline", "Alerts", "Overview"] },
  { label: "Projects", pages: ["All projects", "My work", "Steering", "New request"] },
  { label: "Settings", pages: ["Tokens", "Models", "Machine", "Schedules"] },
];
const choices = (labels: string[]) => labels.map((label) => ({ label, value: label }));
const teams = choices(["All teams", "Design", "Engineering"]);
const environments = choices(["Live", "Test"]);
const href = (page: string) => "#" + page.toLowerCase().replaceAll(" ", "-");
const pages = sections.flatMap((section) => section.pages);
function subscribe(change: () => void) {
  window.addEventListener("hashchange", change);
  return () => window.removeEventListener("hashchange", change);
}
function currentPage() {
  return pages.find((name) => href(name) === window.location.hash) ?? "Home";
}
function Dashboard() {
  const page = useSyncExternalStore(subscribe, currentPage, () => "Home");
  const [team, setTeam] = useState("All teams");
  const [environment, setEnvironment] = useState("Live");
  const [signedIn, setSignedIn] = useState(true);
  if (!signedIn)
    return (
      <AppShell brand="Orbit">
        <PageHeader title="Signed out" />
        <Button onClick={() => setSignedIn(true)}>Return to dashboard</Button>
      </AppShell>
    );
  return (
    <AppShell
      bleed="full"
      sidenavMode="fixed"
      brand={<AppShellBrand href="#home" label="Orbit" />}
      controls={
        <>
          {environment === "Test" && <Pill tone="accent">Test</Pill>}
          <IconButton icon="bell" variant="ghost" count={3} label="Alerts" href="#alerts" />
          <Pill dot tone="positive">
            Online
          </Pill>
        </>
      }
      sidenavHeader={
        <Select
          aria-label="Team"
          width="full"
          size="md"
          items={teams}
          value={team}
          onChange={(event) => setTeam(event.target.value)}
        />
      }
      sidenav={sections.map(({ label, pages: links }) => ({
        label,
        placement: label === "Settings" ? "end" : undefined,
        control: label === "Projects" && (
          <SegmentedControl
            fill
            label="Environment"
            items={environments}
            value={environment}
            onChange={setEnvironment}
          />
        ),
        items: links.map((name) => ({ label: name, href: href(name), selected: name === page })),
      }))}
      sidenavFooter={
        <Stack gap="xs" align="start">
          <Text strong>Alex Morgan</Text>
          <Caption tone="muted" breakWords>
            alex.morgan@research-studio.example
          </Caption>
          <Button size="sm" variant="ghost" onClick={() => setSignedIn(false)}>
            Sign out
          </Button>
        </Stack>
      }
    >
      <Stack gap="lg">
        <PageHeader title={page} description={team + " · " + environment} />
        <DashboardCards page={page} team={team} environment={environment} />
      </Stack>
    </AppShell>
  );
}
export const DashboardNavigation: StoryObj = { render: () => <Dashboard /> };

function DashboardCards({
  page,
  team,
  environment,
}: {
  page: string;
  team: string;
  environment: string;
}) {
  if (page === "Home")
    return (
      <>
        <Card title="Today">
          <Text>Three requests need review. The next release is ready for testing.</Text>
        </Card>
        <Card title="Active projects">
          <Stack gap="sm">
            <Text>Atlas · Release review</Text>
            <Text>Beacon · Design in progress</Text>
          </Stack>
        </Card>
      </>
    );
  if (page === "My work")
    return (
      <>
        <Card title="Assigned to you">
          <Text>Review the Atlas release notes.</Text>
        </Card>
        <Card title="Upcoming">
          <Text>Plan the Beacon design review with your team.</Text>
        </Card>
      </>
    );
  return (
    <Card title={page + " · " + team}>
      <Text>{environment === "Test" ? "Test workspace" : "Live workspace"}</Text>
    </Card>
  );
}
