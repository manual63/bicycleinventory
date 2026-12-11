/** 2D point or direction. Units are inches, y points up (world space). */
export type Vec = { x: number; y: number };

export const DEG = Math.PI / 180;
export const ORIGIN: Vec = { x: 0, y: 0 };

/** a + d * t (move from `a` along `d` by `t`). */
export const add = (a: Vec, d: Vec, t = 1): Vec => ({ x: a.x + d.x * t, y: a.y + d.y * t });
export const sub = (a: Vec, b: Vec): Vec => ({ x: a.x - b.x, y: a.y - b.y });
export const rot = (p: Vec, a: number): Vec => ({
  x: p.x * Math.cos(a) - p.y * Math.sin(a),
  y: p.x * Math.sin(a) + p.y * Math.cos(a),
});
/** Rotate `p` around `pivot` by `a` radians. */
export const rotAround = (p: Vec, pivot: Vec, a: number): Vec => add(pivot, rot(sub(p, pivot), a));
export const dist = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y);
export const mid = (a: Vec, b: Vec): Vec => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
export const unit = (from: Vec, to: Vec): Vec => {
  const d = dist(from, to);
  return { x: (to.x - from.x) / d, y: (to.y - from.y) / d };
};

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const lerpVec = (a: Vec, b: Vec, t: number): Vec => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) });
export const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
/** Smoothstep easing, clamped to 0..1. */
export const smooth = (t: number) => {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
};
/** Softplus: a smooth version of max(0, z). Used to round terrain corners. */
export const softplus = (z: number) => (z > 30 ? z : Math.log1p(Math.exp(z)));
