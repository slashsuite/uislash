import {
  Avatar,
  AppShell,
  AppShellBrand,
  PageHeader,
  Tabs,
  LinkProvider,
  Cluster,
  Section,
  Stack,
  Text,
  TextLink,
  Show,
} from "@slashsuite/ui-react";

/** `AppShellBrand` makes the logo and the label one link, so the whole brand is the way home; `collapse` leaves only the logo below `sm`. */
export const DoBrand = () => (
  <AppShellBrand href="#" logo={<Avatar name="Quotes" size="sm" />} label="Quotes" collapse />
);

/** A logo and a name as two separate links are two targets, and the logo link has no name. Put both in `AppShellBrand`. */
export const DontBrand = () => (
  <Cluster gap="xs">
    <a href="#">
      <Avatar name="Quotes" size="sm" />
    </a>
    <TextLink href="#">Quotes</TextLink>
  </Cluster>
);

/** With a router, the app's `LinkProvider` draws the link and `AppShellBrand` adds the logo, the label and the focus ring (here a stand-in `<a>`). */
export const DoRouterBrand = () => (
  <LinkProvider link={({ href, ...rest }) => <a {...rest} href={`#${href}`} />}>
    <AppShellBrand logo={<Avatar name="Quotes" size="sm" />} label="Quotes" href="/" />
  </LinkProvider>
);

/** A link written by hand round the logo and the label, navigating in its own click handler, is a wrapper per link with no brand focus ring. Set the router once on `LinkProvider` and give `AppShellBrand` its `href`. */
export const DontRouterBrand = () => (
  <a
    href="#/"
    onClick={(event) => {
      event.preventDefault();
      history.pushState(null, "", "#/");
    }}
  >
    <Cluster gap="xs">
      <Avatar name="Quotes" size="sm" />
      <Text as="span">Quotes</Text>
    </Cluster>
  </a>
);

/** A header control that only matters on a wide screen (who is signed in) goes in a `Show from="sm"`, with a `Cluster` inside to keep the avatar and the name together. Narrow the viewport to see it go. */
export const DoHideBelow = () => (
  <Show from="sm">
    <Cluster gap="xs">
      <Avatar name="Ada Lovelace" size="sm" />
      <Text as="span">Ada Lovelace</Text>
    </Cluster>
  </Show>
);

/** Shown at every width, the name pushes the nav and the toggle off a phone's header row. */
export const DontHideBelow = () => (
  <Cluster gap="xs">
    <Avatar name="Ada Lovelace" size="sm" />
    <Text>Ada Lovelace</Text>
  </Cluster>
);

/** A `Section` with an `id`, reached by a link: inside the shell any element with an `id` lands below the sticky header, so the app writes no `scroll-margin`. */
export const DoAnchor = () => (
  <Stack gap="sm">
    <TextLink href="#pricing">See pricing</TextLink>
    <Section id="pricing" title="Pricing">
      <Text>Pay for what you review.</Text>
    </Section>
  </Stack>
);

/** A hand-written `scroll-margin` guesses the header's height and goes stale when a subnav or the notch changes it. Leave the offset to the shell. */
export const DontAnchor = () => (
  <Stack gap="sm">
    <TextLink href="#plans">See pricing</TextLink>
    <section id="plans" style={{ scrollMarginTop: 80 }}>
      <Text strong>Pricing</Text>
      <Text>Pay for what you review.</Text>
    </section>
  </Stack>
);

/** A suite of tools, each with its own pages, is a `sidenav`: one group per tool in a rail from `lg`, the current tool open, and the same groups in the Menu below it. The header keeps the brand and the toggle. */
export const DoSidenav = () => (
  <AppShell
    brand={<AppShellBrand href="#" label="Suite" />}
    sidenav={[
      { label: "Builds", items: [{ label: "Overview", href: "#builds" }] },
      {
        label: "Shots",
        current: true,
        items: [
          { label: "Latest", href: "#shots", selected: true },
          { label: "Baselines", href: "#baselines" },
        ],
      },
      { label: "Docs", items: [{ label: "Guides", href: "#guides" }] },
    ]}
  >
    <PageHeader title="Shots" description="The tools in a rail, the current one open." />
  </AppShell>
);

/** The tools as `nav` and the current tool's pages as `subnav` fill the header with links and hide every other tool's pages. Give the groups to `sidenav`. */
export const DontSidenav = () => (
  <AppShell
    brand={<AppShellBrand href="#" label="Suite" />}
    nav={
      <Tabs
        label="Tools"
        items={[
          { label: "Builds", href: "#builds" },
          { label: "Shots", href: "#shots", selected: true },
          { label: "Docs", href: "#guides" },
        ]}
      />
    }
    subnav={
      <Tabs
        label="Shots"
        items={[
          { label: "Latest", href: "#shots", selected: true },
          { label: "Baselines", href: "#baselines" },
        ]}
      />
    }
  >
    <PageHeader title="Shots" description="The tools in the header, one tool's pages under it." />
  </AppShell>
);
