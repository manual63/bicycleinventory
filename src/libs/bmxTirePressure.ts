import type { BmxRidingStyle, BmxTirePressureInput, BmxWheelSize } from "../types/bmxTirePressure";
import type { WheelPressure } from "../types/tirePressure";

// Tuning constants for the BMX model. Every number here is a starting guess to
// tune from shop experience.
//
// Everything is relative to a reference rider: 180 lb, street, 20" wheels, 2.4" tires → basePsi.
// Ranges this was sanity-checked against (retailer and federation guides):
//   race 80–100 psi on skinny tires, street/park ~40–65 psi, dirt jumps ~40–60 psi.
export const bmxPressureModel = {
  basePsi: 65,
  reference: {
    riderWeight: 180,   // lb
    bikeWeight: 25,     // lb, typical complete BMX; not an input
    tireWidth: 2.4,     // in
  },
  // Pressure scales with the total weight the tires carry (rider + bike).
  // Narrower tires hold less air, so they need proportionally more pressure.
  widthExponent: 1,
  ridingStyleFactor: {
    race: 1.05,   // firm for rolling speed on the gates and straights
    street: 1,    // reference; firm enough to resist pinch flats on drops and ledges
    park: 0.95,   // smooth ramps, a bit more grip
    dirt: 0.85,   // softer for traction and landings, still fast
  } satisfies Record<BmxRidingStyle, number>,
  // Bigger wheels have more air volume; a small reduction.
  wheelSizeFactor: {
    "20": 1,
    "22": 0.98,
    "24": 0.96,
    "26": 0.94,
  } satisfies Record<BmxWheelSize, number>,
  minPsi: 30,
  maxPsi: 110,   // many race/street tires are rated 100–110; some are only 65
} as const;

export type BmxPressureResult = {
  pressure: WheelPressure;
  limitedToRange: boolean;   // true if a value hit minPsi/maxPsi
};

// Pure function: same input, same output, no React.
export const calculateBmxTirePressure = (input: BmxTirePressureInput): BmxPressureResult => {
  const { basePsi, reference, widthExponent, ridingStyleFactor, wheelSizeFactor, minPsi, maxPsi } = bmxPressureModel;

  const weightFactor =
    (input.riderWeight + reference.bikeWeight) / (reference.riderWeight + reference.bikeWeight);
  const shared = basePsi * weightFactor * ridingStyleFactor[input.ridingStyle] * wheelSizeFactor[input.wheelSize];

  const forWidth = (width: number) => shared * (reference.tireWidth / width) ** widthExponent;

  let limitedToRange = false;
  const finish = (psi: number) => {
    const clamped = Math.min(maxPsi, Math.max(minPsi, psi));
    if (clamped !== psi) limitedToRange = true;
    return Math.round(clamped);   // BMX gauges read whole psi
  };

  return {
    pressure: {
      front: finish(forWidth(input.frontTireWidth)),
      rear: finish(forWidth(input.rearTireWidth)),
    },
    limitedToRange,
  };
};
