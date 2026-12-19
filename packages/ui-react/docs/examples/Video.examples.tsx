import { useRef, useState } from "react";
import { Stack, Video, VideoChapters } from "@slashsuite/ui-react";

/** `captions` is a WebVTT file offered as the default track; `children` is the text for a browser that cannot play it. */
export const DoCaptions = () => (
  <Video src="/media/walkthrough.webm" captions="/media/walkthrough.vtt">
    Your browser cannot play this video.
  </Video>
);

/** A video with speech and no `captions` leaves out anyone who cannot hear it. */
export const DontCaptions = () => <Video src="/media/walkthrough.webm" />;

/** Choose a chapter to seek. As the video plays, its position marks the current chapter. */
export const DoChapters = () => {
  const video = useRef<HTMLVideoElement>(null);
  const [time, setTime] = useState(0);
  return (
    <Stack gap="sm">
      <Video
        ref={video}
        src="/media/walkthrough.webm"
        captions="/media/walkthrough.vtt"
        onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)}
      />
      <VideoChapters
        chapters={[
          { title: "Introduction", start: 0 },
          { title: "Create a project", start: 40 },
          { title: "Invite your team", start: 90 },
          { title: "Set up reports", start: 135 },
        ]}
        time={time}
        onSeek={(start) => {
          if (video.current) video.current.currentTime = start;
        }}
      />
    </Stack>
  );
};

/** Plain timestamps leave readers to seek by hand and give no indication of which part is playing. */
export const DontChapters = () => (
  <>
    <Video src="/media/walkthrough.webm" captions="/media/walkthrough.vtt" />
    <p>0:00 Introduction</p>
    <p>0:40 Create a project</p>
    <p>1:30 Invite your team</p>
    <p>2:15 Set up reports</p>
  </>
);
