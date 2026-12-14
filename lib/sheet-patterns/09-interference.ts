import {
  fadeFromCrease,
  INK,
  PAPER,
  type SheetPattern,
  WASH,
} from "@/lib/sheet-patterns/contract";

export const interference: SheetPattern = {
  slug: "interference",
  name: "Interference",
  thesis: "Two drifting ripple sources forming a living moire.",
  inspiration: "Op art, Bridget Riley, oscilloscope fields",
  tone: ({ x, y, depth, time, threshold }) => {
    const a = {
      x: 30 + 18 * Math.sin(time * 0.3),
      y: 40 + 14 * Math.cos(time * 0.37),
    };
    const b = {
      x: 80 + 16 * Math.cos(time * 0.27),
      y: 20 + 20 * Math.sin(time * 0.41),
    };
    const ripple =
      Math.sin(Math.hypot(x - a.x, y - a.y) * 0.55 - time * 2.4) +
      Math.sin(Math.hypot(x - b.x, y - b.y) * 0.55 - time * 2.4);
    const level = (ripple + 2) / 4;
    if (level > 0.78) return INK;
    return level * fadeFromCrease(depth) > threshold + 0.25 ? WASH : PAPER;
  },
};
