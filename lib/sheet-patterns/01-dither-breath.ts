import {
  fadeFromCrease,
  INK,
  PAPER,
  type SheetPattern,
  WASH,
} from "@/lib/sheet-patterns/contract";

export const ditherBreath: SheetPattern = {
  slug: "dither-breath",
  name: "Dither breath",
  thesis: "Keep the current sheet, let its ordered dither slowly breathe.",
  inspiration: "Current sheet, Bayer dither",
  tone: ({ x, y, depth, time, threshold }) => {
    const swell = 0.08 * Math.sin(time * 1.1 + (x + y) * 0.12);
    const density = fadeFromCrease(depth) * 0.44 + swell;
    if (density > threshold) return INK;
    return x % 12 === 0 || y % 12 === 0 ? WASH : PAPER;
  },
};
