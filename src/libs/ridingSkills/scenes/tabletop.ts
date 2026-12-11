import { WHEELBASE } from "../bike";
import { DEG, lerp, smooth, softplus } from "../math";
import { airShadow, buildAirTimeline, createAirScene, drawDirt, type AirState, type Choreography } from "./air";
import type { Scene } from "../scene";

// Feature: dirt tabletop. Kicker face, flat deck, landing slope back below grade (a jump on a hillside).
const LIP = 28 * DEG;
const KH = 26; // kicker height
const KR = KH / (1 - Math.cos(LIP)); // kicker transition radius
const KL = KR * Math.sin(LIP); // kicker length
const TT = 96; // deck length
const KN = KL + TT; // landing knuckle
const LM = Math.tan(25 * DEG);
const LR = 6;
const LG = -22;
const LLEN = (KH - LG) / LM;

const kick = (x: number) => KR - Math.sqrt(Math.max(0, KR * KR - x * x));
const ground = (x: number) =>
  x < 0
    ? 0
    : x <= KL
      ? kick(x)
      : x <= KN - 3 * LR
        ? KH
        : KH - LM * LR * (softplus((x - KN) / LR) - softplus((x - KN - LLEN) / LR));
/** The surface the bike leaves along: the lip keeps going up at 28°. */
const virt = (x: number) => (x < 0 ? 0 : x <= KL ? kick(x) : KH + (x - KL) * Math.tan(LIP));

const PHASES: [string, string][] = [
  ["Approach", "Standing tall and active, pedals level, carrying your speed into the jump."],
  ["Up the face", "Legs push into the transition as you stand up to the jump."],
  ["Front off the lip", "Legs push, arms pull. Pull the bars up and back to keep the front wheel on an upward path."],
  ["Rear off the lip", "Allow the bike to come up. Knees come up toward your chest and the bike levels out under you."],
  ["Angle for the landing", "Let the bike rotate so the nose pitches forward to match the landing slope."],
  ["Front wheel lands", "The front touches the landing slope first. Arms absorb while the rear comes down."],
  ["Rear wheel lands", "The rear touches down. Legs soak up the impact. Your butt gets close to the rear tire but never past it."],
  ["Ride away", "Roll out of the landing, absorb the transition at the bottom, then stand back up tall and active."],
  ["Crouch", "Sink into a crouch before the face so your legs have room to push."],
];

export function createTabletopScene(): Scene {
  const V = 190; // takeoff speed along the lip, in/s
  const timeline = buildAirTimeline({
    ground,
    virt,
    rollRange: [-320, KN + LLEN + 260],
    startX: -260,
    takeoffX: KL,
    v0: { x: V * Math.cos(LIP), y: V * Math.sin(LIP) },
    landingX: KN,
    searchFrom: 0.2,
    defaultT0: 0.6,
    touchdownX: KN,
    airKeys: (P0, T0) => [
      [0, P0],
      [0.08, P0 + 1.5],
      [T0 * 0.42, 0],
      [T0, -29],
    ],
    landingPitch: -29,
    segments: [0, 500, 800, 840, 1000],
    runEndX: KN + LLEN + 150,
  });
  const { TF, TL } = timeline;

  const moves = (S: AirState): Choreography => {
    if (S.st === "ground") {
      const k = S.Fc.x / KL;
      if (k < 0) {
        const c = smooth((S.Fc.x + 80) / 55);
        return { c, ex: 0, ey: -1.5 * c, ea: 0, ph: S.Fc.x < -80 ? 0 : 8 };
      }
      if (S.Rc.x < KL - WHEELBASE * 0.15 && S.Fc.x <= KL) {
        const c = 1 - smooth((k - 0.1) / 0.75);
        return { c, ex: 0, ey: -1.5 * c - 1.4 * smooth((k - 0.35) / 0.65), ea: 0, ph: 1 };
      }
      // Legs push, arms pull
      const q = smooth((S.Fc.x - KL) / (WHEELBASE * 0.6));
      return { c: 0, ex: -1 * q, ey: -1.4 - 1.3 * q, ea: 4 * q, ph: 2 };
    }
    if (S.st === "air") {
      const f = S.t / TF;
      const a1 = smooth(f / 0.35);
      const a2 = smooth((f - 0.55) / 0.45);
      return {
        c: 1,
        ex: lerp(lerp(-1, -1.5, a1), -0.5, a2),
        ey: lerp(lerp(-1, -8, a1), -3, a2),
        ea: lerp(lerp(4, -5, a1), -9, a2),
        ph: f < 0.4 ? 3 : 4,
      };
    }
    if (S.st === "land") {
      const f = S.tau / TL;
      return { c: 1, ex: 0, ey: lerp(-3, -4, smooth(f)), ea: lerp(-9, -4, smooth(f)), ph: f < 0.85 ? 5 : 6 };
    }
    return { c: 1 - smooth(S.u / 0.7), ex: 0, ey: lerp(-4, 0, smooth(S.u / 0.5)), ea: 0, ph: S.u < 0.12 ? 6 : 7 };
  };

  return createAirScene({
    timeline,
    moves,
    phases: PHASES,
    viewTop: (BBw) => Math.max(72, BBw.y + 66),
    drawGround: (vx, S) => [
      ...drawDirt(ground, vx - 90, vx + 90, -80),
      ...(S.st === "air" ? [airShadow(S.BBw.x, ground(S.BBw.x))] : []),
    ],
  });
}
