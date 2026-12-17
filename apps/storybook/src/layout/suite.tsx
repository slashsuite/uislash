export const mark = (fill: string) => (
  <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
    <rect width="20" height="20" rx="5" fill={fill} />
    <circle cx="10" cy="10" r="4" fill="#ffffff" />
  </svg>
);

export const suiteTools = [
  { label: "OmniSlash", fill: "#2563eb" },
  { label: "UISlash", fill: "#db2777" },
  { label: "TaskSlash", fill: "#16a34a" },
  { label: "FlakeSlash", fill: "#ca8a04" },
  { label: "PixelSlash", fill: "#7c3aed" },
  { label: "ToggleSlash", fill: "#0891b2" },
];
const sidebarPages: Record<string, string[]> = {
  OmniSlash: ["Overview"],
  UISlash: ["Components", "llms.txt"],
  TaskSlash: ["Overview"],
  FlakeSlash: ["Overview", "Docs"],
  PixelSlash: ["Overview", "How it works", "Compare", "Pricing", "Docs"],
  ToggleSlash: ["Overview"],
};

export const suiteGroups = suiteTools.map(({ label, fill }) => ({
  label,
  mark: mark(fill),
  current: label === "PixelSlash",
  items: (sidebarPages[label] ?? []).map((page, i) => ({
    label: page,
    href: `#${label}-${page}`,
    selected: label === "PixelSlash" && i === 0,
  })),
}));
