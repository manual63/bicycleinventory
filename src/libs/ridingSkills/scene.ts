import type { Limb, RiderMode } from "./rider";
import type { Shape } from "./shapes";

export type Tone = "ok" | "warn" | "bad";

export type Readout = { label: string; value: string; detail: string };

/** Everything the diagram shows for one slider value. Pure data: no DOM, no React. */
export type Frame = {
  viewBox: string;
  shapes: Shape[];
  /** Big line above the slider: the phase name, or the pitch on the pitch page. */
  heading: string;
  coach: { text: string; tone: Tone };
  readouts: Readout[];
};

export type PlayStep = (state: { value: number; dt: number; elapsed: number }) => { value: number; done: boolean };

export type Scene = {
  slider: { min: number; max: number; step: number; startLabel: string; endLabel: string; ariaLabel: string };
  /** Slider value on load and on reset. */
  initial: number;
  labels: { play: string; reset: string };
  /** Value to start from when Play is pressed (for example, rewind if already at the end). */
  playFrom: (value: number) => number;
  playStep: PlayStep;
  frame: (value: number, mode: RiderMode) => Frame;
};

// ---- Readout text shared by every page ----

export const pctText = (p: number) => `${Math.round(Math.min(p, 1) * 100)}%`;

export const armReadout = (arm: Limb): Readout => ({
  label: "Arms",
  value: `${pctText(arm.pct)} extended`,
  detail:
    arm.pct >= 0.995
      ? "Locked out, no reach left"
      : arm.pct > 0.94
        ? "Near lockout"
        : arm.pct < 0.25
          ? "Folded up, little room left"
          : "Room to move both ways",
});

export const legReadout = (front: Limb, rear: Limb, detail: string): Readout => ({
  label: "Legs (front / rear)",
  value: `${pctText(front.pct)} / ${pctText(rear.pct)}`,
  detail,
});

/** `balanced` is how far (inches) the CoM can drift before it reads as shifting toward a wheel. */
export const comReadout = (off: number, balanced: number): Readout => ({
  label: "Center of mass vs BB",
  value: Math.abs(off) < 1.5 ? "Over the BB" : `${Math.abs(off).toFixed(1)}" ${off > 0 ? "ahead" : "behind"}`,
  detail:
    Math.abs(off) < balanced
      ? "Balanced between the wheels"
      : off > 0
        ? "Weight shifting toward the front wheel"
        : "Weight shifting toward the rear wheel",
});

export const pitchText = (pd: number) =>
  Math.abs(pd) < 0.5 ? "Level" : `${Math.abs(pd).toFixed(0)}° ${pd < 0 ? "nose down" : "nose up"}`;

/** Stats blanked out once the rider has left the bike. */
export const crashedReadouts = (readouts: Readout[]): Readout[] =>
  readouts.map((r) => ({ ...r, value: "–", detail: r.label === "Bike pitch" ? "Crashed" : "Off the bike" }));

/** Standard "ride through once" playback: advance at `speed(value)` units/sec until 1000. */
export const rideThrough = (speed: (value: number) => number): Pick<Scene, "playFrom" | "playStep"> => ({
  playFrom: (v) => (v >= 1000 ? 0 : v),
  playStep: ({ value, dt }) => {
    const next = value + dt * speed(value);
    return next >= 1000 ? { value: 1000, done: true } : { value: next, done: false };
  },
});

export const RIDE_THROUGH_SLIDER: Scene["slider"] = {
  min: 0,
  max: 1000,
  step: 1,
  startLabel: "Start",
  endLabel: "Finish",
  ariaLabel: "Ride through the feature",
};
