import { type RefObject, type ReactElement, type ReactNode, useEffect, useRef } from "react";
import type { SplitWidth, SplitVariants } from "./layoutConstraints.js";
import { cx, focusRing } from "./cx.js";

/** The breakpoint a folded column opens up at: below it the column sits behind a disclosure. */
export type FoldFrom = "md" | "lg" | "xl";

// Each variant is written out whole, so Tailwind sees every class.
const FOLD: Record<FoldFrom, { query: string; content: string; summary: string; body: string }> = {
  md: {
    query: "(width >= 48rem)",
    content: "md:[&::details-content]:[content-visibility:visible]",
    summary: "md:hidden",
    body: "md:mt-0",
  },
  lg: {
    query: "(width >= 64rem)",
    content: "lg:[&::details-content]:[content-visibility:visible]",
    summary: "lg:hidden",
    body: "lg:mt-0",
  },
  xl: {
    query: "(width >= 80rem)",
    content: "xl:[&::details-content]:[content-visibility:visible]",
    summary: "xl:hidden",
    body: "xl:mt-0",
  },
};

const containerFold = {
  856: {
    content: "@[856px]:[&::details-content]:[content-visibility:visible]",
    summary: "@[856px]:hidden",
    body: "@[856px]:mt-0",
  },
  952: {
    content: "@[952px]:[&::details-content]:[content-visibility:visible]",
    summary: "@[952px]:hidden",
    body: "@[952px]:mt-0",
  },
  1048: {
    content: "@[1048px]:[&::details-content]:[content-visibility:visible]",
    summary: "@[1048px]:hidden",
    body: "@[1048px]:mt-0",
  },
  984: {
    content: "@[984px]:[&::details-content]:[content-visibility:visible]",
    summary: "@[984px]:hidden",
    body: "@[984px]:mt-0",
  },
} satisfies SplitVariants<"content" | "summary" | "body">;
/**
 * A side column that folds behind a native `<details>` disclosure named `label`, closed, below
 * `from`, and is the same column, always open, from `from` up. The column stays mounted while it is
 * folded, so state inside it is kept. Shared by `SidebarLayout` (`md`), `SideColumn` (container width) and `DocsLayout`'s contents list (`xl`).
 *
 * From `from` up the CSS shows the content of the closed `<details>` (the first frame, and a page
 * that never hydrates). But a closed `<details>` is hidden to the accessibility tree and to axe, so
 * once mounted an effect also opens it for real from `from` up and closes it again below. There is
 * no `open` prop, so React never fights the browser's toggle and the server markup stays closed.
 */
export function FoldedColumn({
  from,
  container,
  label,
  children,
}: {
  label: string;
  children: ReactNode;
} & (
  | { from: FoldFrom; container?: never }
  | { from: SplitWidth; container: RefObject<HTMLDivElement | null> }
)): ReactElement {
  const fold = typeof from === "number" ? containerFold[from] : FOLD[from];
  const details = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const el = details.current;
    if (!el) return undefined;
    const setOpen = (open: boolean) => {
      if (!open && el.contains(el.ownerDocument.activeElement))
        el.querySelector("summary")?.focus();
      el.open = open;
    };
    if (typeof from === "number") {
      const row = container?.current;
      if (!row || typeof ResizeObserver === "undefined") return undefined;
      let inline: boolean | undefined;
      const observer = new ResizeObserver(([entry]) => {
        if (!entry) return;
        const fits = entry.contentRect.width >= from;
        if (fits !== inline) setOpen(fits);
        inline = fits;
      });
      observer.observe(row);
      return () => observer.disconnect();
    }
    if (typeof window.matchMedia !== "function") return undefined;
    const wide = window.matchMedia(FOLD[from].query);
    const sync = () => setOpen(wide.matches);
    sync();
    wide.addEventListener("change", sync);
    return () => wide.removeEventListener("change", sync);
  }, [from, container]);

  return (
    <details ref={details} className={cx("group", fold.content)}>
      <summary
        className={cx(
          "flex cursor-pointer list-none items-center justify-between rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 select-none hover:bg-slate-50 [&::-webkit-details-marker]:hidden",
          fold.summary,
          focusRing,
        )}
      >
        {label}
        <svg
          viewBox="0 0 20 20"
          width="16"
          height="16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className="shrink-0 text-slate-500 group-open:rotate-180"
        >
          <path d="M5 8l5 5 5-5" />
        </svg>
      </summary>
      <div className={cx("mt-2", fold.body)}>{children}</div>
    </details>
  );
}
