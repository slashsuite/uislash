import type { Meta, StoryObj } from "@storybook/react-vite";
import { Card, type LinkAdapter, LinkProvider, Text, TextLink } from "@slashsuite/ui-react";
import * as examples from "../../../packages/ui-react/docs/examples/TextLink.examples.js";

const meta: Meta = { title: "Text/TextLink" };
export default meta;
type S = StoryObj;

export const InText: S = {
  render: () => (
    <p className="max-w-xl text-sm text-slate-700">
      Questions? Email <TextLink href="mailto:hello@example.com">hello@example.com</TextLink>, or
      read the <TextLink href="#terms">terms</TextLink> first.
    </p>
  ),
};

/** `underline` marks a link inside running text by more than its colour (WCAG 1.4.1). */
export const Underlined: S = {
  render: () => (
    <Text strong>
      Questions go to the team at{" "}
      <TextLink href="#team" underline>
        example.com
      </TextLink>
    </Text>
  ),
};

/** `wrap={false}` keeps a short link on one line: the address moves down whole, not broken at its hyphen. */
export const NoWrap: S = {
  name: "wrap false",
  render: () => (
    <p className="w-64 text-base text-slate-700">
      Questions? Email{" "}
      <TextLink href="mailto:hello@corner-shop.example" wrap={false}>
        hello@corner-shop.example
      </TextLink>
      .
    </p>
  ),
};

export const External: S = {
  render: () => (
    <TextLink href="https://example.com" external>
      example.com
    </TextLink>
  ),
};

/** With no `size`, a link takes the size of the text around it. The `size` scale is in "size and mono". */
export const InheritsSize: S = {
  render: () => (
    <div className="flex flex-col items-start gap-2">
      <p className="text-sm">
        <TextLink href="#in-small-text">A link in text-sm</TextLink>
      </p>
      <p className="text-base">
        <TextLink href="#in-base-text">A link in text-base</TextLink>
      </p>
    </div>
  ),
};

export const SizeAndMono: S = {
  name: "size and mono",
  render: () => (
    <div className="flex flex-col items-start gap-2">
      <TextLink href="#sm" size="sm">
        size sm
      </TextLink>
      <TextLink href="#md" size="md">
        size md
      </TextLink>
      <TextLink href="#lg" size="lg">
        size lg
      </TextLink>
      <TextLink href="#path" size="md" mono>
        packages/ui-react/src/TextLink.tsx
      </TextLink>
    </div>
  ),
};

/** `tone` gives the link a meaning's colour (the `TextTone` names), underlined on hover. */
export const Tones: S = {
  render: () => (
    <p className="max-w-xl text-sm text-slate-700">
      <TextLink href="#skipped" tone="warn">
        3 skipped as flaky
      </TextLink>
      {" · "}
      <TextLink href="#ok" tone="positive">
        All passed
      </TextLink>
      {" · "}
      <TextLink href="#failed" tone="danger">
        2 failed
      </TextLink>
      {" · "}
      <TextLink href="#info" tone="info">
        What changed
      </TextLink>
      {" · "}
      <TextLink href="#muted" tone="muted">
        Details
      </TextLink>
    </p>
  ),
};

/** `accent` is the link colour said on purpose; `neutral` is the body text colour, for a link that should not stand out. */
export const AccentAndNeutral: S = {
  render: () => (
    <p className="max-w-xl text-sm text-slate-700">
      <TextLink href="#plan" tone="accent">
        Change plan
      </TextLink>
      {" · "}
      <TextLink href="#terms" tone="neutral">
        Terms
      </TextLink>
    </p>
  ),
};

/** `icon` draws a small glyph after the text, hidden from assistive tech: the link's text is its name. */
export const Icon: S = {
  render: () => (
    <p className="max-w-xl text-sm text-slate-700">
      <TextLink href="#all" icon="chevron-right">
        See all quotes
      </TextLink>
    </p>
  ),
};

/** `tone="quiet"`: the primary ink, the accent on hover. For a link in a row of links that should not shout, never inside a sentence. */
export const Quiet: S = {
  render: () => (
    <p className="max-w-xl text-sm text-slate-700">
      <TextLink href="#privacy" tone="quiet">
        Privacy
      </TextLink>
      {" · "}
      <TextLink href="#terms" tone="quiet">
        Terms
      </TextLink>
    </p>
  ),
};

/** Stands in for a router's <Link>: the app's adapter, set once on a `LinkProvider`. */
const FakeLink: LinkAdapter = ({ href, ...rest }) => <a {...rest} href={`#${href}`} />;

export const WithRouterLink: S = {
  render: () => <TextLink href="/terms">Read the terms</TextLink>,
};

/** `stretch` covers the nearest `relative` ancestor, so the whole row is the click target. */
export const Stretch: S = {
  parameters: { layout: "padded" },
  render: () => (
    <ul className="max-w-sm divide-y divide-slate-200 rounded-lg border border-slate-200 text-sm">
      {["Quote 12", "Quote 13", "Quote 14"].map((name) => (
        <li key={name} className="relative flex justify-between px-3 py-2 hover:bg-slate-50">
          <TextLink href={`#${name}`} stretch>
            {name}
          </TextLink>
          <span className="text-slate-500">draft</span>
        </li>
      ))}
    </ul>
  ),
};

export const DoInSentence: S = {
  render: examples.DoInSentence,
};

export const DontInSentence: S = {
  render: examples.DontInSentence,
};

export const DoExternal: S = {
  render: examples.DoExternal,
};

export const DontExternal: S = {
  render: examples.DontExternal,
};

/** The app names its router's link once, on a `LinkProvider`: every part below takes a plain `href`, and only the in-app ones reach the adapter. */
export const RouterLinks: S = {
  render: () => (
    <LinkProvider link={FakeLink}>
      <Card title="Shot 12">
        <Text>
          Back to <TextLink href="/builds/7">build 7</TextLink>, or open the{" "}
          <TextLink href="https://example.com/docs" external>
            docs
          </TextLink>
          .
        </Text>
      </Card>
    </LinkProvider>
  ),
};

export const DoRouter: S = {
  render: examples.DoRouter,
};

export const DontRouter: S = {
  render: examples.DontRouter,
};

export const DoStretch: S = {
  render: examples.DoStretch,
};

export const DontStretch: S = {
  render: examples.DontStretch,
};
