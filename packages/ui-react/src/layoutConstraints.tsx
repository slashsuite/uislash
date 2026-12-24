import { flushSync } from "react-dom";
import type { ThreeColumnWidth } from "./ThreeColumnLayout.js";
import {
  createContext,
  useCallback,
  useContext,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  resolveSidebarPolicy,
  type LayoutConstraint,
  type SidebarMode,
  type SidebarPreference,
} from "./sidebarPolicy.js";
import type { SideColumnWidth } from "./SideColumn.js";

// CSS pixels at 16px/rem. Both shell widths include lg:gap-10.
const RAIL_GAP_PX = 40;
export const EXPANDED_RAIL_PX = 224;
export const SLIM_RAIL_PX = 64;
export const EXPANDED_WIDTH = EXPANDED_RAIL_PX + RAIL_GAP_PX;
export const RAIL_WIDTH = SLIM_RAIL_PX + RAIL_GAP_PX;
const MAIN_MIN_WIDTH = 640;
// Inline containment hides the contents from shrink-to-fit parents. Give those
// parents a single 18rem panel as an intrinsic size, without imposing a minimum.
export const splitContainer = "@container w-full min-w-0 [contain-intrinsic-inline-size:18rem]";

// Keep the shell constraint and both literal Tailwind variants in step.
function split<const N extends number>(
  minContentWidth: N,
  start: `@[${NoInfer<N>}px]:grid-cols-${string}`,
  end: `@[${NoInfer<N>}px]:grid-cols-${string}`,
  main?: `@[${NoInfer<N>}px]:col-span-2`,
) {
  return { minContentWidth, start, end, main };
}
export const splits = {
  xs: split(
    856,
    "@[856px]:grid-cols-[12rem_minmax(0,1fr)]",
    "@[856px]:grid-cols-[minmax(0,1fr)_12rem]",
  ),
  sm: split(
    952,
    "@[952px]:grid-cols-[18rem_minmax(0,1fr)]",
    "@[952px]:grid-cols-[minmax(0,1fr)_18rem]",
  ),
  md: split(
    1048,
    "@[1048px]:grid-cols-[24rem_minmax(0,1fr)]",
    "@[1048px]:grid-cols-[minmax(0,1fr)_24rem]",
  ),
  third: split(984, "@[984px]:grid-cols-3", "@[984px]:grid-cols-3", "@[984px]:col-span-2"),
};
export type SplitWidth = (typeof splits)[SideColumnWidth]["minContentWidth"];
export type SplitVariants<Key extends string> = {
  [N in SplitWidth]: Record<Key, `@[${N}px]:${string}`>;
};
export const twoColumnPlacement = {
  856: { left: "@[856px]:row-span-2", right: "@[856px]:col-start-2" },
  952: { left: "@[952px]:row-span-2", right: "@[952px]:col-start-2" },
} satisfies {
  [N in (typeof splits)[ThreeColumnWidth]["minContentWidth"]]: {
    left: `@[${N}px]:row-span-2`;
    right: `@[${N}px]:col-start-2`;
  };
};

function threeSplit<const N extends number>(
  minContentWidth: N,
  grid: `@[${NoInfer<N>}px]:grid-cols-${string}`,
  left: `@[${NoInfer<N>}px]:row-span-1`,
  right: `@[${NoInfer<N>}px]:col-start-3`,
) {
  return { minContentWidth, grid, left, right };
}
export const threeSplits = {
  xs: {
    xs: threeSplit(
      1072,
      "@[1072px]:grid-cols-[12rem_minmax(0,1fr)_12rem]",
      "@[1072px]:row-span-1",
      "@[1072px]:col-start-3",
    ),
    sm: threeSplit(
      1168,
      "@[1168px]:grid-cols-[12rem_minmax(0,1fr)_18rem]",
      "@[1168px]:row-span-1",
      "@[1168px]:col-start-3",
    ),
  },
  sm: {
    xs: threeSplit(
      1168,
      "@[1168px]:grid-cols-[18rem_minmax(0,1fr)_12rem]",
      "@[1168px]:row-span-1",
      "@[1168px]:col-start-3",
    ),
    sm: threeSplit(
      1264,
      "@[1264px]:grid-cols-[18rem_minmax(0,1fr)_18rem]",
      "@[1264px]:row-span-1",
      "@[1264px]:col-start-3",
    ),
  },
};
export type ThreeSplitWidth =
  (typeof threeSplits)[ThreeColumnWidth][ThreeColumnWidth]["minContentWidth"];
export function threeColumnConstraint(left: ThreeColumnWidth, right: ThreeColumnWidth) {
  return { minContentWidth: threeSplits[left][right].minContentWidth, localColumns: 3 as const };
}
export function splitConstraint(width: SideColumnWidth) {
  return { minContentWidth: splits[width].minContentWidth, localColumns: 2 as const };
}
export const fullBleedConstraint: LayoutConstraint = {
  minContentWidth: MAIN_MIN_WIDTH + 288,
  localColumns: 2,
};
export const sidebarConstraint: LayoutConstraint = {
  minContentWidth: MAIN_MIN_WIDTH + EXPANDED_WIDTH,
  localColumns: 2,
};

type Register = (id: string, constraint: LayoutConstraint) => () => void;
const Registration = createContext<Register | null>(null);
const Mode = createContext<SidebarMode | undefined>(undefined);

/** Read the nearest shell's sidebar mode. Keep CSS breakpoints until measured. */
export function useSidebarMode(): { mode: SidebarMode; measured: boolean } {
  const mode = useContext(Mode);
  return { mode: mode ?? "overlay", measured: mode !== undefined };
}

export function useLayoutConstraint({
  minContentWidth,
  maxMode,
  localColumns,
}: LayoutConstraint): void {
  const register = useContext(Registration);
  const id = useId();
  useLayoutEffect(
    () =>
      register?.(id, {
        minContentWidth,
        ...(maxMode && { maxMode }),
        ...(localColumns && { localColumns }),
      }),
    [register, id, minContentWidth, maxMode, localColumns],
  );
}

export function useShellConstraints(
  preference: SidebarPreference = "expanded",
  temporaryOpen = false,
  divider = false,
) {
  const constraints = useRef(new Map<string, LayoutConstraint>());
  // Render from a snapshot so concurrent renders never read the mutable registry.
  const [active, setActive] = useState<LayoutConstraint[]>([]);
  const register = useCallback<Register>((id, constraint) => {
    constraints.current.set(id, constraint);
    setActive([...constraints.current.values()]);
    return () => {
      constraints.current.delete(id);
      setActive([...constraints.current.values()]);
    };
  }, []);
  const [width, setWidth] = useState<number>();
  // Observe the shared row. Measuring main would feed rail changes back into the policy.
  const observe = useCallback((frame: HTMLElement | null) => {
    if (!frame || typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setWidth(entry.contentRect.width);
    });
    // A viewport resize runs before animation frames and ResizeObserver delivery.
    // Commit the rail then, or the old rail can stack a split for one frame
    // before the smaller rail gives it room again. Keep observing container changes.
    const view = frame.ownerDocument.defaultView;
    function resize() {
      if (!view || !frame) return;
      // The borderless Container uses border-box. Keep fractional CSS pixels at zoom.
      const { width: rowWidth, paddingLeft, paddingRight } = view.getComputedStyle(frame);
      const content = parseFloat(rowWidth) - parseFloat(paddingLeft) - parseFloat(paddingRight);
      flushSync(() => setWidth(content));
    }
    view?.addEventListener("resize", resize);
    observer.observe(frame);
    return () => {
      view?.removeEventListener("resize", resize);
      observer.disconnect();
      setWidth(undefined);
    };
  }, []);
  const gap = divider ? 16 + 1 + 32 : RAIL_GAP_PX;
  const { mode, overlayOpen } = resolveSidebarPolicy({
    width,
    expandedWidth: EXPANDED_RAIL_PX + gap,
    railWidth: SLIM_RAIL_PX + gap,
    constraints: active,
    preference,
    temporaryOpen,
  });
  return {
    register,
    overlayOpen,
    observe,
    sidebar: width === undefined ? undefined : mode,
  };
}

export function LayoutConstraintProvider({
  register,
  sidebar,
  children,
}: {
  register: Register;
  sidebar: SidebarMode | undefined;
  children: ReactNode;
}) {
  return (
    <Registration.Provider value={register}>
      <Mode.Provider value={sidebar}>{children}</Mode.Provider>
    </Registration.Provider>
  );
}
