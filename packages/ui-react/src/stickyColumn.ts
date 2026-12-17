import type { SplitVariants, ThreeSplitWidth } from "./layoutConstraints.js";

/**
 * A column that stays in view as the page scrolls (`SidebarLayout`'s rail from `md`, `DetailLayout`'s
 * optional sticky aside when inline). The `<aside>` sticks directly under AppShell's header (`--app-header`,
 * as `StickyBar` does; 0 outside a shell) and is as tall as its content. A sticky `top` also pushes a
 * column that starts above it down, so it is exactly the header and no gap: a gap would move a rail
 * rendered at the top of its box. Inside it the scroller is capped at the viewport less the header
 * and 2rem (the room the Container's `py-8` leaves at the page's end, so the column is never pushed
 * up under the header there), so a column taller than that scrolls itself and its end stays
 * reachable. `overflow` clips, which would cut a keyboard focus ring (an outline 4px out) at the
 * scroller's edges, so it is padded 4px (`p-1`) and pulled back out by the same (`-m-1`): the ring
 * has room and the column stays on the page's edges. Each variant is written out whole, so Tailwind
 * sees every class.
 */
export const STICKY_ASIDE_MD = "md:sticky md:top-[var(--app-header,0px)] md:self-start";
export const STICKY_SCROLL_MD =
  "md:-m-1 md:max-h-[calc(100dvh-var(--app-header,0px)-2rem)] md:overflow-y-auto md:p-1";
/**
 * The themed scrollbar (`themedScrollbar` in `cx.ts`) on a rail's scroller from `md`, where it
 * scrolls, instead of the heavy native one with arrow buttons. Its thumb is the scroller's own text
 * colour, so the rail's real ink goes back on an inner box (`STICKY_INK_MD`), the colour the shell
 * gives every page.
 */
export const STICKY_BAR_MD = "md:text-slate-400 md:[scrollbar-color:currentColor_transparent]";
export const STICKY_INK_MD = "md:text-slate-900";
export const STICKY_BAR_LG = "lg:text-slate-400 lg:[scrollbar-color:currentColor_transparent]";
export const STICKY_INK_LG = "lg:text-slate-900";
export const STICKY_ASIDE_LG = "lg:sticky lg:top-[var(--app-header,0px)] lg:self-start";
export const STICKY_SCROLL_LG =
  "lg:-m-1 lg:max-h-[calc(100dvh-var(--app-header,0px)-2rem)] lg:overflow-y-auto lg:p-1";
export const STICKY_ASIDE_XL = "xl:sticky xl:top-[var(--app-header,0px)] xl:self-start";
export const STICKY_SCROLL_XL =
  "xl:-m-1 xl:max-h-[calc(100dvh-var(--app-header,0px)-2rem)] xl:overflow-y-auto xl:p-1";

/**
 * While a sticky column's scroller has more to scroll to on a side, that edge fades out (a mask, so
 * it follows any theme), the way AppShell's header row does. `useScrollEdges` sets `data-more-start`
 * / `data-more-end` (and `data-more` for either); a column that fits has none and is untouched.
 * Each is prefixed with its breakpoint, below which the column neither sticks nor scrolls and gets
 * no mask. While the scroller itself holds the keyboard's tab stop (`focus-visible`) the mask is
 * off, since it would hide the focus ring (an outline) at the faded edges.
 */
export const STICKY_FADE_MD =
  "md:data-more-start:[--fade-start:1.5rem] md:data-more-end:[--fade-end:1.5rem] md:data-more:[mask-image:linear-gradient(to_bottom,transparent,#000_var(--fade-start,0px),#000_calc(100%_-_var(--fade-end,0px)),transparent)] md:data-more:focus-visible:[mask-image:none]";
export const STICKY_FADE_LG =
  "lg:data-more-start:[--fade-start:1.5rem] lg:data-more-end:[--fade-end:1.5rem] lg:data-more:[mask-image:linear-gradient(to_bottom,transparent,#000_var(--fade-start,0px),#000_calc(100%_-_var(--fade-end,0px)),transparent)] lg:data-more:focus-visible:[mask-image:none]";
export const STICKY_FADE_XL =
  "xl:data-more-start:[--fade-start:1.5rem] xl:data-more-end:[--fade-end:1.5rem] xl:data-more:[mask-image:linear-gradient(to_bottom,transparent,#000_var(--fade-start,0px),#000_calc(100%_-_var(--fade-end,0px)),transparent)] xl:data-more:focus-visible:[mask-image:none]";

export const stickySplit = {
  856: {
    aside: "@[856px]:sticky @[856px]:top-[var(--app-header,0px)] @[856px]:self-start",
    scroll:
      "@[856px]:-m-1 @[856px]:max-h-[calc(100dvh-var(--app-header,0px)-2rem)] @[856px]:overflow-y-auto @[856px]:p-1",
    fade: "@[856px]:data-more-start:[--fade-start:1.5rem] @[856px]:data-more-end:[--fade-end:1.5rem] @[856px]:data-more:[mask-image:linear-gradient(to_bottom,transparent,#000_var(--fade-start,0px),#000_calc(100%_-_var(--fade-end,0px)),transparent)] @[856px]:data-more:focus-visible:[mask-image:none]",
  },
  952: {
    aside: "@[952px]:sticky @[952px]:top-[var(--app-header,0px)] @[952px]:self-start",
    scroll:
      "@[952px]:-m-1 @[952px]:max-h-[calc(100dvh-var(--app-header,0px)-2rem)] @[952px]:overflow-y-auto @[952px]:p-1",
    fade: "@[952px]:data-more-start:[--fade-start:1.5rem] @[952px]:data-more-end:[--fade-end:1.5rem] @[952px]:data-more:[mask-image:linear-gradient(to_bottom,transparent,#000_var(--fade-start,0px),#000_calc(100%_-_var(--fade-end,0px)),transparent)] @[952px]:data-more:focus-visible:[mask-image:none]",
  },
  1048: {
    aside: "@[1048px]:sticky @[1048px]:top-[var(--app-header,0px)] @[1048px]:self-start",
    scroll:
      "@[1048px]:-m-1 @[1048px]:max-h-[calc(100dvh-var(--app-header,0px)-2rem)] @[1048px]:overflow-y-auto @[1048px]:p-1",
    fade: "@[1048px]:data-more-start:[--fade-start:1.5rem] @[1048px]:data-more-end:[--fade-end:1.5rem] @[1048px]:data-more:[mask-image:linear-gradient(to_bottom,transparent,#000_var(--fade-start,0px),#000_calc(100%_-_var(--fade-end,0px)),transparent)] @[1048px]:data-more:focus-visible:[mask-image:none]",
  },
  984: {
    aside: "@[984px]:sticky @[984px]:top-[var(--app-header,0px)] @[984px]:self-start",
    scroll:
      "@[984px]:-m-1 @[984px]:max-h-[calc(100dvh-var(--app-header,0px)-2rem)] @[984px]:overflow-y-auto @[984px]:p-1",
    fade: "@[984px]:data-more-start:[--fade-start:1.5rem] @[984px]:data-more-end:[--fade-end:1.5rem] @[984px]:data-more:[mask-image:linear-gradient(to_bottom,transparent,#000_var(--fade-start,0px),#000_calc(100%_-_var(--fade-end,0px)),transparent)] @[984px]:data-more:focus-visible:[mask-image:none]",
  },
  1072: {
    aside: "@[1072px]:sticky @[1072px]:top-[var(--app-header,0px)] @[1072px]:self-start",
    scroll:
      "@[1072px]:-m-1 @[1072px]:max-h-[calc(100dvh-var(--app-header,0px)-2rem)] @[1072px]:overflow-y-auto @[1072px]:p-1",
    fade: "@[1072px]:data-more-start:[--fade-start:1.5rem] @[1072px]:data-more-end:[--fade-end:1.5rem] @[1072px]:data-more:[mask-image:linear-gradient(to_bottom,transparent,#000_var(--fade-start,0px),#000_calc(100%_-_var(--fade-end,0px)),transparent)] @[1072px]:data-more:focus-visible:[mask-image:none]",
  },
  1168: {
    aside: "@[1168px]:sticky @[1168px]:top-[var(--app-header,0px)] @[1168px]:self-start",
    scroll:
      "@[1168px]:-m-1 @[1168px]:max-h-[calc(100dvh-var(--app-header,0px)-2rem)] @[1168px]:overflow-y-auto @[1168px]:p-1",
    fade: "@[1168px]:data-more-start:[--fade-start:1.5rem] @[1168px]:data-more-end:[--fade-end:1.5rem] @[1168px]:data-more:[mask-image:linear-gradient(to_bottom,transparent,#000_var(--fade-start,0px),#000_calc(100%_-_var(--fade-end,0px)),transparent)] @[1168px]:data-more:focus-visible:[mask-image:none]",
  },
  1264: {
    aside: "@[1264px]:sticky @[1264px]:top-[var(--app-header,0px)] @[1264px]:self-start",
    scroll:
      "@[1264px]:-m-1 @[1264px]:max-h-[calc(100dvh-var(--app-header,0px)-2rem)] @[1264px]:overflow-y-auto @[1264px]:p-1",
    fade: "@[1264px]:data-more-start:[--fade-start:1.5rem] @[1264px]:data-more-end:[--fade-end:1.5rem] @[1264px]:data-more:[mask-image:linear-gradient(to_bottom,transparent,#000_var(--fade-start,0px),#000_calc(100%_-_var(--fade-end,0px)),transparent)] @[1264px]:data-more:focus-visible:[mask-image:none]",
  },
} satisfies SplitVariants<"aside" | "scroll" | "fade"> & {
  [N in ThreeSplitWidth]: Record<"aside" | "scroll" | "fade", `@[${N}px]:${string}`>;
};
