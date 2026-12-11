import type { Theme } from "@mui/material/styles";
import type { Paint } from "../../libs/ridingSkills/shapes";
import type { Tone } from "../../libs/ridingSkills/scene";

/** [light, dark] pairs from the prototypes. `panel` and `bg` come from the MUI theme instead. */
const PAIRS: Record<Exclude<Paint, "panel" | "bg">, readonly [string, string]> = {
  ink: ["#191c1a", "#e9ece8"],
  dirt: ["#b38d68", "#5e4735"],
  dirtTop: ["#7d5b3d", "#a5805c"],
  stone: ["#9c9a93", "#6c6b66"],
  stoneTop: ["#6f6d66", "#a19f97"],
  wood: ["#d2ab78", "#7d6040"],
  woodTop: ["#8a6436", "#c9a271"],
  frame: ["#f26a1b", "#f26a1b"],
  rider: ["#2346a0", "#7593f2"],
  pants: ["#2c3038", "#a3abba"],
  far: ["#8e96a6", "#4c5566"],
  tire: ["#1c1e1e", "#d4d8d3"],
  spoke: ["#9aa09c", "#5f6662"],
  warn: ["#e09a00", "#e09a00"],
  bad: ["#d6372a", "#d6372a"],
  ok: ["#1f9d6b", "#1f9d6b"],
};

const vars = (scheme: 0 | 1) =>
  Object.fromEntries(Object.entries(PAIRS).map(([name, pair]) => [`--rs-${name}`, pair[scheme]]));

/** sx callback that defines every `--rs-*` variable the SVG renderer references. */
export const diagramPaletteSx = (theme: Theme) => {
  const palette = (theme.vars ?? theme).palette;
  return {
    "--rs-panel": palette.background.paper,
    "--rs-bg": palette.background.default,
    ...vars(0),
    ...theme.applyStyles("dark", vars(1)),
  };
};

export const toneColor: Record<Tone, string> = { ok: "var(--rs-ok)", warn: "var(--rs-warn)", bad: "var(--rs-bad)" };
