import { useId, type ReactElement } from "react";
import { cx, focusRing } from "./cx.js";
import type { Passthrough } from "./props.js";
import { Overline } from "./typography.js";

/** A chapter's title and start in seconds from the beginning of the video. */
export type VideoChapter = { title: string; start: number };

function timestamp(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  const prefix = hours ? `${hours}:${String(minutes).padStart(2, "0")}` : String(minutes);
  return `${prefix}:${String(seconds % 60).padStart(2, "0")}`;
}

/** Chapter buttons under or beside a Video. The host controls playback and supplies its position. */
export function VideoChapters({
  chapters,
  time,
  onSeek,
  label = "Chapters",
  ...rest
}: {
  /** Chapters in start order, in seconds. */
  chapters: VideoChapter[];
  /** Playback position in seconds. Omit to leave every chapter unmarked. */
  time?: number | undefined;
  /** Receives the chosen start in seconds. Set the video's currentTime through its ref. */
  onSeek: (start: number) => void;
  /** Visible name of the list.
   * @default Chapters
   */
  label?: string | undefined;
} & Passthrough): ReactElement | null {
  const labelId = useId();
  if (!chapters.length) return null;
  const current = time === undefined ? -1 : chapters.findLastIndex(({ start }) => start <= time);
  return (
    <div {...rest}>
      <div id={labelId} className="pb-2">
        <Overline>{label}</Overline>
      </div>
      <ol role="list" aria-labelledby={labelId} className="flex list-none flex-col gap-1">
        {chapters.map(({ title, start }, index) => {
          const active = index === current;
          const seconds = Math.floor(start);
          const display = timestamp(seconds);
          return (
            <li key={`${start}:${title}`}>
              <button
                type="button"
                onClick={() => onSeek(start)}
                aria-current={active ? "true" : undefined}
                aria-label={`${title}, ${display}`}
                className={cx(
                  "flex w-full items-baseline gap-3 rounded-md border-s-2 px-3 py-2 text-start text-base",
                  focusRing,
                  active
                    ? "border-violet-600 bg-violet-50 font-semibold text-violet-700"
                    : "border-transparent text-slate-700 hover:bg-slate-50",
                )}
              >
                <span className="min-w-0 grow break-words">{title}</span>{" "}
                <time
                  dateTime={`PT${seconds}S`}
                  className={cx("shrink-0 text-sm tabular-nums", !active && "text-slate-500")}
                >
                  {display}
                </time>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
