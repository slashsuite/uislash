// @vitest-environment jsdom
import { createRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { render, screen } from "./render.harness.js";
import { Video } from "./Video.js";

/** A video has no role; the test names it, as a page would when it has no caption beside it. */
const video = () => screen.getByLabelText<HTMLVideoElement>("Intro");

/** A video's markup at `aspect`; the shape is CSS, which jsdom does not lay out, so it is read as data. */
const shape = (aspect: "16:9" | "4:3") =>
  renderToStaticMarkup(<Video src="/intro.mp4" aspect={aspect} />); // markup read as data

describe("Video", () => {
  it("passes the player to the ref", () => {
    const ref = createRef<HTMLVideoElement>();
    render(<Video ref={ref} src="/intro.mp4" aria-label="Intro" />);
    expect(ref.current).toBe(video());
  });

  it("shows the browser's controls and loads metadata only", () => {
    render(<Video src="/intro.mp4" aria-label="Intro" />);
    expect(video().controls).toBe(true);
    expect(video().preload).toBe("metadata");
    expect(video().getAttribute("src")).toBe("/intro.mp4");
  });

  it("asks the browser to load it lazily", () => {
    render(<Video src="/intro.mp4" aria-label="Intro" />);
    expect(video().getAttribute("loading")).toBe("lazy");
  });

  // The shape is reserved in CSS, which jsdom does not lay out, so the markup is read as data.
  it("reserves a 16:9 shape by default, and another for another aspect", () => {
    const unset = renderToStaticMarkup(<Video src="/intro.mp4" />); // markup read as data
    expect(unset).toBe(shape("16:9"));
    expect(shape("4:3")).not.toBe(shape("16:9"));
  });

  it("adds the poster and the fallback children", () => {
    render(
      <Video src="/intro.mp4" poster="/intro.jpg" aria-label="Intro">
        Your browser cannot play video.
      </Video>,
    );
    expect(video().getAttribute("poster")).toBe("/intro.jpg");
    expect(screen.getByText("Your browser cannot play video.")).toBeInstanceOf(HTMLElement);
  });

  // A <track> has no role, name or text, and jsdom has no `textTracks`, so its markup is read as
  // data: the captions file is a default captions track, and there is none without one.
  it("adds a default captions track only when given captions", () => {
    const captioned = renderToStaticMarkup(<Video src="/intro.mp4" captions="/intro.vtt" />); // markup read as data
    const bare = renderToStaticMarkup(<Video src="/intro.mp4" />); // markup read as data
    expect(captioned).toContain('<track kind="captions" src="/intro.vtt" default=""/>');
    expect(bare).not.toContain("<track");
  });
});
