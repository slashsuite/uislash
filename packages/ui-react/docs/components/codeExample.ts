import type { ComponentPage } from "./types";

export const codeExamplePage: ComponentPage = {
  slug: "code-example",
  name: "CodeExample",
  summary: "A rendered example with the code that makes it, in one frame.",
  whenToUse: "Documentation that shows a part and its source together.",
  pairs: ["CodeExample/Preview"],
  usage: {
    do: [
      "Put the rendered part in `children` and its source in `code`, a string with the newlines kept.",
      "`caption` is one note on the example, the last band of the frame.",
      "Side by side in a grid, each frame is its own height, so do not pad the previews to match.",
      "A wide preview or a long line of code scrolls inside the frame under a themed scrollbar; it does not widen the page.",
      "`copy` adds a button beside the code that copies the code, not the preview. It needs client JS; on a page rendered to static HTML, inline `copyScript` once (see CopyButton).",
      "Inside a `Prose` the preview stays on the app scale, so the part looks as it does on an app screen; the caption is outside it.",
      "Only for documentation. A command to copy is a `CopyLine`, and code alone is a `CodeBlock`.",
    ],
  },
  accessibility: [
    "A `<figure>` holds the preview and the code in `<pre><code>`; `caption` is its `<figcaption>`.",
    "`aria-*` and `data-*` go on the figure.",
  ],
  api: ["CodeExample"],
};
