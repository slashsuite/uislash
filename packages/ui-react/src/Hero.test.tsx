// @vitest-environment jsdom
import { renderToStaticMarkup } from "react-dom/server"; // markup read as data, below
import { describe, expect, it } from "vitest";
import { Hero, HeroPause } from "./Hero.js";
import { follows, render, screen, user, within } from "./render.harness.js";
import { Lead } from "./typography.js";

const hero = (
  <Hero overline="Products" title="Software we make.">
    <Lead>The lede.</Lead>
  </Hero>
);

describe("Hero", () => {
  it("is the page's h1 in a header, after the overline, with the children after the header", () => {
    render(hero);
    const title = screen.getByRole("heading", { level: 1, name: "Software we make." });
    const header = screen.getByRole("banner");
    expect(within(header).getByText("Products")).not.toBeNull();
    expect(follows(screen.getByText("Products"), title)).toBeTruthy();
    expect(within(header).queryByText("The lede.")).toBeNull();
    expect(follows(header, screen.getByText("The lede."))).toBeTruthy();
  });

  it("leaves the overline out when none is given", () => {
    render(<Hero title="Title" />);
    expect(screen.getByRole("banner").textContent).toBe("Title");
  });

  it("keeps an overline of 0, which is a label and not nothing", () => {
    render(<Hero overline={0} title="Title" />);
    expect(within(screen.getByRole("banner")).getByText("0")).not.toBeNull();
  });
});

// The markup is read as data here (the glow's attributes, the stylesheet's text), not searched for
// a look, so a server render is the right tool, as noLeak.test.tsx does.
const markup = (): string => renderToStaticMarkup(hero); // markup read as data
const stylesheet = (): string => /<style>(.*?)<\/style>/s.exec(markup())?.[1] ?? "";

describe("Hero markup, read as data", () => {
  it("hides the glow from assistive technology", () => {
    expect(markup()).toMatch(/<div aria-hidden="true" data-hero-glow=""/);
  });

  it("paints nothing in its stylesheet: the mask only sets how much shows, the theme paints the ribbons", () => {
    expect(stylesheet()).not.toMatch(
      /#[0-9a-f]{3}|rgba?\(|hsla?\(|oklch\(|(?:^|[;{])(?:background|color)[\w-]*:/i,
    );
  });

  it("writes its stylesheet with no character a server renderer may escape", () => {
    expect(stylesheet()).not.toMatch(/[<>&"']/);
  });
});

describe("Hero pause", () => {
  it("is a checkbox that holds the glow still, named for an app's own language", async () => {
    render(<Hero title="Title" pauseLabel="Stop die beweging" />);
    const pause = screen.getByRole("checkbox", { name: "Stop die beweging" });
    expect(pause).toHaveProperty("checked", false);
    await user().click(pause);
    expect(pause).toHaveProperty("checked", true);
  });

  it("pauses the ribbons while checked, and hides itself under reduced motion, in CSS", () => {
    expect(stylesheet()).toContain(
      ":root:has([data-hero-pause] input:checked) [data-hero-glow] span{animation-play-state:paused}",
    );
    expect(stylesheet()).toContain(
      "@media (prefers-reduced-motion:reduce){[data-hero-pause]{display:none}}",
    );
  });
});

describe("Hero pause placement", () => {
  it("draws the control in the hero by default", () => {
    render(hero);
    expect(screen.getByRole("checkbox", { name: "Pause the background motion" })).not.toBeNull();
  });

  it("draws no control with pause none", () => {
    render(<Hero title="Title" pause="none" />);
    expect(screen.queryByRole("checkbox")).toBeNull();
  });

  it("lets a HeroPause placed outside the hero stand in for it", async () => {
    render(
      <>
        <div role="toolbar" aria-label="Demo bar">
          <HeroPause label="Hold the glow" />
        </div>
        <Hero title="Title" pause="none" />
      </>,
    );
    const pause = within(screen.getByRole("toolbar")).getByRole("checkbox", {
      name: "Hold the glow",
    });
    expect(screen.getAllByRole("checkbox")).toHaveLength(1);
    await user().click(pause);
    expect(pause).toHaveProperty("checked", true);
  });
});

describe("Hero media", () => {
  it("puts the picture after the words", () => {
    render(<Hero title="Title" media={<img alt="The product" src="/p.png" />} />);
    expect(
      follows(
        screen.getByRole("heading", { level: 1 }),
        screen.getByRole("img", { name: "The product" }),
      ),
    ).toBeTruthy();
  });
});
