import { AppShell, Card, Stack, Text, ThreeColumnLayout } from "@slashsuite/ui-react";

/** Keep the conversation in the main column so it stays visible at every width. */
export const DoWorkspace = () => (
  <ThreeColumnLayout
    leftLabel="Inbox"
    left={<Card title="Inbox">Quote request</Card>}
    rightLabel="Client"
    right={<Card title="Client">Naledi Mokoena</Card>}
  >
    <Card title="Quote request">Please send the updated quote.</Card>
  </ThreeColumnLayout>
);

/** The conversation disappears inside the disclosure on a narrow screen. */
export const DontWorkspace = () => (
  <ThreeColumnLayout
    leftLabel="Conversation"
    left={<Card title="Quote request">Please send the updated quote.</Card>}
    rightLabel="Client"
    right={<Card title="Client">Naledi Mokoena</Card>}
  >
    <Card title="Inbox">Quote request</Card>
  </ThreeColumnLayout>
);

/** Both panels stay in reach while reading a long conversation. */
export const FullPage = () => (
  <AppShell brand={<a href="#">Inbox</a>}>
    <ThreeColumnLayout
      sticky
      leftLabel="Conversations"
      left={<Card title="Conversations">Quote request</Card>}
      rightLabel="Client"
      right={<Card title="Client">Naledi Mokoena</Card>}
    >
      <Stack>
        {Array.from({ length: 12 }, (_, i) => (
          <Card key={i} title={`Revision ${i + 1}`}>
            <Text>Cover updated to R {(i + 1) * 100} 000. Please confirm the monthly premium.</Text>
          </Card>
        ))}
      </Stack>
    </ThreeColumnLayout>
  </AppShell>
);
