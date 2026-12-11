import { BIKE, FRONT_AXLE, GRIP, placeRear, REAR_AXLE, rollWheelOver, WHEELBASE, type Placement } from "../bike";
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
import { add, DEG, lerp, rot, smooth, type Vec } from "../math";
import { clampHipToRearTire, passengerPose, pose, rearAxleAt, RIDER_DEFAULTS, solveRider, STANDING, yankToBars } from "../rider";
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
import { line, type Shape } from "../shapes";
import { airLegDetail, type Choreography } from "./air";
import { drawDropGround, ground, KX, land, LLEN } from "./dropFeature";

type WrongState = Placement & ({ st: "ground" } | { st: "dive"; k: number } | { st: "crash"; u: number });

const PHASES: [string, string][] = [
  ["Approach", "Standing tall and active, pedals level, rolling across the deck. Same as the right way so far."],
  [
    "Getting back too early",
    "The mistake: dropping low and shoving your butt behind the seat before the end of the deck. Your arms are already almost straight.",
  ],
  [
    "Front wheel dives",
    "No stand-up and no pull at the edge, so the front wheel drops straight into the gap. With no room left in your arms, the bars yank you forward.",
  ],
  ["Catapulted", "The front wheel slams into the landing and the bike flips, launching you over the bars."],
  ["Over the bars", "You fly over the front while the bike cartwheels behind you."],
  [
    "The lesson",
    "Getting back early killed your reach, and skipping the stand-up and pull let the front dive. Stay centered, stand up a little and pull at the edge so the bike leaves level. Compare with the drop done right.",
  ],
];

const LYING_DOWN: BodyOffsets = {
  H: [0, 3],
  S: [19, 3.4],
  HD: [24, 4],
  LFJ: [-14, 4.2],
  LFE: [-28, 2.6],
  LRJ: [-13, 3.2],
  LRE: [-27, 2.2],
  AJ: [15, 2.6],
  AE: [27, 2.2],
  CM: [5, 3.5],
  FF0: [-29.5, 1.4],
  FF1: [-28, 5],
  FR0: [-28.5, 1.2],
  FR1: [-27, 4.6],
};

/** Hips shoved behind the saddle: the wrong-way pose the rider blends into. */
const BACK = { x: -18, y: 21, ang: 45 };

/** 08: hips back too early, the front dives into the gap, the bike flips. Cartoon crash, not physics. */
export function createWrongWayDropScene(): Scene {
  const SEG = [0, 560, 700, 1000] as const;
  const DIVE = -44;
  const centerFlat = rollWheelOver(() => 0, -360, KX + LLEN + 300);

  const diveAt = (k: number): Placement => {
    const Rc = { x: lerp(-WHEELBASE + 2, 0, k), y: BIKE.R };
    const a = DIVE * DEG * smooth(k);
    const BBw = add(Rc, rot({ x: -REAR_AXLE.x, y: -REAR_AXLE.y }, a));
    return { Rc, a, BBw, Fc: add(BBw, rot(FRONT_AXLE, a)) };
  };
  const diveEnd = diveAt(1);

  // Where the upside-down bike comes to rest: lowest BB height where no wheel/bar point is below ground.
  const outline: Vec[] = [];
  for (let i = 0; i < 16; i++) {
    const t = (i * Math.PI) / 8;
    outline.push(
      { x: REAR_AXLE.x + BIKE.R * Math.cos(t), y: REAR_AXLE.y + BIKE.R * Math.sin(t) },
      { x: FRONT_AXLE.x + BIKE.R * Math.cos(t), y: FRONT_AXLE.y + BIKE.R * Math.sin(t) },
    );
  }
  outline.push({ x: -10, y: 20.2 }, { x: 0, y: 20.5 }, { x: GRIP.x, y: GRIP.y + 0.5 }, { x: GRIP.x - 1, y: GRIP.y + 1 });
  const restBB = (a: number, x: number): Vec => {
    let y = -1e9;
    for (const q of outline) {
      const r = rot(q, a);
      y = Math.max(y, ground(x + r.x) - r.y);
    }
    return { x, y: y + 0.6 };
  };
  const flipAngle = (-30 - 180) * DEG;
  const bikeRest = restBB(flipAngle, KX + 40);

  const stateAt = (p: number): WrongState => {
    if (p <= SEG[1]) return { st: "ground", ...placeRear(lerp(-300, -WHEELBASE + 2, p / SEG[1]), centerFlat) };
    if (p <= SEG[2]) {
      const k = (p - SEG[1]) / (SEG[2] - SEG[1]);
      return { st: "dive", k, ...diveAt(k) };
    }
    const u = (p - SEG[2]) / (SEG[3] - SEG[2]);
    const q = smooth(u / 0.8);
    const a = lerp(diveEnd.a, flipAngle, smooth(u / 0.75));
    const BBw = {
      x: lerp(diveEnd.BBw.x, bikeRest.x, q),
      y: lerp(diveEnd.BBw.y, bikeRest.y, q) + 16 * Math.sin(Math.PI * Math.min(1, u / 0.8)),
    };
    return { st: "crash", u, a, BBw, Rc: add(BBw, rot(REAR_AXLE, a)), Fc: add(BBw, rot(FRONT_AXLE, a)) };
  };

  const moves = (S: WrongState): Choreography & { bk: number } => {
    if (S.st === "ground") {
      if (S.Fc.x < -110) return { c: 0, ex: 0, ey: 0, ea: 0, bk: 0, ph: 0 };
      const k = smooth((S.Fc.x + 110) / 70);
      return { c: k, ex: 0, ey: -1.5 * k, ea: 0, bk: k, ph: 1 };
    }
    if (S.st === "dive") return { c: 1, ex: 0, ey: -1.5, ea: 0, bk: 1, ph: 2 };
    return { c: 1, ex: 0, ey: -1.5, ea: 0, bk: 1, ph: S.u < 0.2 ? 3 : S.u < 0.85 ? 4 : 5 };
  };

  return {
    slider: RIDE_THROUGH_SLIDER,
    initial: 0,
    labels: { play: "Play", reset: "Back to start" },
    // The prototype's play loop referenced an undefined SEG; slow down for the dive and crash like the other air pages.
    ...rideThrough((p) => (p > SEG[1] ? 120 : 200)),

    frame(prog, mode) {
      const S0 = stateAt(prog);
      const crashing = S0.st === "crash";
      // The rider pose freezes at the end of the dive; the crash animates it separately.
      const S = crashing ? stateAt(SEG[2]) : S0;
      const { BBw, a } = S;
      const pd = a / DEG;
      const m = moves(S0);

      let hip: Vec;
      let sh: Vec;
      if (mode === "center") {
        const [h1, s1] = pose(pd, m);
        let hp = h1;
        let sp = s1;
        if (m.bk > 0) {
          const ta = lerp(Math.atan2(s1.y - h1.y, s1.x - h1.x), BACK.ang * DEG, m.bk);
          hp = { x: lerp(h1.x, BACK.x, m.bk), y: lerp(h1.y, BACK.y, m.bk) };
          sp = { x: hp.x + RIDER_DEFAULTS.torso * Math.cos(ta), y: hp.y + RIDER_DEFAULTS.torso * Math.sin(ta) };
        }
        [hip, sh] = clampHipToRearTire(add(BBw, hp), add(BBw, sp), rearAxleAt(BBw, a));
      } else {
        [hip, sh] = passengerPose(BBw, a, STANDING);
      }
      let yank = 0;
      if (mode === "center") ({ hip, sh, yank } = yankToBars(hip, sh, add(BBw, rot(GRIP, a)), BBw, 1.5));

      const r = solveRider(BBw, a, hip, sh, mode);
      const { arm, legFront: lf, legRear: lr, com } = r;

      let body: Body = bodyFrom(r);
      let settle = 0;
      const u = S0.st === "crash" ? S0.u : -1;
      if (u >= 0) {
        const c0 = com;
        const spin = -140 * smooth(u / 0.6) * DEG;
        const X = KX + 78;
        const nx = lerp(c0.x, X, smooth(u / 0.75));
        const ny = lerp(c0.y, land(nx) + 8, smooth(u / 0.65)) + 20 * Math.sin(Math.PI * Math.min(1, u / 0.65));
        body = mapBody(body, (q) => add({ x: nx, y: ny }, rot({ x: q.x - c0.x, y: q.y - c0.y }, spin)));
        settle = smooth((u - 0.55) / 0.35);
        body = blendBody(body, placeBody(LYING_DOWN, (dx, dy) => ({ x: X + dx, y: ground(X + dx) + dy })), settle);
      }

      const BB2 = S0.BBw;
      const vx = (crashing ? lerp(BB2.x, body.CM.x, 0.5 + 0.3 * settle) : BB2.x) + 8;
      const top = crashing ? Math.max(BB2.y, body.CM.y) + 60 : BB2.y + 68;

      const shapes: Shape[] = [...drawDropGround(vx)];
      if (!crashing) shapes.push(line({ x: BB2.x, y: -80 }, { x: BB2.x, y: 90 }, 0.3, "ink", { dash: "1.4 1.4", opacity: 0.5 }));
      shapes.push(
        ...drawBikeAndRider({
          BBw: BB2,
          a: S0.a,
          pedal: crashing ? (q) => add(BB2, rot(q, S0.a)) : r.pedal,
          body,
          colors: crashing
            ? { legRear: "far", legFront: "pants", arm: "rider" }
            : {
                legRear: limbColor(lr.pct, "far", 0.97, 0.42),
                legFront: limbColor(lf.pct, "pants", 0.97, 0.42),
                arm: limbColor(arm.pct, "rider", 0.94, 0.25),
              },
          reachGap: arm.pct > 1 && !crashing ? { from: body.AE, to: r.grip } : undefined,
        }),
      );
      const off = com.x - BBw.x;
      if (!crashing) shapes.push(...drawCenterOfMass(com, BBw.x, "large"));

      const [heading, phaseText] = PHASES[m.ph];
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
      if (mode === "center") {
        if (m.ph === 1 && arm.pct > 0.9) tone = "warn";
        if (yank > 0.3) {
          text = `Arms locked out and the bars have pulled you ${yank.toFixed(0)}" forward. ${phaseText}`;
          tone = "bad";
        }
      }

      let readouts: Readout[] = [
        { label: "Bike pitch", value: pitchText(pd), detail: S0.st === "dive" ? "Front wheel falling into the gap" : "Wheels on the ground" },
        armReadout(arm),
        legReadout(lf, lr, airLegDetail(lf.pct, lr.pct)),
        comReadout(off, 4),
      ];
      if (crashing) {
        text = phaseText;
        tone = "bad";
        if (u > 0.2) readouts = crashedReadouts(readouts);
      }

      return {
        viewBox: `${(vx - 82).toFixed(2)} ${(-top).toFixed(2)} 168 142`,
        shapes,
        heading,
        coach: { text, tone },
        readouts,
      };
    },
  };
}
