import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect } from "storybook/test";
import { SideColumn, Video, VideoChapters } from "@slashsuite/ui-react";
import { samplePhoto } from "./samplePhoto";
import { sampleVideo } from "./sampleVideo";
import * as examples from "../../../packages/ui-react/docs/examples/Video.examples.js";

const meta: Meta = { title: "Content/Video" };
export default meta;
type S = StoryObj;

export const WithPoster: S = {
  render: () => (
    <div className="max-w-xl">
      <Video src={sampleVideo} poster={samplePhoto}>
        Your browser cannot play this video.
      </Video>
    </div>
  ),
};

/** `aspect` fixes the player's shape, 16:9 unless set; a clip of another shape fits inside it, letterboxed. */
export const Aspects: S = {
  render: () => (
    <div className="grid max-w-3xl grid-cols-2 items-start gap-4">
      <Video src={sampleVideo} aria-label="Clip at 16:9" />
      <Video src={sampleVideo} aria-label="Clip at 4:3" aspect="4:3" />
      <Video src={sampleVideo} aria-label="Clip, square" aspect="square" />
    </div>
  ),
};

export const DoCaptions: S = {
  render: examples.DoCaptions,
};

export const DontCaptions: S = {
  render: examples.DontCaptions,
};

const chapters = [
  { title: "Introduction", start: 0 },
  { title: "Create a project", start: 40 },
  { title: "Invite your team", start: 90 },
  { title: "Set up reports", start: 135 },
];

export const Chapters: S = {
  render: function ChaptersDemo() {
    const [time, setTime] = useState(100);
    return <VideoChapters chapters={chapters} time={time} onSeek={setTime} />;
  },
  play: async ({ canvas, userEvent }) => {
    const list = canvas.getByRole("list", { name: "Chapters" });
    await expect(list).toBeVisible();
    await expect(canvas.getAllByRole("listitem")).toHaveLength(4);
    const current = () => canvas.getByRole("button", { current: true });
    await expect(current()).toHaveAccessibleName("Invite your team, 1:30");
    const intro = canvas.getByRole("button", { name: "Introduction, 0:00" });
    await userEvent.tab();
    await expect(intro).toHaveFocus();
    await userEvent.click(canvas.getByRole("button", { name: "Create a project, 0:40" }));
    await expect(current()).toHaveAccessibleName("Create a project, 0:40");
    await userEvent.tab({ shift: true });
    await expect(intro).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await expect(current()).toBe(intro);
  },
};

export const ChaptersBeside: S = {
  parameters: { layout: "padded" },
  render: () => (
    <SideColumn
      asideLabel="Chapters"
      asideWidth="sm"
      aside={
        <VideoChapters
          chapters={[
            ...chapters.slice(0, 3),
            {
              title: "Set up weekly and monthly reports for every team in the workspace",
              start: 135,
            },
          ]}
          time={30}
          onSeek={() => undefined}
        />
      }
    >
      <Video src={sampleVideo} poster={samplePhoto} />
    </SideColumn>
  ),
};

export const DoChapters: S = { render: examples.DoChapters };
export const DontChapters: S = { render: examples.DontChapters };
