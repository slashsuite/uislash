import type { ReactElement, ReactNode } from "react";
import { Button } from "./Button.js";
import { Cluster } from "./Cluster.js";
import type { Passthrough } from "./props.js";
import { Stack } from "./Stack.js";
import { Text } from "./typography.js";
import { TextLink } from "./TextLink.js";

/** Where the banner sits: `fixed` to the bottom of the viewport, or `inline` where it is written. */
export type CookieBannerPlacement = "fixed" | "inline";

const PLACEMENT: Record<CookieBannerPlacement, string> = {
  fixed:
    "fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white px-4 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:px-6",
  inline: "rounded-lg border border-slate-200 bg-white p-4",
};

export type CookieBannerProps = {
  /** The message, one or two short sentences: what the cookies are for. */
  children: ReactNode;
  /** The person accepts every category. Store the choice, then unmount the banner. */
  onAccept: () => void;
  /** The person rejects every optional category. Store the choice, then unmount the banner. */
  onReject: () => void;
  /** The person wants to choose per category: mount a `CookiePreferences`. */
  onManage: () => void;
  /** The cookie policy page; shown as a link after the message. */
  policyHref?: string | undefined;
  /**
   * `fixed` sits at the bottom of the viewport over the page and reserves no space; `inline`
   * renders where it is written.
   * @default fixed
   */
  placement?: CookieBannerPlacement | undefined;
  /**
   * The region's name, for an app in another language.
   * @default Cookie consent
   */
  label?: string | undefined;
  /**
   * The accept button's words.
   * @default Accept all
   */
  acceptLabel?: string | undefined;
  /**
   * The reject button's words.
   * @default Reject all
   */
  rejectLabel?: string | undefined;
  /**
   * The words of the button that opens the preferences.
   * @default Manage cookies
   */
  manageLabel?: string | undefined;
  /**
   * The policy link's words.
   * @default Cookie policy
   */
  policyLabel?: string | undefined;
} & Passthrough;

/**
 * The first-visit cookie question: a message, Accept all and Reject all in the same look (rejecting
 * is as easy as accepting), and Manage cookies to choose per category. It is a named region with no
 * backdrop, so the page stays usable. It stores nothing and never hides itself: the app keeps the
 * choice where its law needs and unmounts the banner once there is one.
 */
export function CookieBanner({
  children,
  onAccept,
  onReject,
  onManage,
  policyHref,
  placement = "fixed",
  label = "Cookie consent",
  acceptLabel = "Accept all",
  rejectLabel = "Reject all",
  manageLabel = "Manage cookies",
  policyLabel = "Cookie policy",
  ...rest
}: CookieBannerProps): ReactElement {
  return (
    <section aria-label={label} {...rest} className={PLACEMENT[placement]}>
      <Stack gap="sm">
        <Text>
          {children}
          {policyHref !== undefined && (
            <>
              {" "}
              <TextLink href={policyHref}>{policyLabel}</TextLink>
            </>
          )}
        </Text>
        <Cluster gap="sm">
          <Button variant="outline" onClick={onAccept}>
            {acceptLabel}
          </Button>
          <Button variant="outline" onClick={onReject}>
            {rejectLabel}
          </Button>
          <Button variant="ghost" onClick={onManage}>
            {manageLabel}
          </Button>
        </Cluster>
      </Stack>
    </section>
  );
}
