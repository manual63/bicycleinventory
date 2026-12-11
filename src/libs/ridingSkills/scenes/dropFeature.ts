import { DEG, lerp, smooth, softplus } from "../math";
import { line, polygon, type Shape } from "../shapes";
import { airShadow, drawDirt } from "./air";

// Feature: level wooden deck ending at x = 0, a gap, then a 30° downside landing.
// Shared by the drop done right (06) and done wrong (08) so they can be compared side by side.
export const KX = 44; // landing starts
const KH = -22; // landing top, relative to the deck
const LM = Math.tan(30 * DEG);
const LR = 5;
const LG = -74;
export const LLEN = (KH - LG) / LM;
const DK = -130; // deck start

export const land = (x: number) => KH - LM * LR * (softplus((x - KX) / LR) - softplus((x - KX - LLEN) / LR));
const pit = (x: number) => (x < KX - 18 ? -46 : lerp(-46, land(x), smooth((x - (KX - 18)) / 16)));
/** Riding surface: the deck top, then the pit and landing. */
export const ground = (x: number) => (x <= 0 ? 0 : pit(x));
/** Dirt surface, which dips under the deck. */
const dirtY = (x: number) => (x < DK ? 0 : x <= 0 ? lerp(0, -46, smooth((x - DK) / -DK)) : pit(x));
/** The bike rolls off the deck on a gently dropping path. */
export const virt = (x: number) => (x <= 0 ? 0 : -0.0019 * x * x);

export function drawDropGround(vx: number, shadowAtX?: number): Shape[] {
  const s = drawDirt(dirtY, vx - 90, vx + 90, -200, (x) => x > DK && x < KX);
  for (let x = DK + 6; x < 0; x += 30) s.push(line({ x, y: -3.5 }, { x, y: dirtY(x) }, 1.6, "wood"));
  s.push(line({ x: -6, y: -3.5 }, { x: -6, y: dirtY(-6) }, 1.6, "wood"), line({ x: -36, y: -3.5 }, { x: -6, y: dirtY(-6) + 2 }, 0.9, "wood"));
  s.push(polygon([{ x: DK, y: 0 }, { x: 0, y: 0 }, { x: 0, y: -3.5 }, { x: DK, y: -3.5 }], "wood"));
  s.push(line({ x: DK, y: 0 }, { x: 0, y: 0 }, 0.8, "woodTop"));
  for (let x = DK + 8; x < 0; x += 8) s.push(line({ x, y: -0.4 }, { x, y: -3.1 }, 0.25, "woodTop"));
  if (shadowAtX !== undefined) s.push(airShadow(shadowAtX, shadowAtX <= 0 ? 0 : dirtY(shadowAtX)));
  return s;
}
