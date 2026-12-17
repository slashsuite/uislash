import { useId } from "react";
import {
  Breadcrumbs,
  Button,
  ButtonGroup,
  Card,
  CardGrid,
  DetailLayout,
  ThreeColumnLayout,
  Field,
  Fieldset,
  FormLayout,
  Input,
  KeyValue,
  KeyValueList,
  ListLayout,
  Pill,
  ProseLayout,
  Section,
  Select,
  Text,
  Textarea,
} from "@slashsuite/ui-react";

// Realistic page bodies, shared by the layout stories and the Pages stories. Each is the layout
// plus content; none sets a width or padding of its own.

const quotes = [
  ["Q-1042", "Naledi Mokoena", "R 1 240 / mo", "Accepted"],
  ["Q-1041", "Pieter van Wyk", "R 860 / mo", "Sent"],
  ["Q-1040", "Aisha Patel", "R 2 015 / mo", "Draft"],
  ["Q-1039", "Thabo Dlamini", "R 540 / mo", "Sent"],
] as const;

export function ListPage({ isEmpty = false }: { isEmpty?: boolean }) {
  return (
    <ListLayout
      title="Quotes"
      description="Every quote you have sent."
      actions={<Button>New quote</Button>}
      filters={
        <Fieldset label="Status">
          <ButtonGroup>
            <Button variant="outline" size="sm" pressed>
              All
            </Button>
            <Button variant="outline" size="sm" pressed={false}>
              Draft
            </Button>
            <Button variant="outline" size="sm" pressed={false}>
              Sent
            </Button>
            <Button variant="outline" size="sm" pressed={false}>
              Accepted
            </Button>
          </ButtonGroup>
        </Fieldset>
      }
      empty={<Text tone="muted">No quotes match these filters.</Text>}
    >
      {(isEmpty ? [] : quotes).map(([ref, name, premium, status]) => (
        <Card key={ref} aria-label={name}>
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <Text strong>{name}</Text>
              <Text>
                {ref} · {premium}
              </Text>
            </div>
            <Pill tone={status === "Accepted" ? "positive" : "neutral"}>{status}</Pill>
          </div>
        </Card>
      ))}
    </ListLayout>
  );
}

export function DetailPage({ children }: { children?: React.ReactNode }) {
  return (
    <DetailLayout
      breadcrumbs={<Breadcrumbs items={[{ label: "Quotes", href: "#quotes" }, "Q-1042"]} />}
      title="Quote Q-1042"
      description="Naledi Mokoena"
      actions={
        <>
          <Button variant="outline">Edit</Button>
          <Button>Send</Button>
        </>
      }
      aside={
        <Card title="Status">
          <KeyValueList>
            <KeyValue label="State">Accepted</KeyValue>
            <KeyValue label="Premium">R 1 240 / mo</KeyValue>
            <KeyValue label="Sent">12 Oct 2026</KeyValue>
            <KeyValue label="Valid until">11 Nov 2026</KeyValue>
          </KeyValueList>
        </Card>
      }
    >
      {children}
      <Card title="Cover">
        <Text>Life cover of R 1 500 000 with a funeral benefit, to age 65.</Text>
      </Card>
      <Card title="Notes">
        <Text>Client asked for the premium to be debited on the 25th.</Text>
      </Card>
    </DetailLayout>
  );
}

export function FormPage() {
  const id = useId();
  return (
    <FormLayout
      title="New quote"
      description="Start with who it is for."
      onSubmit={(event) => event.preventDefault()}
      actions={
        <>
          <Button type="submit">Save quote</Button>
          <Button variant="ghost">Cancel</Button>
        </>
      }
    >
      <Card title="Client">
        <div className="flex flex-col gap-4">
          <Field label="Full name" htmlFor={`${id}-name`}>
            <Input id={`${id}-name`} placeholder="Naledi Mokoena" />
          </Field>
          <Field
            label="Cover"
            htmlFor={`${id}-cover`}
            hint="Monthly premium is worked out on save."
          >
            <Select
              id={`${id}-cover`}
              defaultValue="1500000"
              items={[
                { value: "500000", label: "R 500 000" },
                { value: "1500000", label: "R 1 500 000" },
                { value: "3000000", label: "R 3 000 000" },
              ]}
            />
          </Field>
        </div>
      </Card>
      <Card title="Notes">
        <Field label="Notes" htmlFor={`${id}-notes`}>
          <Textarea id={`${id}-notes`} />
        </Field>
      </Card>
    </FormLayout>
  );
}

export function ProsePage() {
  return (
    <ProseLayout
      breadcrumbs={<Breadcrumbs items={[{ label: "Hack Cove", href: "#home" }, "Privacy"]} />}
      title="Privacy"
      description="Last updated 12 October 2026"
      gap="lg"
    >
      <Section title="What we collect">
        <Text>
          We keep the email address you write to us from and nothing else: no cookies, no analytics
          and no accounts. A message stays in one inbox until the question it asks is answered.
        </Text>
        <Text>
          This paragraph is long on purpose: the column stops at the reading measure, so a line
          holds a comfortable number of words however wide the window is.
        </Text>
      </Section>
      <Section title="Who to ask">
        <Text>Write to the address in the footer and we reply within a working week.</Text>
      </Section>
    </ProseLayout>
  );
}

const stats = [
  ["Open quotes", "14"],
  ["Accepted this month", "6"],
  ["Premium written", "R 18 420"],
  ["Lapse rate", "1.8%"],
] as const;

export function StatTiles({ columns }: { columns: 2 | 3 | 4 }) {
  return (
    <CardGrid columns={columns}>
      {stats.slice(0, columns).map(([label, value]) => (
        <Card key={label} title={label}>
          <p className="text-2xl font-semibold text-slate-900 tabular-nums">{value}</p>
        </Card>
      ))}
    </CardGrid>
  );
}

export function InboxPage() {
  return (
    <ThreeColumnLayout
      leftLabel="Inbox"
      left={
        <Card title="Inbox">
          <Button variant="outline">New message</Button>
        </Card>
      }
      rightLabel="Client"
      right={<Card title="Client">Naledi Mokoena</Card>}
    >
      <Card title="Quote request">
        <Field label="Reply">
          <Textarea />
        </Field>
      </Card>
    </ThreeColumnLayout>
  );
}
