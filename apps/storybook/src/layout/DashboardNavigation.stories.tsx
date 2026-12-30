import { useSyncExternalStore, useState, useRef } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  AppShell,
  AppShellBrand,
  AppShellAccount,
  Icon,
  type IconName,
  Cluster,
  ClusterGrow,
  Button,
  Card,
  Caption,
  IconButton,
  PageHeader,
  Pill,
  SegmentedControl,
  Select,
  Stack,
  Show,
  Text,
} from "@slashsuite/ui-react";
import { layoutPage } from "../../../../packages/ui-react/docs/examples/DemoShell.js";

export default {
  title: "Layout/AppShell",
  parameters: { layout: "fullscreen", bare: true },
  beforeEach: layoutPage,
} satisfies Meta;

const scrollLabels: Record<string, string> = {
  Work: "Scroll up to Work",
  Settings: "Scroll down to Settings",
};
const sections = [
  {
    label: "Work",
    pages: {
      Home: "grid",
      "Today’s Focus": "capture",
      Queue: "page",
      Timeline: "branch",
      Alerts: "bell",
      Overview: "review",
    },
  },
  {
    label: "Projects",
    pages: {
      "All projects": "briefcase",
      "My work": "check",
      Steering: "compass",
      "New request": "plus",
    },
  },
  {
    label: "Settings",
    pages: { Tokens: "privacy", Models: "settings", Machine: "self-host", Schedules: "table" },
  },
] satisfies { label: string; pages: Record<string, IconName> }[];
const choices = (labels: string[]) => labels.map((label) => ({ label, value: label }));
const teams = choices(["All teams", "Design", "Engineering"]);
const environments = [
  { value: "Live", label: "Live" },
  {
    value: "Test",
    label: (
      <Cluster as="span" gap="xs" wrap={false}>
        <Icon name="alert" size="sm" />
        Test
      </Cluster>
    ),
  },
];
const alerts = (
  <IconButton size="lg" icon="bell" variant="ghost" count={3} label="Alerts" href="#alerts" />
);
const online = (
  <Pill dot tone="positive">
    Online
  </Pill>
);
const href = (page: string) => "#" + page.toLowerCase().replace("’", "").replaceAll(" ", "-");
const pages = sections.flatMap((section) => Object.keys(section.pages));
function subscribe(change: () => void) {
  window.addEventListener("hashchange", change);
  return () => window.removeEventListener("hashchange", change);
}
function currentPage() {
  return pages.find((name) => href(name) === window.location.hash) ?? "Home";
}
type Account = "member" | "long" | "guest" | "checking" | "unavailable";
function useAccountFooter(account: Account) {
  const [session, setSession] = useState(account);
  const restore = useRef(false);
  function change(next: Account) {
    restore.current = true;
    setSession(next);
  }
  function returnFocus(button: HTMLButtonElement | null) {
    if (restore.current && button?.checkVisibility()) {
      button.focus();
      restore.current = false;
    }
  }
  const long = session === "long";
  if (session === "checking") return <Text aria-live="polite">Checking account…</Text>;
  if (session === "unavailable")
    return (
      <Cluster gap="xs">
        <Caption>Account unavailable</Caption>
        <Button variant="outline" size="sm" onClick={() => change("member")}>
          Retry
        </Button>
      </Cluster>
    );
  if (session === "guest")
    return (
      <Button ref={returnFocus} variant="outline" onClick={() => change("member")}>
        Sign in
      </Button>
    );
  return (
    <AppShellAccount
      ref={returnFocus}
      nameProps={{ "data-account-name": "" }}
      name={long ? "Alexandra Morgan-Santiago van der Westhuizen" : "Alex Morgan"}
      identity={long ? "alexandra.morgan-santiago@research-studio.example" : "alex@orbit.test"}
      roles={["Workspace admin"]}
      action={
        <Button variant="outline" onClick={() => change("guest")}>
          Sign out
        </Button>
      }
    />
  );
}
function Dashboard({ account }: { account: Account }) {
  const page = useSyncExternalStore(subscribe, currentPage, () => "Home");
  const [team, setTeam] = useState("All teams");
  const [environment, setEnvironment] = useState("Live");
  const footer = useAccountFooter(account);
  return (
    <AppShell
      bleed="full"
      sidenavMode="fixed"
      brand={<AppShellBrand href="#home" label="Orbit" />}
      controls={
        <>
          <SegmentedControl
            size="sm"
            label="Application environment"
            items={environments}
            value={environment}
            onChange={setEnvironment}
          />
          {alerts}
          <Show from="sm">{online}</Show>
        </>
      }
      sidenavHeader={
        <Cluster wrap={false}>
          <ClusterGrow>
            <Select
              aria-label="Team"
              width="full"
              size="md"
              items={teams}
              value={team}
              onChange={(event) => setTeam(event.target.value)}
            />
          </ClusterGrow>
          <Show below="lg">
            <Pill
              icon={environment === "Test" ? "alert" : undefined}
              tone={environment === "Test" ? "warn" : "neutral"}
            >
              {environment}
            </Pill>
          </Show>
        </Cluster>
      }
      sidenav={sections.map(({ label, pages: links }) => ({
        label,
        scrollLabel: scrollLabels[label],
        items: Object.entries(links).map(([name, icon]) => ({
          label: name,
          icon: <Icon name={icon} size="lg" />,
          href: href(name),
          selected: name === page,
        })),
      }))}
      sidenavFooter={footer}
    >
      <Stack gap="lg">
        <PageHeader
          title={page}
          description={
            <Cluster as="span" gap="xs">
              {team + " · " + environment}
              <Show as="span" below="sm">
                {online}
              </Show>
            </Cluster>
          }
        />
        <DashboardCards page={page} team={team} environment={environment} />
      </Stack>
    </AppShell>
  );
}
export const DashboardNavigation: StoryObj<{ account: Account }> = {
  args: { account: "member" },
  argTypes: {
    account: { control: "select", options: ["member", "long", "guest", "checking", "unavailable"] },
  },
  render: ({ account }) => <Dashboard key={account} account={account} />,
};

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
