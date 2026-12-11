import type { Vec } from "./math";

/** Named colors. The diagram component maps each to a CSS variable that has light and dark values. */
export const PAINTS = [
  "ink",
  "panel",
  "bg",
  "dirt",
  "dirtTop",
  "stone",
  "stoneTop",
  "wood",
  "woodTop",
  "frame",
  "rider",
  "pants",
  "far",
  "tire",
  "spoke",
  "warn",
  "bad",
  "ok",
] as const;
export type Paint = (typeof PAINTS)[number];

/**
 * A drawing primitive in world space (inches, y up). The renderer flips y for SVG.
 * Discriminated on `kind` so the renderer's switch is exhaustive.
 */
export type Shape =
  | { kind: "line"; a: Vec; b: Vec; width: number; color: Paint; dash?: string; opacity?: number }
  | { kind: "circle"; c: Vec; r: number; fill: Paint | "none"; stroke?: Paint; strokeWidth?: number }
  | { kind: "polygon"; points: Vec[]; fill: Paint }
  | { kind: "polyline"; points: Vec[]; color: Paint; width: number }
  | { kind: "ellipse"; c: Vec; rx: number; ry: number; fill: Paint; opacity: number }
  /** Half-disc (flat side down) centered at `c`: the rider's cap. */
  | { kind: "dome"; c: Vec; r: number; fill: Paint }
  | { kind: "text"; at: Vec; text: string; size: number; fill: Paint };

export const line = (a: Vec, b: Vec, width: number, color: Paint, extra?: { dash?: string; opacity?: number }): Shape => ({
  kind: "line",
  a,
  b,
  width,
  color,
  ...extra,
});

export const circle = (c: Vec, r: number, fill: Paint | "none", stroke?: Paint, strokeWidth?: number): Shape => ({
  kind: "circle",
  c,
  r,
  fill,
  stroke,
  strokeWidth,
});

export const polygon = (points: Vec[], fill: Paint): Shape => ({ kind: "polygon", points, fill });
export const polyline = (points: Vec[], color: Paint, width: number): Shape => ({ kind: "polyline", points, color, width });

/** Sample a profile every 1" between x0 and x1. */
export const sampleProfile = (fn: (x: number) => number, x0: number, x1: number): Vec[] => {
  const pts: Vec[] = [];
  for (let x = x0; x <= x1; x += 1) pts.push({ x, y: fn(x) });
  return pts;
};
