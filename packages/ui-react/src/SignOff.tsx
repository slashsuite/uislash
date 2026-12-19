import { useEffect, useRef, useState, type ReactElement } from "react";
import { Button } from "./Button.js";
import { Card } from "./Card.js";
import { ConfirmDialog } from "./ConfirmDialog.js";
import { FieldDialog } from "./FieldDialog.js";
import { MetaList } from "./MetaList.js";
import { Pill } from "./Pill.js";
import type { Passthrough } from "./props.js";
import { useLoading, type LoadingProps } from "./skeleton.js";
import { Text } from "./typography.js";

/** The recorded result of one review. */
export type SignOffOutcome = "approved" | "refused" | "sentBack";

/** Who signed which version and when. A refusal or return includes the author's next steps. */
export type SignOffDecision = {
  by: string;
  version: string;
  date: string;
  dateTime?: string;
} & (
  | { outcome: "approved"; reason?: undefined }
  | { outcome: "refused" | "sentBack"; reason: string }
);

const defaults = {
  waiting: "Waiting",
  approved: "Approved",
  refused: "Refused",
  sentBack: "Sent back",
  stale: "Needs a new decision",
  approve: "Approve",
  refuse: "Refuse",
  sendBack: "Send back",
  reason: "Reason",
  reasonPlaceholder: "What needs to change",
  reasonHint: "The author sees this.",
  emptyReason: "Give a reason.",
  busy: "Saving",
  cancel: "Cancel",
};

/** Words for the status, actions and dialogs. */
export type SignOffLabels = typeof defaults;

type Props = LoadingProps &
  Passthrough & {
    /** The role responsible for the decision, used as the card title. */
    role: string;
    /** Who has been asked, shown until someone signs. */
    person?: string;
    /** The record being reviewed. */
    subject: string;
    /** The version on screen now. */
    version: string;
    /** The saved decision. Leave out while waiting. */
    decision?: SignOffDecision | undefined;
    /** Save an approval after confirmation. */
    onApprove?: (() => void | Promise<unknown>) | undefined;
    /** Save a refusal with the trimmed reason. */
    onRefuse?: ((reason: string) => void | Promise<unknown>) | undefined;
    /** Return the record to its author with the trimmed reason. */
    onSendBack?: ((reason: string) => void | Promise<unknown>) | undefined;
    /** Keep approval unavailable and explain why. */
    approveDisabledReason?: string | undefined;
    /** Replace any of the English words. */
    labels?: Partial<SignOffLabels>;
  };

const tones = {
  waiting: "neutral",
  approved: "positive",
  refused: "danger",
  sentBack: "warn",
  stale: "warn",
} as const;

function stateOf(version: string, decision?: SignOffDecision) {
  if (!decision) return "waiting";
  return decision.version === version ? decision.outcome : "stale";
}

function Facts({
  decision,
  person,
  loading,
  version,
  labels,
}: {
  decision: SignOffDecision | undefined;
  person: string | undefined;
  loading: boolean;
  version: string;
  labels: SignOffLabels;
}): ReactElement | null {
  if (!decision) {
    if (loading) return <MetaList />;
    return person ? <MetaList>{person}</MetaList> : null;
  }
  return (
    <>
      <MetaList>
        {decision.version !== version && labels[decision.outcome]}
        {decision.by}
        {decision.dateTime ? (
          <time dateTime={decision.dateTime}>{decision.date}</time>
        ) : (
          decision.date
        )}
        {decision.version}
      </MetaList>
      {decision.reason && (
        <Text>
          <span className="wrap-anywhere">{decision.reason}</span>
        </Text>
      )}
    </>
  );
}

type Action = "approve" | "refuse" | "sendBack";
function useReview(version: string, decided: boolean) {
  const [dialog, setDialog] = useState<{ action: Action; version: string }>();
  if (dialog && (decided || dialog.version !== version)) setDialog(undefined);
  const status = useRef<HTMLSpanElement>(null);
  const submitted = useRef<typeof dialog>(undefined);
  const open = (next: Action) => () => {
    submitted.current = undefined;
    setDialog({ action: next, version });
  };
  const save = async (run: () => void | Promise<unknown>) => {
    submitted.current = dialog;
    try {
      await run();
    } catch (error) {
      if (submitted.current === dialog) submitted.current = undefined;
      throw error;
    }
  };
  // A refetch can remove the focused opener after the dialog has already closed.
  useEffect(() => {
    if (!decided) return;
    if (submitted.current?.version === version && document.activeElement === document.body)
      status.current?.focus();
    submitted.current = undefined;
  }, [decided, version]);
  return { action: dialog?.action, status, open, save, close: () => setDialog(undefined) };
}

type Review = ReturnType<typeof useReview>;

function Actions({
  props,
  labels,
  open,
}: {
  props: Props;
  labels: SignOffLabels;
  open: Review["open"];
}): ReactElement {
  const { onApprove, onRefuse, onSendBack, approveDisabledReason } = props;
  return (
    <>
      {onApprove && (
        <Button tone="positive" disabledReason={approveDisabledReason} onClick={open("approve")}>
          {labels.approve}
        </Button>
      )}
      {onRefuse && (
        <Button variant="outline" onClick={open("refuse")}>
          {labels.refuse}
        </Button>
      )}
      {onSendBack && (
        <Button variant="outline" onClick={open("sendBack")}>
          {labels.sendBack}
        </Button>
      )}
    </>
  );
}

function Dialogs({
  props,
  review,
  labels,
}: {
  props: Props;
  review: Review;
  labels: SignOffLabels;
}): ReactElement {
  const { onApprove, onRefuse, onSendBack, approveDisabledReason, role, subject, version } = props;
  const { action, close, save } = review;
  const record = `${subject} ${version}`;
  const submit = action === "refuse" ? onRefuse : onSendBack;
  return (
    <>
      {action === "approve" && onApprove && !approveDisabledReason && (
        <ConfirmDialog
          tone="neutral"
          title={`${labels.approve} ${record}?`}
          description={`${role} · ${record}`}
          confirm={labels.approve}
          cancel={labels.cancel}
          busyLabel={labels.busy}
          onConfirm={() => save(onApprove)}
          onClose={close}
        />
      )}
      {action && action !== "approve" && submit && (
        <FieldDialog
          title={`${labels[action]} ${record}`}
          label={labels.reason}
          placeholder={labels.reasonPlaceholder}
          hint={labels.reasonHint}
          emptyReason={labels.emptyReason}
          submit={labels[action]}
          busyLabel={labels.busy}
          cancelLabel={labels.cancel}
          onSubmit={(reason) => save(() => submit(reason))}
          onClose={close}
        />
      )}
    </>
  );
}

/** One role's decision on a record. Another version asks for a fresh decision. */
export function SignOff(props: Props): ReactElement {
  const {
    role,
    subject,
    version,
    decision,
    person,
    labels: overrides,
    onApprove,
    onRefuse,
    onSendBack,
    approveDisabledReason: _approveDisabledReason,
    ...card
  } = props;
  const labels = { ...defaults, ...overrides };
  const { loading } = useLoading(card.loading);
  const state = stateOf(version, decision);
  const pending = state === "waiting" || state === "stale";
  const review = useReview(version, !pending);
  const available = !loading && pending && Boolean(onApprove || onRefuse || onSendBack);
  return (
    <>
      <Card
        {...card}
        title={role}
        titleStyle="name"
        status={
          <span ref={review.status} tabIndex={-1}>
            <Pill dot tone={tones[state]}>
              {loading && !decision ? undefined : labels[state]}
            </Pill>
          </span>
        }
        footer={available && <Actions props={props} labels={labels} open={review.open} />}
      >
        <Text>
          <span className="wrap-anywhere">
            {subject} {version}
          </span>
        </Text>
        <Facts
          decision={decision}
          person={person}
          loading={loading}
          version={version}
          labels={labels}
        />
      </Card>
      {pending && <Dialogs props={props} labels={labels} review={review} />}
    </>
  );
}
