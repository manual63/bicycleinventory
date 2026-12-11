import { BIKE, GRIP, placeRear, rollWheelOver, type Placement } from "../bike";
import {
  blendBody,
  bodyFrom,
  drawBikeAndRider,
  drawCenterOfMass,
  limbColor,
  mapBody,
  placeBody,
  type Body,
  type BodyOffsets,
} from "../draw";
import { add, DEG, lerp, rot, rotAround, smooth, softplus, type Vec } from "../math";
import {
  clampHipToRearTire,
  passengerPose,
  pose,
  rearAxleAt,
  RIDER_DEFAULTS,
  solveRider,
  STANDING,
  yankToBars,
  type RiderTuning,
} from "../rider";
import {
  armReadout,
  comReadout,
  crashedReadouts,
  legReadout,
  pitchText,
  RIDE_THROUGH_SLIDER,
  rideThrough,
  type Readout,
  type Scene,
  type Tone,
} from "../scene";
import { line, polygon, polyline, sampleProfile, type Shape } from "../shapes";

/** A rounded rock `H` tall and `2w` long, centered at x = 0. */
type RockFeature = { kind: "rock"; H: number; w: number };
/** Flat ground that rolls into a slope of gradient `m` at x = 0 and runs out at x = `b`. `r` rounds the corners. */
type SlopeFeature = { kind: "slope"; m: number; r: number; b: number };

export type TerrainConfig = (RockFeature | SlopeFeature) & {
  /** Rear-wheel x at the start and end of the slider. */
  x0: number;
  x1: number;
  /** Slider units per second when playing. */
  speed: number;
  /** Per-scene overrides of the rider tuning values. */
  rd?: Partial<RiderTuning>;
  /** Coaching line when the arms lock out. */
  maxMsg?: string;
  /** Hands stay on the bars by pulling the rider forward (rule 4). */
  yank?: boolean;
  /** Wrong-way variant: hips shoved back to this pose before the edge. */
  wrongWay?: { backX: number; backY: number; backAng: number };
  /** Cartoon crash over the last 35% of the slider. */
  crash?: boolean;
};

type Phase = [title: string, text: string];

const groundFor = (sc: TerrainConfig) => (x: number) => {
  if (sc.kind === "rock") {
    const u = x / sc.w;
    return Math.abs(u) < 1 ? sc.H * Math.cos((u * Math.PI) / 2) ** 2 : 0;
  }
  return -sc.m * sc.r * (softplus(x / sc.r) - softplus((x - sc.b) / sc.r));
};

/** How low the rider is (0 tall, 1 low attack) based on where the wheels are. */
function crouchAt(sc: TerrainConfig, Rc: Vec, Fc: Vec) {
  if (sc.kind === "rock") {
    const cin = smooth((Fc.x - (-sc.w - 6)) / (sc.w * 0.85));
    const cout = 1 - smooth((Rc.x - sc.w * 0.3) / (sc.w * 0.7 + 16));
    return Math.min(cin, cout);
  }
  const cin = smooth((Fc.x - -46) / 34);
  const cout = 1 - smooth((Rc.x - (sc.b + 4)) / 42);
  return Math.min(cin, cout);
}

function phaseAt(sc: TerrainConfig, Rc: Vec, Fc: Vec, pd: number): Phase {
  if (sc.wrongWay) {
    if (Fc.x < -95) return ["Approach", "Standing tall and active on flat ground, pedals level."];
    if (Fc.x < 2)
      return ["Getting back too early", "The mistake: butt behind the seat and over the rear wheel before the edge. Your arms are already almost straight."];
    if (Rc.x < 6)
      return ["Front wheel drops in", "The bike pitches forward, but your arms have no room left to extend. The bars start pulling you forward."];
    return [
      "Yanked over the front",
      "Arms locked, the bike drags your whole body forward and down. Your weight ends up ahead of the BB, which is how riders go over the bars.",
    ];
  }
  if (sc.kind === "rock") {
    if (Fc.x < -sc.w - 6) return ["Approach", "Standing up, active and loose, pedals level as you roll in. Not in a deep crouch yet."];
    if (Fc.x < 0 && Rc.x < -sc.w)
      return ["Front wheel climbing", "The bike pitches back. Let the bars come up into you, arms bend first, then start sinking your hips."];
    if (pd <= -5)
      return ["Front wheel dropping", "The nose drops down the back side. Arms extend and push the bike down, rear knee bends so the back end can come up."];
    if (Rc.x < -sc.w * 0.2) return ["Cresting", "Low and centered over the BB as the bike levels out on top. This is the low attack position."];
    if (Rc.x < sc.w + 4) return ["Rear wheel over", "Let the rear come up under you with bent knees, then follow it down."];
    return ["Ride away", "Back to standing tall and active, ready for the next thing."];
  }
  if (Fc.x < -46) return ["Approach", "Standing up, active and loose on flat ground, pedals level."];
  if (Fc.x < 2) return ["Get low before the drop", "Sink into the low attack position before the front wheel tips over the edge."];
  if (Rc.x < 6)
    return ["Front wheel drops in", "Arms extend to push the front down the slope while your hips stay over the BB. Rear knee bends as the back end rises."];
  if (Rc.x < sc.b - 6) return ["On the slope", "Low and centered. Arms long, rear knee bent, weight through the feet."];
  if (Rc.x < sc.b + 46) return ["Runout", "The front levels out first. Let the arms bend and stand back up as the bike comes level."];
  return ["Ride away", "Back to standing tall and active."];
}

const CRASH_PHASES: Phase[] = [
  ["Going over the bars", "The rear wheel lifts as the bike pivots on the front tire. Your weight is already past the bars with nowhere to go."],
  ["Over the bars", "You get thrown over the front while the bike endos behind you."],
  [
    "The lesson",
    "Getting back early left no room in your arms. Stay centered until the bike pitches, then let your arms extend. Compare with the very steep roll-in.",
  ],
];

/** 02, 03, 04, 07: roll a bike over a terrain profile. Pages differ only in the config. */
export function createTerrainScene(sc: TerrainConfig): Scene {
  const rd: RiderTuning = { ...RIDER_DEFAULTS, ...sc.rd };
  const ground = groundFor(sc);
  const centerY = rollWheelOver(ground, sc.x0 - 80, sc.x1 + 140);
  const crashStart = sc.crash ? 650 : 1000;
  const backAt = (Fc: Vec) => smooth((Fc.x + 95) / 45);

  /** Bike placement; during a crash (u >= 0) it endos around the front tire's contact patch. */
  const bikeAt = (prog: number, u: number): Placement => {
    const st = placeRear(sc.x0 + ((sc.x1 - sc.x0) * Math.min(prog, crashStart)) / crashStart, centerY);
    if (u < 0) return st;
    const endo = (u < 0.5 ? 52 * smooth(u / 0.4) : 52 * (1 - smooth((u - 0.5) / 0.4))) * DEG;
    const pivot = { x: st.Fc.x + BIKE.R * Math.sin(st.a), y: st.Fc.y - BIKE.R * Math.cos(st.a) };
    const rr = (q: Vec) => rotAround(q, pivot, -endo);
    return { Rc: rr(st.Rc), Fc: rr(st.Fc), a: st.a - endo, BBw: rr(st.BBw) };
  };

  return {
    slider: RIDE_THROUGH_SLIDER,
    initial: 0,
    labels: { play: "Play", reset: "Back to start" },
    ...rideThrough(() => sc.speed),

    frame(prog, mode) {
      const u = sc.crash && prog > crashStart ? (prog - crashStart) / (1000 - crashStart) : -1;
      const crashed = u > 0.2; // rider has left the bike
      const drawn = bikeAt(prog, u);
      const { Rc, Fc, a, BBw } = crashed ? bikeAt(prog, 0.2) : drawn;
      const pd = a / DEG;
      const c = crouchAt(sc, Rc, Fc);
      const P = (p: Vec) => add(BBw, rot(p, a));

      let hip: Vec;
      let sh: Vec;
      if (mode === "center") {
        const [h1, s1] = pose(pd, { ...STANDING, c }, rd);
        let hp = h1;
        let sp = s1;
        if (sc.wrongWay) {
          const { backX, backY, backAng } = sc.wrongWay;
          const bk = backAt(Fc);
          const ta = lerp(Math.atan2(s1.y - h1.y, s1.x - h1.x), backAng * DEG, bk);
          hp = { x: lerp(h1.x, backX, bk), y: lerp(h1.y, backY, bk) };
          sp = { x: hp.x + rd.torso * Math.cos(ta), y: hp.y + rd.torso * Math.sin(ta) };
        }
        [hip, sh] = clampHipToRearTire(add(BBw, hp), add(BBw, sp), rearAxleAt(BBw, a));
      } else {
        [hip, sh] = passengerPose(BBw, a, STANDING, rd);
      }

      let yank = 0;
      if (mode === "center" && sc.yank) ({ hip, sh, yank } = yankToBars(hip, sh, P(GRIP), BBw, 1.4, rd));

      const r = solveRider(BBw, a, hip, sh, mode, rd);
      const { arm, legFront: lf, legRear: lr, com } = r;
      let body: Body = bodyFrom(r);

      // Cartoon crash: tumble around the CoM, then settle face-down on the ground.
      let settle = 0;
      if (crashed) {
        const t = (u - 0.2) / 0.8;
        const c0 = com;
        const spin = -120 * smooth(t / 0.6) * DEG;
        const nx = c0.x + 44 * smooth(t / 0.8);
        const ny = lerp(c0.y, ground(nx) + 8, smooth(t / 0.6)) + 10 * Math.sin(Math.PI * Math.min(1, t / 0.6));
        body = mapBody(body, (q) => add({ x: nx, y: ny }, rot({ x: q.x - c0.x, y: q.y - c0.y }, spin)));
        settle = smooth((t - 0.5) / 0.4);
        const X = c0.x + 44;
        const gy = ground(X);
        const G = (dx: number, dy: number) => ({ x: X + dx, y: Math.max(ground(X + dx), gy) + dy });
        body = blendBody(body, placeBody(LYING_DOWN, G), settle);
      }

      const drawP = (p: Vec) => add(drawn.BBw, rot(p, drawn.a));
      const vx = (crashed ? lerp((drawn.BBw.x + body.CM.x) / 2, body.CM.x - 4, settle) : drawn.BBw.x) + 6;
      const vy = crashed ? Math.min((drawn.BBw.y + body.CM.y) / 2 + 10, ground(vx) + 30) : drawn.BBw.y + 10;

      const shapes: Shape[] = [];
      const gx0 = vx - 60;
      const gx1 = vx + 60;
      const pts = sampleProfile(ground, gx0, gx1);
      shapes.push(polygon([...pts, { x: gx1, y: vy - 120 }, { x: gx0, y: vy - 120 }], "dirt"));
      if (sc.kind === "rock") {
        const rp = sampleProfile(ground, -sc.w, sc.w);
        shapes.push(polygon([...rp, { x: sc.w, y: 0 }, { x: -sc.w, y: 0 }], "stone"), polyline(rp, "stoneTop", 0.7));
        shapes.push(
          line({ x: -sc.w * 0.35, y: sc.H * 0.45 }, { x: -sc.w * 0.1, y: sc.H * 0.2 }, 0.3, "stoneTop"),
          line({ x: sc.w * 0.2, y: sc.H * 0.55 }, { x: sc.w * 0.45, y: sc.H * 0.25 }, 0.3, "stoneTop"),
        );
      }
      shapes.push(polyline(pts, "dirtTop", 0.7));
      for (let x = Math.ceil(gx0 / 24) * 24; x <= gx1; x += 24) {
        if (sc.kind === "rock" && Math.abs(x) < sc.w) continue;
        const y = ground(x);
        shapes.push(line({ x, y: y - 0.4 }, { x, y: y - 2.2 }, 0.35, "dirtTop"));
      }
      if (u < 0) shapes.push(line({ x: drawn.BBw.x, y: vy - 40 }, { x: drawn.BBw.x, y: vy + 50 }, 0.25, "ink", { dash: "1.2 1.2", opacity: 0.55 }));

      shapes.push(
        ...drawBikeAndRider({
          BBw: drawn.BBw,
          a: drawn.a,
          pedal: crashed ? drawP : r.pedal,
          body,
          colors: crashed
            ? { legRear: "far", legFront: "pants", arm: "rider" }
            : {
                legRear: limbColor(lr.pct, "far", 0.97, 0.5),
                legFront: limbColor(lf.pct, "pants", 0.97, 0.5),
                arm: limbColor(arm.pct, "rider", 0.94, 0.25),
              },
          reachGap: arm.pct > 1 && u < 0 ? { from: body.AE, to: r.grip } : undefined,
        }),
      );
      const off = com.x - BBw.x;
      if (u < 0) shapes.push(...drawCenterOfMass(com, BBw.x, "small"));

      // Readouts and coaching
      let [heading, text] = phaseAt(sc, Rc, Fc, pd);
      let tone: Tone = "ok";
      let readouts: Readout[] = [
        {
          label: "Bike pitch",
          value: pitchText(pd),
          detail:
            mode === "center"
              ? c > 0.85
                ? "Rider in the low attack position"
                : c > 0.15
                  ? "Rider sinking into or rising out of the crouch"
                  : "Rider standing tall and active"
              : "Rider locked to the bike",
        },
        armReadout(arm),
        legReadout(
          lf,
          lr,
          lf.pct >= 0.995 || lr.pct >= 0.995
            ? "A leg is locked straight"
            : lr.pct < 0.5
              ? "Rear knee deeply bent"
              : lf.pct > 0.97 || lr.pct > 0.97
                ? "A leg is nearly straight"
                : "Knees bent, ready to absorb",
        ),
        comReadout(off, 4),
      ];

      if (mode === "passenger") {
        if (Math.abs(off) < 4) {
          text = "Passenger: locked to the bike in a standing position. Fine on flat ground, but watch what happens when the bike pitches.";
        } else if (off > 0) {
          text = `Passenger: your center of mass has swung ${off.toFixed(1)}" ahead of the BB. This is how riders get pitched over the bars.`;
          tone = "bad";
        } else {
          text = `Passenger: your center of mass has swung ${Math.abs(off).toFixed(1)}" behind the BB. This is how you lose the front end or loop out.`;
          tone = "bad";
        }
      } else if (sc.wrongWay) {
        if (yank > 0.3) {
          text = `Arms locked out and the bars have pulled you ${yank.toFixed(0)}" forward. ${text}`;
          tone = "bad";
        } else if (arm.pct > 0.9 && backAt(Fc) > 0.5) {
          tone = "warn";
        }
      } else if (arm.pct >= 0.995) {
        text = sc.maxMsg ?? "Arms are maxed out here. On anything steeper, drop the hips and slide back a little to keep reach in your arms.";
        tone = "bad";
      }

      if (u >= 0) {
        [heading, text] = CRASH_PHASES[u < 0.2 ? 0 : u < 0.85 ? 1 : 2];
        tone = "bad";
        if (crashed) readouts = crashedReadouts(readouts);
      }

      return {
        viewBox: `${(vx - 50).toFixed(2)} ${(-(vy + 48)).toFixed(2)} 100 86`,
        shapes,
        heading,
        coach: { text, tone },
        readouts,
      };
    },
  };
}

/** Face-down resting pose after the crash, relative to where the rider lands. */
const LYING_DOWN: BodyOffsets = {
  H: [0, 3],
  S: [21, 3.4],
  HD: [26.5, 4],
  LFJ: [-15, 4.2],
  LFE: [-30, 2.6],
  LRJ: [-14, 3.2],
  LRE: [-29, 2.2],
  AJ: [17, 2.6],
  AE: [29, 2.2],
  CM: [5, 3.5],
  FF0: [-31.5, 1.4],
  FF1: [-30, 5],
  FR0: [-30.5, 1.2],
  FR1: [-29, 4.6],
};
