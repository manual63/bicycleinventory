import { BIKE, FRONT_AXLE, placeFromBB, placeFront, placeRear, REAR_AXLE, rollWheelOver, type Placement, type Profile } from "../bike";
import { bodyFrom, drawBikeAndRider, drawCenterOfMass, limbColor } from "../draw";
import { add, DEG, lerp, rot, smooth, type Vec } from "../math";
import { clampHipToRearTire, passengerPose, pose, rearAxleAt, solveRider, STANDING, type Moves } from "../rider";
import {
  armReadout,
  comReadout,
  legReadout,
  pitchText,
  RIDE_THROUGH_SLIDER,
  rideThrough,
  type Scene,
  type Tone,
} from "../scene";
import { line, type Shape } from "../shapes";

/** Gravity in inches/s². */
export const GRAVITY = 386;

export type AirState = Placement &
  ({ st: "ground" } | { st: "air"; t: number } | { st: "land"; tau: number } | { st: "run"; u: number });

export type AirTimelineConfig = {
  /** Real ground, and the "virtual" surface the bike leaves along (lip for the jump, gentle drop for the deck). */
  ground: Profile;
  virt: Profile;
  rollRange: [number, number];
  /** Rear-wheel x at the start of the approach and at takeoff. */
  startX: number;
  takeoffX: number;
  /** Takeoff velocity (in/s). */
  v0: Vec;
  /** Where the landing starts; the BB must be past this before it counts as landed. */
  landingX: number;
  /** Earliest time to search for touchdown. */
  searchFrom: number;
  /** Default T0 if the search finds nothing. */
  defaultT0: number;
  /** Front wheel must be past this x to touch down. */
  touchdownX: number;
  /** Air pitch keyframes [time, degrees], given takeoff pitch P0 and nominal flight time T0. Ends at the landing pitch. */
  airKeys: (P0: number, T0: number) => [number, number][];
  landingPitch: number;
  /** Slider breakpoints: ground | air | landing | runout. */
  segments: [number, number, number, number, number];
  runEndX: number;
};

export type AirTimeline = ReturnType<typeof buildAirTimeline>;

/** Projectile physics for the BB path plus keyframed bike rotation, sampled by slider position. */
export function buildAirTimeline(cfg: AirTimelineConfig) {
  const [X0, X1] = cfg.rollRange;
  const centerVirt = rollWheelOver(cfg.virt, X0, X1);
  const centerGround = rollWheelOver(cfg.ground, X0, X1);
  const takeoff = placeRear(cfg.takeoffX, centerVirt);
  const P0 = takeoff.a / DEG;
  const bbAt = (t: number): Vec => ({
    x: takeoff.BBw.x + cfg.v0.x * t,
    y: takeoff.BBw.y + cfg.v0.y * t - 0.5 * GRAVITY * t * t,
  });

  let T0 = cfg.defaultT0;
  for (let t = cfg.searchFrom; t < 3; t += 0.001) {
    const b = bbAt(t);
    if (b.x > cfg.landingX && b.y <= cfg.ground(b.x) + BIKE.bbh + 8) {
      T0 = t;
      break;
    }
  }
  const PL = cfg.landingPitch;
  const keys = cfg.airKeys(P0, T0);
  const airPitch = (t: number) => {
    if (t >= T0) return PL;
    for (let i = 1; i < keys.length; i++) {
      if (t <= keys[i][0]) {
        const u = smooth((t - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]));
        return lerp(keys[i - 1][1], keys[i][1], u);
      }
    }
    return PL;
  };

  let TF = T0;
  for (let t = cfg.searchFrom; t < 3; t += 0.0005) {
    const s = placeFromBB(bbAt(t), airPitch(t) * DEG);
    if (s.Fc.x > cfg.touchdownX && s.Fc.y <= centerGround(s.Fc.x)) {
      TF = t;
      break;
    }
  }
  const touchdown = placeFromBB(bbAt(TF), airPitch(TF) * DEG);
  const TL = 0.12; // landing duration (s)
  const landAt = (tau: number): Placement => {
    const xf = touchdown.Fc.x + cfg.v0.x * 0.95 * tau;
    const target = placeFront(xf, centerGround);
    const a = lerp(PL * DEG, target.a, smooth(tau / TL));
    const Fc = { x: xf, y: centerGround(xf) };
    return {
      Fc,
      a,
      BBw: add(Fc, rot({ x: -FRONT_AXLE.x, y: -FRONT_AXLE.y }, a)),
      Rc: add(Fc, rot({ x: REAR_AXLE.x - FRONT_AXLE.x, y: REAR_AXLE.y - FRONT_AXLE.y }, a)),
    };
  };
  const landed = landAt(TL);
  const run = cfg.runEndX - landed.Fc.x;
  const SEG = cfg.segments;

  const stateAt = (p: number): AirState => {
    if (p <= SEG[1]) return { st: "ground", ...placeRear(lerp(cfg.startX, cfg.takeoffX, p / SEG[1]), centerVirt) };
    if (p <= SEG[2]) {
      const t = (TF * (p - SEG[1])) / (SEG[2] - SEG[1]);
      return { st: "air", t, ...placeFromBB(bbAt(t), airPitch(t) * DEG) };
    }
    if (p <= SEG[3]) {
      const tau = (TL * (p - SEG[2])) / (SEG[3] - SEG[2]);
      return { st: "land", tau, ...landAt(tau) };
    }
    const u = (p - SEG[3]) / (SEG[4] - SEG[3]);
    return { st: "run", u, ...placeFront(landed.Fc.x + u * run, centerGround) };
  };

  return { stateAt, centerGround, TF, TL, segments: SEG };
}

type Phase = [title: string, text: string];
export type Choreography = Moves & { ph: number };

export type AirSceneConfig = {
  timeline: AirTimeline;
  /** Rider choreography per state; `ph` indexes into `phases`. */
  moves: (S: AirState) => Choreography;
  phases: Phase[];
  /** Top edge of the camera (world y) for a given BB position. */
  viewTop: (BBw: Vec) => number;
  /** Ground, feature and shadow, for the visible x range. */
  drawGround: (vx: number, S: AirState) => Shape[];
};

/** 05, 06: generic frame for a ride that leaves the ground. */
export function createAirScene({ timeline, moves, phases, viewTop, drawGround }: AirSceneConfig): Scene {
  const { stateAt, centerGround, segments: SEG } = timeline;
  return {
    slider: RIDE_THROUGH_SLIDER,
    initial: 0,
    labels: { play: "Play", reset: "Back to start" },
    ...rideThrough((p) => (p > SEG[1] && p < SEG[3] ? 120 : 200)),

    frame(prog, mode) {
      const S = stateAt(prog);
      const { BBw, a } = S;
      const pd = a / DEG;
      const m = moves(S);

      let hip: Vec;
      let sh: Vec;
      if (mode === "center") {
        const [h1, s1] = pose(pd, m);
        [hip, sh] = clampHipToRearTire(add(BBw, h1), add(BBw, s1), rearAxleAt(BBw, a));
      } else {
        [hip, sh] = passengerPose(BBw, a, STANDING);
      }
      const r = solveRider(BBw, a, hip, sh, mode);
      const { arm, legFront: lf, legRear: lr, com } = r;

      const vx = BBw.x + 8;
      const top = viewTop(BBw);
      const shapes: Shape[] = [
        ...drawGround(vx, S),
        line({ x: BBw.x, y: -80 }, { x: BBw.x, y: 90 }, 0.3, "ink", { dash: "1.4 1.4", opacity: 0.5 }),
        ...drawBikeAndRider({
          BBw,
          a,
          pedal: r.pedal,
          body: bodyFrom(r),
          colors: {
            legRear: limbColor(lr.pct, "far", 0.97, 0.42),
            legFront: limbColor(lf.pct, "pants", 0.97, 0.42),
            arm: limbColor(arm.pct, "rider", 0.94, 0.25),
          },
          reachGap: arm.pct > 1 ? { from: arm.E, to: r.grip } : undefined,
        }),
        ...drawCenterOfMass(com, BBw.x, "large"),
      ];

      const off = com.x - BBw.x;
      const [heading, phaseText] = phases[m.ph];
      const height =
        S.st === "air" ? Math.max(0, Math.min(S.Rc.y - centerGround(S.Rc.x), S.Fc.y - centerGround(S.Fc.x))) : 0;

      let text = phaseText;
      let tone: Tone = "ok";
      if (mode === "passenger") {
        if (Math.abs(off) < 4) {
          text = "Passenger: locked to the bike in a standing position. Watch what happens to your weight as the bike pitches off the lip and into the landing.";
        } else if (off > 0) {
          text = `Passenger: your center of mass is ${off.toFixed(1)}" ahead of the BB. Landing like this is how you go over the bars.`;
          tone = "bad";
        } else {
          text = `Passenger: your center of mass is ${Math.abs(off).toFixed(1)}" behind the BB. Stiff off the lip, the bike bucks you and you land rear-heavy.`;
          tone = "bad";
        }
      }

      return {
        viewBox: `${(vx - 82).toFixed(2)} ${(-top).toFixed(2)} 168 142`,
        shapes,
        heading,
        coach: { text, tone },
        readouts: [
          {
            label: "Bike pitch",
            value: pitchText(pd),
            detail:
              S.st === "air"
                ? `Airborne, wheels ${Math.round(height)}" above the ground below`
                : S.st === "land"
                  ? "Landing"
                  : "Wheels on the ground",
          },
          armReadout(arm),
          legReadout(lf, lr, airLegDetail(lf.pct, lr.pct)),
          comReadout(off, 4),
        ],
      };
    },
  };
}

export const airLegDetail = (lf: number, lr: number) =>
  lf >= 0.995 || lr >= 0.995
    ? "A leg is locked straight"
    : lr < 0.5
      ? "Knees pulled up, absorbing"
      : lf > 0.97 || lr > 0.97
        ? "Legs extended, standing up"
        : "Knees bent, ready to absorb";

/** Dirt ground fill, top line and tick marks every 2 feet. */
export function drawDirt(profile: Profile, gx0: number, gx1: number, bottom: number, skipTicks?: (x: number) => boolean): Shape[] {
  const pts: Vec[] = [];
  for (let x = gx0; x <= gx1; x += 1) pts.push({ x, y: profile(x) });
  const s: Shape[] = [
    { kind: "polygon", points: [...pts, { x: gx1, y: bottom }, { x: gx0, y: bottom }], fill: "dirt" },
    { kind: "polyline", points: pts, color: "dirtTop", width: 0.9 },
  ];
  for (let x = Math.ceil(gx0 / 24) * 24; x <= gx1; x += 24) {
    if (skipTicks?.(x)) continue;
    const y = profile(x);
    s.push(line({ x, y: y - 0.5 }, { x, y: y - 2.6 }, 0.45, "dirtTop"));
  }
  return s;
}

/** Soft shadow on the ground under the bike while it is airborne. */
export const airShadow = (x: number, groundY: number): Shape => ({
  kind: "ellipse",
  c: { x, y: groundY },
  rx: 22,
  ry: 1.6,
  fill: "ink",
  opacity: 0.12,
});
