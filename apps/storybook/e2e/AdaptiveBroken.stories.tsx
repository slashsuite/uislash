import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import type { Meta, StoryObj } from "@storybook/react-vite";
const meta: Meta = {
  title: "Layout/Adaptive fixture",
  tags: ["!dev"],
  parameters: { layout: "fullscreen", bare: true },
};
export default meta;
function brokenMode(fault: string | null, revision: number) {
  if (fault === "mode" || (fault === "mode-flip" && revision === 1)) return "expanded";
  return "rail";
}
function BrokenPage() {
  const fault = new URLSearchParams(location.search).get("fault");
  const [revision, change] = useState(0);
  useEffect(() => {
    function resize() {
      if (fault === "value") {
        const field = document.getElementById("draft");
        if (field instanceof HTMLInputElement) field.value = "";
      }
      if (fault === "node") change((n) => n + 1);
      if (fault === "flip" || fault === "mode-flip") {
        flushSync(() => change(1));
        requestAnimationFrame(() => requestAnimationFrame(() => flushSync(() => change(2))));
      }
    }
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, [fault]);
  return (
    <div
      data-testid="shell"
      data-sidebar-mode={brokenMode(fault, revision)}
      style={{ display: "flex" }}
    >
      {fault !== "short" && (
        <aside aria-label="Site" style={{ width: 64, flexShrink: 0 }}>
          Site
        </aside>
      )}
      <main style={{ flex: 1, minWidth: fault === "scroll" ? 900 : 0 }}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: fault === "flip" && revision === 1 ? "1fr 100px" : "1fr",
          }}
        >
          <div
            key={fault === "node" ? revision : 0}
            role="region"
            aria-label="Draft"
            style={{ width: fault === "small" || fault === "short" ? 500 : "auto" }}
          >
            <label>
              Draft note
              <input id="draft" />
            </label>
          </div>
          <div>Panel</div>
        </div>
        {fault === "duplicate" && (
          <nav>
            <a href="#OmniSlash-Overview">Overview</a>
            <a href="#OmniSlash-Overview">Overview</a>
          </nav>
        )}
      </main>
    </div>
  );
}
export const Broken: StoryObj = { render: () => <BrokenPage /> };
