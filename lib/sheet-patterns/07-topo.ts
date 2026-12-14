import {
  fadeFromCrease,
  fraction,
  INK,
  noise,
  PAPER,
  type SheetPattern,
  WASH,
} from "@/lib/sheet-patterns/contract";

const SCALE = 0.035;
const LEVELS = 9;

function field(x: number, y: number, time: number) {
  return (
    noise(x * SCALE + time * 0.08, y * SCALE - time * 0.05) * 0.7 +
    noise(x * SCALE * 2.3, y * SCALE * 2.3 + time * 0.12, 3) * 0.3
  );
}

export const topo: SheetPattern = {
  slug: "topo",
  name: "Topo",
  thesis: "Animated topographic contours over a slowly flowing field.",
  inspiration: "Contour maps, Stripe/Linear hero gradients done in mono",
  tone: ({ x, y, depth, time, threshold }) => {
    const here = field(x, y, time) * LEVELS;
    const right = field(x + 1, y, time) * LEVELS;
    const below = field(x, y + 1, time) * LEVELS;
    const crossed =
      Math.floor(here) !== Math.floor(right) ||
      Math.floor(here) !== Math.floor(below);
    if (crossed) return INK;
    const band = Math.floor(here) % 2 === 0;
    return band && fadeFromCrease(depth) * 0.3 * fraction(here) > threshold
      ? WASH
      : PAPER;
  },
};
