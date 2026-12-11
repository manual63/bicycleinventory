import { add, DEG, rot, type Vec } from "./math";

/**
 * Hardtail 29er. Bike coordinates: bottom bracket (BB) at the origin, y up, inches.
 * 65° HTA, 470mm reach, 435mm chainstays, 170mm cranks, 44mm fork offset.
 */
export const BIKE = {
  R: 14.6, // wheel radius
  bbh: 13.2, // BB height
  cs: 17.3, // chainstay
  reach: 18.5,
  stack: 24.8,
  hta: 65,
  sta: 74,
  st: 17, // seat tube
  off: 1.73, // fork offset
  ht: 4.6, // head tube
  crank: 6.7,
} as const;

/** Axle height relative to the BB. */
export const AXLE_Y = BIKE.R - BIKE.bbh;

const h = BIKE.hta * DEG;
const headDir: Vec = { x: Math.cos(h), y: -Math.sin(h) }; // down the steerer
const forkPerp: Vec = { x: Math.sin(h), y: Math.cos(h) };
const seatDir: Vec = { x: -Math.cos(BIKE.sta * DEG), y: Math.sin(BIKE.sta * DEG) };
const headTop: Vec = { x: BIKE.reach, y: BIKE.stack };
const forkLen = (headTop.y + BIKE.off * forkPerp.y - AXLE_Y) / Math.sin(h);
const forkBase = add(headTop, headDir, forkLen);
const CROWN_OFFSET = 0.75;
const headBottom = add(headTop, headDir, BIKE.ht);
const crown = add(headBottom, headDir, 0.8);
const stanchionTop = add(crown, forkPerp, CROWN_OFFSET);
const steer = add(headTop, headDir, -1.4);
const stemClamp: Vec = { x: steer.x + 1.5, y: steer.y + 0.3 };
const seatTop = add({ x: 0, y: 0 }, seatDir, BIKE.st);

/** Every point needed to draw the frame, in bike coordinates (BB = origin). */
export const FRAME = {
  headTop,
  headBottom,
  crown,
  stanchionTop,
  slider: add(stanchionTop, headDir, 10),
  lowerBottom: add(forkBase, forkPerp, CROWN_OFFSET),
  steer,
  stemClamp,
  seatTop,
  post: add(seatTop, seatDir, 1.8),
  topTubeRear: add({ x: 0, y: 0 }, seatDir, BIKE.st - 1.6),
  topTubeFront: add(headTop, headDir, 0.9),
  downTubeFront: add(headBottom, headDir, -0.9),
  seatStayJoint: add({ x: 0, y: 0 }, seatDir, BIKE.st - 2.8),
} as const;

export const FRONT_AXLE = add(forkBase, forkPerp, BIKE.off);
export const REAR_AXLE: Vec = { x: -Math.sqrt(BIKE.cs ** 2 - AXLE_Y ** 2), y: AXLE_Y };
export const GRIP: Vec = { x: stemClamp.x - 0.2, y: stemClamp.y + 1.0 };
export const WHEELBASE = FRONT_AXLE.x - REAR_AXLE.x;

/** Where the bike sits in the world: axle centers, pitch (radians) and BB position. */
export type Placement = { Rc: Vec; Fc: Vec; a: number; BBw: Vec };

export type Profile = (x: number) => number;

/**
 * Precomputes the path of a wheel center rolling over a ground profile: at each x, the
 * highest point a circle of radius R can sit without intersecting the ground.
 * Returns a lookup with linear interpolation.
 */
export function rollWheelOver(ground: Profile, x0: number, x1: number, step = 0.25): Profile {
  const n = Math.round((x1 - x0) / step);
  const g = new Float32Array(n + 1);
  const c = new Float32Array(n + 1);
  for (let i = 0; i <= n; i++) g[i] = ground(x0 + i * step);
  const k = Math.round(BIKE.R / step);
  for (let i = 0; i <= n; i++) {
    let m = -1e9;
    for (let j = -k; j <= k; j++) {
      const idx = i + j;
      if (idx < 0 || idx > n) continue;
      const dx = j * step;
      const v = g[idx] + Math.sqrt(Math.max(0, BIKE.R * BIKE.R - dx * dx));
      if (v > m) m = v;
    }
    c[i] = m;
  }
  return (x) => {
    const f = (x - x0) / step;
    const i = Math.max(0, Math.min(n - 1, Math.floor(f)));
    const t = f - i;
    return c[i] * (1 - t) + c[i + 1] * t;
  };
}

const bbFromRear = (Rc: Vec, a: number) => add(Rc, rot({ x: -REAR_AXLE.x, y: -REAR_AXLE.y }, a));

/** Rear wheel at `xr`; bisect for the front wheel one wheelbase away on the same path. */
export function placeRear(xr: number, centerY: Profile): Placement {
  const Rc = { x: xr, y: centerY(xr) };
  let lo = xr;
  let hi = xr + WHEELBASE;
  for (let i = 0; i < 40; i++) {
    const m = (lo + hi) / 2;
    if (Math.hypot(m - xr, centerY(m) - Rc.y) < WHEELBASE) lo = m;
    else hi = m;
  }
  const Fc = { x: (lo + hi) / 2, y: centerY((lo + hi) / 2) };
  const a = Math.atan2(Fc.y - Rc.y, Fc.x - Rc.x);
  return { Rc, Fc, a, BBw: bbFromRear(Rc, a) };
}

/** Front wheel at `xf`; bisect backward for the rear wheel. */
export function placeFront(xf: number, centerY: Profile): Placement {
  const Fc = { x: xf, y: centerY(xf) };
  let lo = xf - WHEELBASE;
  let hi = xf;
  for (let i = 0; i < 40; i++) {
    const m = (lo + hi) / 2;
    if (Math.hypot(xf - m, Fc.y - centerY(m)) > WHEELBASE) lo = m;
    else hi = m;
  }
  const Rc = { x: (lo + hi) / 2, y: centerY((lo + hi) / 2) };
  const a = Math.atan2(Fc.y - Rc.y, Fc.x - Rc.x);
  return { Rc, Fc, a, BBw: bbFromRear(Rc, a) };
}

/** Bike placed by BB position and pitch (used in the air). */
export const placeFromBB = (BBw: Vec, a: number): Placement => ({
  BBw,
  a,
  Rc: add(BBw, rot(REAR_AXLE, a)),
  Fc: add(BBw, rot(FRONT_AXLE, a)),
});
