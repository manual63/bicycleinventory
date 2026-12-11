import { BIKE, FRAME, FRONT_AXLE, GRIP, REAR_AXLE } from "./bike";
import { add, lerpVec, rot, type Vec } from "./math";
import type { RiderSolve } from "./rider";
import { circle, line, type Paint, type Shape } from "./shapes";

/** The rider's drawable points. Kept as a keyed record so crash animations can map over all of them. */
export const BODY_KEYS = ["H", "S", "HD", "LFJ", "LFE", "LRJ", "LRE", "AJ", "AE", "CM", "FF0", "FF1", "FR0", "FR1"] as const;
export type BodyKey = (typeof BODY_KEYS)[number];
export type Body = Record<BodyKey, Vec>;

export const bodyFrom = (r: RiderSolve): Body => ({
  H: r.hip,
  S: r.sh,
  HD: r.head,
  LFJ: r.legFront.J,
  LFE: r.legFront.E,
  LRJ: r.legRear.J,
  LRE: r.legRear.E,
  AJ: r.arm.J,
  AE: r.arm.E,
  CM: r.com,
  FF0: r.footFront[0],
  FF1: r.footFront[1],
  FR0: r.footRear[0],
  FR1: r.footRear[1],
});

export const mapBody = (body: Body, fn: (p: Vec, key: BodyKey) => Vec): Body =>
  Object.fromEntries(BODY_KEYS.map((k) => [k, fn(body[k], k)])) as Body;

/** A pose described as [dx, dy] offsets per body point. */
export type BodyOffsets = Record<BodyKey, readonly [number, number]>;

/** Place a pose relative to an anchor; `at` maps an offset to a world point (e.g. following the ground). */
export const placeBody = (offsets: BodyOffsets, at: (dx: number, dy: number) => Vec): Body =>
  Object.fromEntries(BODY_KEYS.map((k) => [k, at(...offsets[k])])) as Body;

/** Blend every body point toward a target pose (used to settle a crashed rider on the ground). */
export const blendBody = (body: Body, target: Body, t: number): Body =>
  t > 0 ? mapBody(body, (p, k) => lerpVec(p, target[k], t)) : body;

/** Amber near the limit, red when locked out. */
export const limbColor = (pct: number, base: Paint, hi: number, lo: number): Paint =>
  pct >= 0.995 ? "bad" : pct > hi ? "warn" : pct < lo ? "warn" : base;

function wheel(c: Vec): Shape[] {
  const s: Shape[] = [circle(c, BIKE.R - 1.1, "none", "tire", 2.2), circle(c, BIKE.R - 2.6, "none", "spoke", 0.7)];
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    s.push(line(c, { x: c.x + Math.cos(a) * (BIKE.R - 2.6), y: c.y + Math.sin(a) * (BIKE.R - 2.6) }, 0.12, "spoke"));
  }
  s.push(circle(c, 0.9, "spoke"));
  return s;
}

export type BikeAndRiderInput = {
  /** BB position and pitch used to draw the bike. */
  BBw: Vec;
  a: number;
  /** Pedal-space transform for cranks (level when centered, rotated with the bike otherwise). */
  pedal: (q: Vec) => Vec;
  body: Body;
  colors: { legRear: Paint; legFront: Paint; arm: Paint };
  /** Dashed red line from hand to grip when the arms can't reach. */
  reachGap?: { from: Vec; to: Vec };
};

/** Bike and rider in painter's order: far leg, wheels, frame, near leg, torso, head, arm. */
export function drawBikeAndRider({ BBw, a, pedal, body: b, colors, reachGap }: BikeAndRiderInput): Shape[] {
  const P = (p: Vec) => add(BBw, rot(p, a));
  const F = FRAME;
  const R2 = P(REAR_AXLE);
  const F2 = P(FRONT_AXLE);
  const g = P(GRIP);
  const saddleDir = { x: 1, y: 0.06 };
  const s: Shape[] = [];

  s.push(line(b.H, b.LRJ, 4.6, colors.legRear), line(b.LRJ, b.LRE, 3.8, colors.legRear));
  s.push(line(b.FR0, b.FR1, 1.8, "far"));
  s.push(...wheel(R2), ...wheel(F2));
  s.push(circle(BBw, 1.9, "none", "spoke", 0.5));
  s.push(
    line(BBw, R2, 1.1, "frame"),
    line(R2, P(F.seatStayJoint), 0.9, "frame"),
    line(BBw, P(F.seatTop), 1.4, "frame"),
    line(P(F.topTubeRear), P(F.topTubeFront), 1.5, "frame"),
    line(BBw, P(F.downTubeFront), 1.9, "frame"),
    line(P(F.headTop), P(F.headBottom), 2.5, "frame"),
  );
  s.push(
    line(P(F.headBottom), P(F.crown), 1.9, "tire"),
    line(P(F.crown), P(F.stanchionTop), 1.6, "tire"),
    line(P(F.stanchionTop), P(F.slider), 1.1, "spoke"),
    line(P(F.slider), P(F.lowerBottom), 1.7, "tire"),
    line(P(F.lowerBottom), F2, 1.3, "tire"),
  );
  s.push(line(P(F.seatTop), P(F.post), 0.9, "tire"));
  s.push(line(P(add(F.post, saddleDir, -5.2)), P(add(F.post, saddleDir, 4.6)), 1.3, "tire"));
  s.push(
    line(P(F.headTop), P(F.steer), 1.4, "tire"),
    line(P(F.steer), P(F.stemClamp), 1.2, "tire"),
    line(P(F.stemClamp), g, 0.7, "tire"),
  );
  // Cranks and pedals
  s.push(line(pedal({ x: -BIKE.crank, y: 0 }), pedal({ x: BIKE.crank, y: 0 }), 0.9, "tire"), circle(BBw, 1.1, "tire"));
  s.push(
    line(pedal({ x: BIKE.crank - 1.8, y: 0 }), pedal({ x: BIKE.crank + 1.8, y: 0 }), 0.8, "spoke"),
    line(pedal({ x: -BIKE.crank - 1.8, y: 0 }), pedal({ x: -BIKE.crank + 1.8, y: 0 }), 0.8, "spoke"),
  );
  // Near leg, torso, head + cap (rule 6: cap, not helmet), arm
  s.push(line(b.H, b.LFJ, 5, colors.legFront), line(b.LFJ, b.LFE, 4.1, colors.legFront), line(b.FF0, b.FF1, 2, "pants"));
  s.push(line(b.H, b.S, 5.2, "rider"));
  s.push(circle(b.HD, 3.9, "panel", "rider", 1.4));
  s.push({ kind: "dome", c: { x: b.HD.x, y: b.HD.y + 0.3 }, r: 4.6, fill: "pants" });
  s.push(line({ x: b.HD.x + 2.8, y: b.HD.y + 0.8 }, { x: b.HD.x + 6.2, y: b.HD.y + 0.1 }, 0.9, "pants"));
  s.push(line(b.S, b.AJ, 3.1, colors.arm), line(b.AJ, b.AE, 2.6, colors.arm), circle(b.AE, 1.3, "pants"));
  if (reachGap) s.push(line(reachGap.from, reachGap.to, 0.4, "bad", { dash: "0.8 0.8" }));
  return s;
}

/** Center-of-mass marker plus a red offset line back to the BB's vertical. */
export function drawCenterOfMass(com: Vec, bbX: number, size: "small" | "large"): Shape[] {
  const k = size === "small" ? { line: 0.35, r: 1.6, dot: 0.7, sw: 0.5, font: 2.6, dx: 2.2, dy: 1.4 } : { line: 0.4, r: 1.8, dot: 0.8, sw: 0.6, font: 4, dx: 2.6, dy: 1.6 };
  const s: Shape[] = [];
  if (Math.abs(com.x - bbX) > 0.6) s.push(line({ x: bbX, y: com.y }, com, k.line, "bad"));
  s.push(circle(com, k.r, "bg", "ink", k.sw), circle(com, k.dot, "ink"));
  s.push({ kind: "text", at: { x: com.x + k.dx, y: com.y + k.dy }, text: "CoM", size: k.font, fill: "ink" });
  return s;
}
