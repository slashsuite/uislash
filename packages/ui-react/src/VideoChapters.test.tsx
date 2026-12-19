// @vitest-environment jsdom
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen, user, within } from "./render.harness.js";
import { Video } from "./Video.js";
import { VideoChapters } from "./VideoChapters.js";

const chapters = [
  { title: "Introduction", start: 0 },
  { title: "Create a project", start: 40 },
  { title: "Invite your team", start: 90 },
  { title: "Review", start: 3730.9 },
];
const button = (name: string) => screen.getByRole("button", { name });
const current = () => screen.queryByRole("button", { current: true });

const view = (time: number) => <VideoChapters chapters={chapters} time={time} onSeek={vi.fn()} />;

function seek(video: HTMLVideoElement | null, start: number) {
  if (!video) throw new Error("Missing video");
  video.currentTime = start;
}

describe("VideoChapters", () => {
  it("names the list and gives each chapter its title and floored start in order", () => {
    render(<VideoChapters chapters={chapters} onSeek={vi.fn()} />);
    const list = within(screen.getByRole("list", { name: "Chapters" }));
    expect(list.getAllByRole("listitem")).toHaveLength(4);
    expect(list.getAllByRole("button")).toEqual([
      button("Introduction, 0:00"),
      button("Create a project, 0:40"),
      button("Invite your team, 1:30"),
      button("Review, 1:02:10"),
    ]);
    expect(current()).toBeNull();
  });

  it("uses the given label and marks nothing before the first start", () => {
    render(
      <VideoChapters label="Sections" chapters={chapters.slice(1)} time={30} onSeek={vi.fn()} />,
    );
    expect(screen.getByRole("list", { name: "Sections" })).toBeDefined();
    expect(current()).toBeNull();
  });

  it("moves the single mark at the exact start, including when seeking back", () => {
    const { rerender } = render(view(100));
    expect(current()).toBe(button("Invite your team, 1:30"));
    rerender(view(89.9));
    expect(current()).toBe(button("Create a project, 0:40"));
    rerender(view(90));
    expect(current()).toBe(button("Invite your team, 1:30"));
  });

  it("reports the exact start on click and Enter without moving the mark itself", async () => {
    const onSeek = vi.fn();
    const reader = user();
    render(<VideoChapters chapters={chapters} time={0} onSeek={onSeek} />);
    await reader.click(button("Review, 1:02:10"));
    expect(onSeek.mock.calls).toEqual([[3730.9]]);
    await reader.keyboard("{Enter}");
    expect(onSeek.mock.calls).toEqual([[3730.9], [3730.9]]);
    expect(current()).toBe(button("Introduction, 0:00"));
  });

  it("lets the host seek the video through its ref", async () => {
    const video = createRef<HTMLVideoElement>();
    render(
      <>
        <Video ref={video} aria-label="Intro" src="/intro.webm" />
        <VideoChapters chapters={chapters} onSeek={(start) => seek(video.current, start)} />
      </>,
    );
    await user().click(button("Invite your team, 1:30"));
    expect(screen.getByLabelText<HTMLVideoElement>("Intro").currentTime).toBe(90);
  });

  it("omits the list and label without chapters", () => {
    render(<VideoChapters chapters={[]} onSeek={vi.fn()} />);
    expect(screen.queryByRole("list")).toBeNull();
    expect(screen.queryByText("Chapters")).toBeNull();
  });
});
