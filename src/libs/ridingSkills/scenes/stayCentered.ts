import { AXLE_Y, BIKE } from "../bike";
import { bodyFrom, drawBikeAndRider, drawCenterOfMass, limbColor } from "../draw";
import { DEG, ORIGIN, rot, type Vec } from "../math";
import { clampHipToRearTire, CROUCHED, passengerPose, pose, rearAxleAt, solveRider } from "../rider";
import { armReadout, comReadout, legReadout, type Scene, type Tone } from "../scene";
import { line, polygon, type Shape } from "../shapes";

/** 01: the bike pivots around the BB while the rider stays centered. Slider = pitch in degrees. */
export const createStayCenteredScene = (): Scene => ({
  slider: { min: -25, max: 25, step: 0.5, startLabel: "Nose down", endLabel: "Nose up", ariaLabel: "Bike pitch in degrees" },
  initial: 0,
  labels: { play: "Play roll-through", reset: "Level" },
  playFrom: () => 0,
  playStep: ({ elapsed }) => ({ value: Math.round(-20 * Math.sin(elapsed * 1.1) * 2) / 2, done: false }),

  frame(pitch, mode) {
    const a = pitch * DEG;
    const P = (p: Vec) => rot(p, a);

    let [hip, sh] = mode === "center" ? pose(pitch, CROUCHED) : passengerPose(ORIGIN, a, CROUCHED);
    if (mode === "center") [hip, sh] = clampHipToRearTire(hip, sh, rearAxleAt(ORIGIN, a));
    const r = solveRider(ORIGIN, a, hip, sh, mode);
    const { arm, legFront: lf, legRear: lr, com } = r;

    const gy = AXLE_Y - BIKE.R;
    const shapes: Shape[] = [
      polygon([P({ x: -120, y: gy }), P({ x: 140, y: gy }), P({ x: 140, y: gy - 90 }), P({ x: -120, y: gy - 90 })], "dirt"),
      line(P({ x: -120, y: gy }), P({ x: 140, y: gy }), 0.7, "dirtTop"),
      line({ x: 0, y: -30 }, { x: 0, y: 54 }, 0.25, "ink", { dash: "1.2 1.2", opacity: 0.55 }),
      ...drawBikeAndRider({
        BBw: ORIGIN,
        a,
        pedal: r.pedal,
        body: bodyFrom(r),
        colors: {
          legRear: limbColor(lr.pct, "far", 0.97, 0.5),
          legFront: limbColor(lf.pct, "pants", 0.97, 0.5),
          arm: limbColor(arm.pct, "rider", 0.94, 0.25),
        },
        reachGap: arm.pct > 1 ? { from: arm.E, to: r.grip } : undefined,
      }),
      ...drawCenterOfMass(com, 0, "small"),
    ];

    const off = com.x;
    const legDetail =
      lf.pct >= 0.995 || lr.pct >= 0.995
        ? "A leg is locked straight"
        : lf.pct > 0.96 || lr.pct > 0.96
          ? "A leg is nearly straight"
          : lr.pct < 0.5
            ? "Rear knee deeply bent"
            : "Knees bent, ready to absorb";

    let text: string;
    let tone: Tone = "ok";
    if (mode === "passenger") {
      if (Math.abs(off) < 2) {
        text = "Passenger: locked to the bike. On flat ground it looks fine, but your weight rotates with the bike. Try pitching it.";
      } else if (off > 0) {
        text = `Passenger: your center of mass has swung ${off.toFixed(1)}" ahead of the BB. This is how riders get pitched over the bars on steep roll-ins.`;
        tone = "bad";
      } else {
        text = `Passenger: your center of mass has swung ${Math.abs(off).toFixed(1)}" behind the BB. This is how you loop out or lose the front end on ledges and log piles.`;
        tone = "bad";
      }
    } else if (arm.pct >= 0.995) {
      text = "Arms are maxed out. On anything this steep, drop your hips and slide back a little so you keep some reach in your arms.";
      tone = "bad";
    } else if (arm.pct > 0.94) {
      text = "Arms nearly straight. You are almost out of reach, so there is little left to push the bike into the transition.";
      tone = "warn";
    } else if (arm.pct < 0.25) {
      text = "Arms folded up as the front rises. Push the bars forward and let your legs extend to stay centered.";
      tone = "warn";
    } else if (pitch < -2) {
      text = "Nose down: arms extend and the rear knee bends while your hips stay over the BB. The bike rotates under you.";
    } else if (pitch > 2) {
      text = "Nose up: arms bend and legs extend, letting the front come up without pulling you backward.";
    } else {
      text = "Centered: hips stay over the bottom bracket while arms and legs absorb the bike’s rotation.";
    }

    return {
      viewBox: "-40 -60 92 88",
      shapes,
      heading: pitch === 0 ? "0° level" : `${Math.abs(pitch).toFixed(1)}° ${pitch < 0 ? "nose down" : "nose up"}`,
      coach: { text, tone },
      readouts: [armReadout(arm), legReadout(lf, lr, legDetail), comReadout(off, 2)],
    };
  },
});
