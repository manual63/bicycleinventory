// Working name: "riding style". Rename freely; avoid "discipline", which the page tabs use for MTB/BMX.
export type BmxRidingStyle = "race" | "park" | "street" | "dirt";
export type BmxWheelSize = "20" | "22" | "24" | "26";

export type BmxTirePressureInput = {
  riderWeight: number;      // lb, including gear
  ridingStyle: BmxRidingStyle;
  wheelSize: BmxWheelSize;  // inches
  frontTireWidth: number;   // inches, as printed on the sidewall
  rearTireWidth: number;    // inches
};

export const bmxRidingStyleLabels: Record<BmxRidingStyle, string> = {
  race: "Race track",
  park: "Park",
  street: "Street",
  dirt: "Dirt jumps",
};

export const bmxWheelSizeLabels: Record<BmxWheelSize, string> = {
  "20": "20\"",
  "22": "22\"",
  "24": "24\"",
  "26": "26\"",
};

export const defaultBmxTirePressureInput: BmxTirePressureInput = {
  riderWeight: 180,
  ridingStyle: "street",
  wheelSize: "20",
  frontTireWidth: 2.4,
  rearTireWidth: 2.4,
};
