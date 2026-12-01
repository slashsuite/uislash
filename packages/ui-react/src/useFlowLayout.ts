import { type RefObject, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { FlowEdge, FlowNode } from "./FlowDiagram.js";
import {
  type FlowDirection,
  type FlowLayout,
  type FlowSpacing,
  type LayoutEdge,
  type LayoutNode,
  layoutFlow,
} from "./flowLayout.js";

/**
 * The size a box or a label is drawn at before it can be measured (the server render, and a
 * test's DOM, which has no layout): the label's characters at an average width, inside the
 * padding and the border, wrapping at the 18rem cap. The browser then measures every box and lays
 * the diagram out again at the real sizes.
 */
const NODE_MAX = 288;
const NODE_CHAR = 7.4;
const NODE_PAD_X = 26;
const NODE_PAD_Y = 18;
const NODE_LINE = 20;
const CONTENT_GUESS = 32;
/** The gap between a box's label and its content (`mt-2`). */
const CONTENT_GAP = 8;
const EDGE_CHAR = 6.6;
const EDGE_PAD = 8;
const EDGE_LINE = 16;

type Size = { width: number; height: number };

/**
 * What the layout reads from a node. A caller that knows its content's size (`StateMachine`, whose
 * boxes are a fixed size) gives it as `contentSize`, so the first layout, the one a server render
 * shows, already has each box at its drawn size.
 */
export type SizedNode = Pick<FlowNode, "id" | "label" | "group" | "content"> & {
  contentSize?: Size | undefined;
};

/** How many lines a box's label wraps to at `room` wide, guessed from its characters. */
const guessLines = (label: string, room: number): number =>
  Math.max(1, Math.ceil(Math.ceil(label.length * NODE_CHAR) / room));

export function guessNode(node: SizedNode): Size {
  const text = Math.ceil(node.label.length * NODE_CHAR);
  const lines = guessLines(node.label, NODE_MAX - NODE_PAD_X);
  const content = node.contentSize ?? { width: 0, height: CONTENT_GUESS - CONTENT_GAP };
  return {
    width: Math.min(NODE_MAX, Math.max(text, content.width) + NODE_PAD_X),
    height:
      lines * NODE_LINE + NODE_PAD_Y + (node.content == null ? 0 : CONTENT_GAP + content.height),
  };
}

const guessLabel = (label: string): Size => ({
  width: Math.ceil(label.length * EDGE_CHAR) + EDGE_PAD,
  height: EDGE_LINE,
});

export const nodeKey = (id: string): string => `n:${id}`;
export const edgeKey = (index: number): string => `e:${index}`;
export const labelKey = (id: string): string => `l:${id}`;
export const contentKey = (id: string): string => `c:${id}`;

/**
 * Every box the same size (`uniform`): as wide as the widest content, its label wrapped to that
 * width, and as tall as the tallest label and the tallest content make a box. A box's label
 * (`labelKey`) and content (`contentKey`, its gap above included) are measured, not the box: their
 * width is fixed, so their height does not depend on the layout, and a box drawn at its slot's size
 * is never read back as its own size. A content measured taller than its `contentSize` (a row of
 * tags that wraps) makes every box taller.
 */
export function uniformSizes(
  nodes: readonly SizedNode[],
  measured: Readonly<Record<string, Size>>,
): Map<string, Size> {
  const room = Math.max(0, ...nodes.map((n) => n.contentSize?.width ?? 0));
  const tallest = Math.max(
    NODE_LINE,
    ...nodes.map((n) => measured[labelKey(n.id)]?.height ?? guessLines(n.label, room) * NODE_LINE),
  );
  const content = Math.max(
    0,
    ...nodes.map((n) =>
      n.content == null
        ? 0
        : Math.max(
            CONTENT_GAP + (n.contentSize?.height ?? 0),
            measured[contentKey(n.id)]?.height ?? 0,
          ),
    ),
  );
  return new Map(
    nodes.map((n) => [
      n.id,
      {
        width: room + NODE_PAD_X,
        height: tallest + NODE_PAD_Y + (n.content == null ? 0 : content),
      },
    ]),
  );
}

/**
 * Reads the drawn size of every box and arrow label under `root`, keyed by `data-measure`, in the
 * diagram's own space: a canvas scaled to fit (`useFit`) is drawn smaller, so its sizes are read
 * back at full scale. The small allowance keeps a rounding error from adding a pixel.
 */
function measure(root: HTMLElement): Record<string, Size> {
  const out: Record<string, Size> = {};
  const drawnWidth = root.getBoundingClientRect().width;
  const scale = root.offsetWidth > 0 && drawnWidth > 0 ? drawnWidth / root.offsetWidth : 1;
  const full = (n: number): number => Math.ceil(scale === 1 ? n : n / scale - 0.01);
  for (const el of root.querySelectorAll<HTMLElement>("[data-measure]")) {
    const rect = el.getBoundingClientRect();
    const key = el.dataset["measure"];
    if (key && rect.width > 0 && rect.height > 0) {
      out[key] = { width: full(rect.width), height: full(rect.height) };
    }
  }
  return out;
}

/**
 * How far to shrink a diagram `width` wide so it fits the box `frame` refers to: 1 when it fits
 * or the room is not known yet (the server render, a test's DOM), else the room over the width.
 * The observer follows the room as it changes.
 */
export function useFit(width: number): {
  frame: RefObject<HTMLDivElement | null>;
  scale: number;
} {
  const frame = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState(0);
  useLayoutEffect(() => {
    const box = frame.current;
    if (!box) return undefined;
    const update = () => setRoom(box.clientWidth);
    update();
    if (typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(update);
    observer.observe(box);
    return () => observer.disconnect();
  }, []);
  const scale = room > 0 && width > room ? room / width : 1;
  return { frame, scale };
}

/** What the layout reads back from its key: the direction, the gaps, the boxes and the arrows. */
type LayoutInput = [FlowDirection, FlowSpacing | undefined, LayoutNode[], LayoutEdge[]];

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

/** A number read back. JSON writes NaN and Infinity as null, which the layout has always placed as 0. */
const numberOf = (value: unknown): number | undefined => {
  if (value === null) return 0;
  return typeof value === "number" ? value : undefined;
};

const sizeOf = (value: unknown): Size | undefined => {
  if (!isRecord(value)) return undefined;
  const width = numberOf(value["width"]);
  const height = numberOf(value["height"]);
  return width === undefined || height === undefined ? undefined : { width, height };
};

const nodeOf = (value: unknown): LayoutNode | undefined => {
  if (!isRecord(value)) return undefined;
  const { id, group } = value;
  const size = sizeOf(value);
  if (typeof id !== "string" || !size) return undefined;
  if (group !== undefined && typeof group !== "string") return undefined;
  return { id, group, ...size };
};

const edgeOf = (value: unknown): LayoutEdge | undefined => {
  if (!isRecord(value)) return undefined;
  const { from, to, label } = value;
  if (typeof from !== "string" || typeof to !== "string") return undefined;
  if (label === undefined) return { from, to, label: undefined };
  const size = sizeOf(label);
  return size ? { from, to, label: size } : undefined;
};

const spacingOf = (value: unknown): FlowSpacing | undefined => {
  if (!isRecord(value)) return undefined;
  const node = numberOf(value["node"]);
  const rank = numberOf(value["rank"]);
  const edge = numberOf(value["edge"]);
  return node === undefined || rank === undefined || edge === undefined
    ? undefined
    : { node, rank, edge };
};

/** Every item read, or undefined when one does not read back. */
function allOf<T>(value: unknown, readItem: (item: unknown) => T | undefined): T[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const items: readonly unknown[] = value;
  const read = items.map(readItem);
  return read.every((item): item is T => item !== undefined) ? read : undefined;
}

/** The key read back: the layout's input, as `useFlowLayout` wrote it. */
function readKey(key: string): LayoutInput | undefined {
  const value: unknown = JSON.parse(key);
  if (!Array.isArray(value) || value.length !== 4) return undefined;
  const items: readonly unknown[] = value;
  const [direction, spacing, nodes, edges] = items;
  if (direction !== "down" && direction !== "right") return undefined;
  const gaps = spacing === null ? undefined : spacingOf(spacing);
  if (spacing !== null && !gaps) return undefined;
  const n = allOf(nodes, nodeOf);
  const e = allOf(edges, edgeOf);
  return n && e ? [direction, gaps, n, e] : undefined;
}

/** What draws when the key does not read back: nothing, rather than a throw during render. */
const NO_LAYOUT: FlowLayout = { width: 0, height: 0, nodes: [], groups: [], edges: [] };

const sameSizes = (a: Record<string, Size>, b: Record<string, Size>): boolean => {
  const keys = Object.keys(a);
  return (
    keys.length === Object.keys(b).length &&
    keys.every((k) => a[k]?.width === b[k]?.width && a[k]?.height === b[k]?.height)
  );
};

/**
 * Lays the diagram out, first at guessed sizes, then at the sizes the browser draws each box and
 * arrow label at: every render measures them, and lays out again when one's size is not the one
 * the layout used. A box's size never depends on where it is placed, so this settles after one
 * pass; the observer catches a later change (a web font arriving). `uniform` draws every box at one
 * size (`uniformSizes`), and `spacing` sets dagre's gaps (`layoutFlow`'s default when not given).
 */
export function useFlowLayout(
  nodes: readonly SizedNode[],
  edges: readonly FlowEdge[],
  direction: FlowDirection,
  options: { uniform?: boolean; spacing?: FlowSpacing } = {},
): { canvas: RefObject<HTMLDivElement | null>; drawn: FlowLayout } {
  const canvas = useRef<HTMLDivElement>(null);
  const [measured, setMeasured] = useState<Record<string, Size>>({});
  const uniform = options.uniform ? uniformSizes(nodes, measured) : undefined;
  const layoutNodes: LayoutNode[] = nodes.map((n) => ({
    id: n.id,
    group: n.group,
    ...(uniform?.get(n.id) ?? measured[nodeKey(n.id)] ?? guessNode(n)),
  }));
  const layoutEdges: LayoutEdge[] = edges.map((e, index) => ({
    from: e.from,
    to: e.to,
    label: e.label ? (measured[edgeKey(index)] ?? guessLabel(e.label)) : undefined,
  }));
  const key = JSON.stringify([direction, options.spacing, layoutNodes, layoutEdges]);
  // The layout reads its input back from the key, so the key is its one dependency and the layout
  // reruns only when a size, an id or a gap changes, not on every render's fresh arrays.
  const drawn = useMemo(() => {
    const input = readKey(key);
    return input ? layoutFlow(input[2], input[3], input[0], input[1]) : NO_LAYOUT;
  }, [key]);

  useLayoutEffect(() => {
    const root = canvas.current;
    if (!root) return undefined;
    const update = () => {
      const next = measure(root);
      setMeasured((prev) => (sameSizes(prev, next) ? prev : next));
    };
    update();
    if (typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(update);
    for (const el of root.querySelectorAll("[data-measure]")) observer.observe(el);
    return () => observer.disconnect();
  });
  return { canvas, drawn };
}
