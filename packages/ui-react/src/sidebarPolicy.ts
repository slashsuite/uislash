/** The inline sidebar the user prefers when space permits. */
export type SidebarPreference = "expanded" | "rail";
/** The sidebar that fits beside the page, or an overlay when neither inline width fits. */
export type SidebarMode = SidebarPreference | "overlay";

/** The minimum content width in pixels, sidebar cap and column count a layout reports to its shell. */
export type LayoutConstraint = {
  minContentWidth: number;
  maxMode?: SidebarMode;
  localColumns?: 1 | 2 | 3;
};

type SidebarInput = {
  /** Shell width in CSS pixels, unknown until measured. */
  width?: number | undefined;
  /** Both inline widths include the gap to the content. */
  expandedWidth: number;
  railWidth: number;
  constraints: readonly LayoutConstraint[];
  preference: SidebarPreference;
  temporaryOpen: boolean;
};

function inlineMode({
  width,
  constraints,
  preference,
  expandedWidth,
  railWidth,
}: SidebarInput): SidebarMode {
  if (width === undefined) return "overlay";
  let minimum = 0;
  let cap = preference;
  for (const { minContentWidth, maxMode, localColumns } of constraints) {
    if (localColumns === 3 || maxMode === "overlay") return "overlay";
    if (maxMode === "rail") cap = "rail";
    minimum = Math.max(minimum, minContentWidth);
  }
  if (cap === "expanded" && width >= minimum + expandedWidth) return "expanded";
  return width >= minimum + railWidth ? "rail" : "overlay";
}

export function resolveSidebarPolicy(input: SidebarInput): {
  mode: SidebarMode;
  overlayOpen: boolean;
} {
  const mode = inlineMode(input);
  return { mode, overlayOpen: mode !== "expanded" && input.temporaryOpen };
}
