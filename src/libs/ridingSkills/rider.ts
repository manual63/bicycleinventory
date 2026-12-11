import { BIKE, GRIP, REAR_AXLE } from "./bike";
import { add, DEG, dist, mid, rot, rotAround, unit, type Vec } from "./math";

/** Rider segment lengths and pose tuning values (the prototypes' `RD`). */
export const RIDER_DEFAULTS = {
  thigh: 17,
  shin: 16,
  upper: 12.5,
  fore: 14,
  hip: { x: -9.5, y: 29 },
  torso: 22,
  torsoAng: 40,
  hipX: 0.05, // hip slides forward/back per degree of pitch
  dropDn: 0.18, // hips drop per degree nose-down
  riseUp: 0.08, // hips rise per degree nose-up
  flatDn: 0.85, // torso flattens per degree nose-down
  rightUp: 0.3, // torso rights per degree nose-up
  upDx: 3, // standing tall: hip forward
  upDy: 2, // standing tall: hip up
  upAng: 4, // standing tall: torso angle
};
export type RiderTuning = typeof RIDER_DEFAULTS;

/** Ankle position relative to the pedal spindle. */
const ANKLE: Vec = { x: -0.6, y: 2.4 };

/**
 * Choreography input for `pose()`.
 * c: crouch (0 = standing tall, 1 = low attack). ex/ey: extra hip offset. ea: extra torso angle (deg).
 */
export type Moves = { c: number; ex: number; ey: number; ea: number };
export const CROUCHED: Moves = { c: 1, ex: 0, ey: 0, ea: 0 };
export const STANDING: Moves = { c: 0, ex: 0, ey: 0, ea: 0 };

/** Hip and shoulder relative to the BB (world-aligned axes) for a given bike pitch in degrees. */
export function pose(pitchDeg: number, m: Moves, rd: RiderTuning = RIDER_DEFAULTS): [hip: Vec, shoulder: Vec] {
  const dn = Math.min(pitchDeg, 0);
  const up = Math.max(pitchDeg, 0);
  const u = 1 - m.c;
  const hip = {
    x: rd.hip.x + rd.hipX * pitchDeg + u * rd.upDx + m.ex,
    y: rd.hip.y + rd.dropDn * dn + rd.riseUp * up + u * rd.upDy + m.ey,
  };
  const ta = (rd.torsoAng + rd.flatDn * dn + rd.rightUp * up + u * rd.upAng + m.ea) * DEG;
  return [hip, { x: hip.x + rd.torso * Math.cos(ta), y: hip.y + rd.torso * Math.sin(ta) }];
}

/** Leg/arm solve result. J = middle joint, E = end (clamped to reach), pct = extension (>1 = can't reach). */
export type Limb = { J: Vec; E: Vec; pct: number };

/** Two-bone IK in the drawing plane. Knees bend forward (ccw = true). */
export function ik(P: Vec, target: Vec, a: number, b: number, ccw: boolean): Limb {
  const d = dist(P, target);
  const dd = Math.min(Math.max(d, Math.abs(a - b) + 0.01), a + b - 0.001);
  const dir = Math.atan2(target.y - P.y, target.x - P.x);
  const an = Math.acos(Math.min(1, Math.max(-1, (a * a + dd * dd - b * b) / (2 * a * dd))));
  const t = ccw ? dir + an : dir - an;
  const J = { x: P.x + a * Math.cos(t), y: P.y + a * Math.sin(t) };
  const E = d > a + b ? { x: P.x + (a + b) * Math.cos(dir), y: P.y + (a + b) * Math.sin(dir) } : target;
  return { J, E, pct: d / (a + b) };
}

/**
 * Arms are 3D, drawn in side view: hands are ~8" wider than shoulders and elbows flare ~60°,
 * so the projected arm looks short. Extension % uses the true 3D reach.
 */
export function ik3(S: Vec, grip: Vec, a: number, b: number): Limb {
  const dz = 8;
  const flare = 60 * DEG;
  const G3 = { x: grip.x - S.x, y: grip.y - S.y, z: dz };
  const d = Math.hypot(G3.x, G3.y, G3.z);
  const dd = Math.min(Math.max(d, Math.abs(a - b) + 0.01), a + b - 0.001);
  const u = { x: G3.x / d, y: G3.y / d, z: G3.z / d };
  const al = (a * a - b * b + dd * dd) / (2 * dd);
  const hh = Math.sqrt(Math.max(0, a * a - al * al));
  const l2 = Math.hypot(G3.x, G3.y) || 1;
  let v = { x: (G3.y / l2) * Math.cos(flare), y: (-G3.x / l2) * Math.cos(flare), z: Math.sin(flare) };
  const dp = v.x * u.x + v.y * u.y + v.z * u.z;
  v = { x: v.x - dp * u.x, y: v.y - dp * u.y, z: v.z - dp * u.z };
  const vl = Math.hypot(v.x, v.y, v.z) || 1;
  v = { x: v.x / vl, y: v.y / vl, z: v.z / vl };
  const J = { x: S.x + u.x * al + v.x * hh, y: S.y + u.y * al + v.y * hh };
  const E = d > a + b ? { x: S.x + u.x * (a + b), y: S.y + u.y * (a + b) } : grip;
  return { J, E, pct: d / (a + b) };
}

/**
 * Rule 2: the butt never goes past the rear tire. If the hip is closer than R + 3.2"
 * to the rear axle, push hip and shoulder outward together.
 */
export function clampHipToRearTire(hip: Vec, sh: Vec, rearAxle: Vec): [Vec, Vec] {
  const dh = dist(hip, rearAxle);
  const minD = BIKE.R + 3.2;
  if (dh >= minD) return [hip, sh];
  const away = unit(rearAxle, hip);
  const k = minD - dh;
  return [add(hip, away, k), add(sh, away, k)];
}

/**
 * Rule 4: hands never leave the bars. If the arms can't reach, rotate hips and shoulders
 * around the BB until they do (the "yank"). Returns how far the hip moved, in inches.
 */
export function yankToBars(
  hip: Vec,
  sh: Vec,
  grip: Vec,
  bb: Vec,
  maxTurn: number,
  rd: RiderTuning = RIDER_DEFAULTS,
): { hip: Vec; sh: Vec; yank: number } {
  const maxReach = rd.upper + rd.fore - 0.05;
  const reach = (q: Vec) => Math.hypot(Math.hypot(grip.x - q.x, grip.y - q.y), 8);
  if (reach(sh) <= maxReach) return { hip, sh, yank: 0 };
  let lo = 0;
  let hi = maxTurn;
  for (let i = 0; i < 40; i++) {
    const m = (lo + hi) / 2;
    if (reach(rotAround(sh, bb, -m)) > maxReach) lo = m;
    else hi = m;
  }
  const t = (lo + hi) / 2;
  const newHip = rotAround(hip, bb, -t);
  return { hip: newHip, sh: rotAround(sh, bb, -t), yank: dist(hip, newHip) };
}

export type RiderMode = "center" | "passenger";

/** Everything needed to draw and measure the rider for one frame (world space). */
export type RiderSolve = {
  hip: Vec;
  sh: Vec;
  head: Vec;
  legFront: Limb;
  legRear: Limb;
  arm: Limb;
  grip: Vec;
  com: Vec;
  footFront: [Vec, Vec];
  footRear: [Vec, Vec];
  /** Pedal-space transform: level in world space when centered (rule 1), rotates with the bike as a passenger. */
  pedal: (q: Vec) => Vec;
};

/** Solve limbs, head and center of mass once the hip and shoulder are known. */
export function solveRider(
  BBw: Vec,
  a: number,
  hip: Vec,
  sh: Vec,
  mode: RiderMode,
  rd: RiderTuning = RIDER_DEFAULTS,
): RiderSolve {
  const onBike = (p: Vec) => add(BBw, rot(p, a));
  const pedal = mode === "center" ? (q: Vec) => add(BBw, q) : onBike;
  const ankleF = pedal({ x: BIKE.crank + ANKLE.x, y: ANKLE.y });
  const ankleR = pedal({ x: -BIKE.crank + ANKLE.x, y: ANKLE.y });
  const grip = onBike(GRIP);
  const legFront = ik(hip, ankleF, rd.thigh, rd.shin, true);
  const legRear = ik(hip, ankleR, rd.thigh, rd.shin, true);
  const arm = ik3(sh, grip, rd.upper, rd.fore);
  const neck = add(sh, unit(hip, sh), 2.6);
  const head = { x: neck.x + 2.2, y: neck.y + 3.4 };

  const segments: [Vec, number][] = [
    [mid(hip, sh), 0.43],
    [head, 0.08],
    [mid(sh, arm.J), 0.05],
    [mid(arm.J, grip), 0.04],
    [mid(hip, legFront.J), 0.1],
    [mid(hip, legRear.J), 0.1],
    [mid(legFront.J, ankleF), 0.06],
    [mid(legRear.J, ankleR), 0.06],
    [ankleF, 0.04],
    [ankleR, 0.04],
  ];
  const com = segments.reduce((acc, [p, m]) => ({ x: acc.x + p.x * m, y: acc.y + p.y * m }), { x: 0, y: 0 });

  return {
    hip,
    sh,
    head,
    legFront,
    legRear,
    arm,
    grip,
    com,
    footFront: [pedal({ x: BIKE.crank - 1.6, y: 0.9 }), pedal({ x: BIKE.crank + 3.2, y: 0.9 })],
    footRear: [pedal({ x: -BIKE.crank - 1.6, y: 0.9 }), pedal({ x: -BIKE.crank + 3.2, y: 0.9 })],
    pedal,
  };
}

/** Hip and shoulder for passenger mode: locked to the bike in a fixed pose. */
export function passengerPose(BBw: Vec, a: number, m: Moves, rd: RiderTuning = RIDER_DEFAULTS): [Vec, Vec] {
  const [h0, s0] = pose(0, m, rd);
  return [add(BBw, rot(h0, a)), add(BBw, rot(s0, a))];
}

/** Rear axle in world space, for the hip clamp. */
export const rearAxleAt = (BBw: Vec, a: number) => add(BBw, rot(REAR_AXLE, a));
