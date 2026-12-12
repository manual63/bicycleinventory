import { WHEELBASE } from "../bike";
import { lerp, smooth } from "../math";
import type { Scene } from "../scene";
import { buildAirTimeline, createAirScene, type AirState, type Choreography } from "./air";
import { drawDropGround, ground, KX, LLEN, virt } from "./dropFeature";

const PHASES: [string, string][] = [
  ["Approach", "Standing tall and active, pedals level, rolling across the deck."],
  ["", ""],
  [
    "Off the edge",
    "Stand up a little and pull on the bars as the front wheel leaves the deck. The front starts to drop toward the landing, but the pull keeps it gradual. Don’t pop the front up, and don’t let it dive.",
  ],
  ["Push the bars forward", "Once the rear leaves the deck, push the bars forward and let the nose keep dropping toward the landing. Stay fairly tall: you need that room to absorb the impact."],
  ["Angle for the landing", "Let the bike rotate so the nose pitches forward to match the landing slope. Don’t get low yet; save that travel for the landing."],
  ["Front wheel lands", "The front touches the landing first. Arms absorb while the rear comes down."],
  ["Rear wheel lands", "The rear touches down. Legs soak up the impact. Your butt gets close to the rear tire but never past it."],
  ["Ride away", "Roll out the bottom of the landing, then stand back up tall and active."],
  ["Crouch", "Sink into a low crouch before the end of the deck so you have room to move."],
];

/** 06: level deck, gap, 30° downside landing. Front-first landing mid-slope. */
export function createDropScene(): Scene {
  const timeline = buildAirTimeline({
    ground,
    virt,
    rollRange: [-360, KX + LLEN + 300],
    startX: -300,
    takeoffX: 0,
    v0: { x: 130, y: 0 },
    landingX: KX,
    searchFrom: 0.1,
    defaultT0: 0.5,
    touchdownX: KX - 6,
    // The front starts dropping before the rear leaves (~5° nose-down), then rotates to ~34°.
    airKeys: (P0, T0) => [
      [0, P0],
      [T0 * 0.45, P0 - 5],
      [T0, -34],
    ],
    landingPitch: -34,
    segments: [0, 520, 800, 840, 1000],
    runEndX: KX + LLEN + 150,
  });
  const { TF, TL } = timeline;

  const moves = (S: AirState): Choreography => {
    if (S.st === "ground") {
      if (S.Fc.x < -95) return { c: 0, ex: 0, ey: 0, ea: 0, ph: 0 };
      if (S.Fc.x < 0) {
        const c = smooth((S.Fc.x + 95) / 65);
        return { c, ex: 0, ey: -1.5 * c, ea: 0, ph: 8 };
      }
      // Stand up a little and pull as the front leaves the deck
      const q = smooth(S.Fc.x / (WHEELBASE * 0.85));
      return { c: 1 - 0.55 * q, ex: -1 * q, ey: -1.5 * (1 - q), ea: 5 * q, ph: 2 };
    }
    if (S.st === "air") {
      // Push the bars forward but stay fairly tall in the air: save leg travel for the landing (no tuck)
      const f = S.t / TF;
      const g = smooth(f / 0.95);
      return { c: lerp(0.45, 0.6, g), ex: lerp(-1, 6, g), ey: lerp(0, 4, g), ea: lerp(5, -4, g), ph: f < 0.4 ? 3 : 4 };
    }
    if (S.st === "land") {
      const f = S.tau / TL;
      return { c: lerp(0.6, 1, smooth(f)), ex: lerp(6, 0, smooth(f)), ey: lerp(4, -6, smooth(f)), ea: lerp(-4, -6, smooth(f)), ph: f < 0.85 ? 5 : 6 };
    }
    return { c: 1 - smooth(S.u / 0.7), ex: 0, ey: lerp(-6, 0, smooth(S.u / 0.5)), ea: lerp(-6, 0, smooth(S.u / 0.4)), ph: S.u < 0.12 ? 6 : 7 };
  };

  return createAirScene({
    timeline,
    moves,
    phases: PHASES,
    viewTop: (BBw) => BBw.y + 68,
    drawGround: (vx, S) => drawDropGround(vx, S.st === "air" ? S.BBw.x : undefined),
  });
}
