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

const settingsPages = {
  Tokens: "privacy",
  Models: "settings",
  Machine: "self-host",
  Schedules: "table",
} satisfies Record<string, IconName>;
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
] satisfies { label: string; pages: Record<string, IconName> }[];
const choices = (labels: string[]) => labels.map((label) => ({ label, value: label }));
const teams = choices(["All teams", "Design", "Engineering"]);
const environments = [
  { value: "Live", label: "Live" },
  {
    value: "Test",
    label: (
      <Cluster as="span" gap="xs" wrap={false}>
        <Icon name="alert" size="md" />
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
const pages = sections
  .flatMap((section) => Object.keys(section.pages))
  .concat(Object.keys(settingsPages));
function links(entries: Record<string, IconName>, page: string) {
  return Object.entries(entries).map(([name, icon]) => ({
    label: name,
    icon: <Icon name={icon} size="lg" />,
    href: href(name),
    selected: name === page,
  }));
}
function subscribe(change: () => void) {
  window.addEventListener("hashchange", change);
  return () => window.removeEventListener("hashchange", change);
}
function currentPage() {
  return pages.find((name) => href(name) === window.location.hash) ?? "Home";
}
type Account = "member" | "long" | "guest" | "checking" | "unavailable";
function useAccountFooter(account: Account, page: string) {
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
  const settings = { label: "Settings", items: links(settingsPages, page) };
  if (session === "checking" || session === "unavailable" || session === "guest") {
    const status = {
      checking: "Checking account…",
      unavailable: "Account unavailable",
      guest: "Sign in",
    }[session];
    return (
      <AppShellAccount
        key={session}
        ref={returnFocus}
        settings={settings}
        status={status}
        action={
          session === "checking" ? (
            <Text aria-live="polite">{status}</Text>
          ) : (
            <Button variant="outline" onClick={() => change("member")}>
              {session === "guest" ? "Sign in" : "Retry"}
            </Button>
          )
        }
      />
    );
  }
  return (
    <AppShellAccount
      key={session}
      settings={settings}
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
  const footer = useAccountFooter(account, page);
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
      sidenav={sections.map(({ label, pages: destinations }) => ({
        label,
        items: links(destinations, page),
      }))}
      sidenavFooter={footer}
    >
      <Stack gap="lg">
        <PageHeader
          title={page}
          description={
            <Cluster as="span" gap="xs">
              {Object.hasOwn(settingsPages, page) && <Pill icon="settings">Settings</Pill>}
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
