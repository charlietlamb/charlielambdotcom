import {
  fadeFromCrease,
  INK,
  PAPER,
  type SheetPattern,
} from "@/lib/sheet-patterns/contract";

const CELL = 5;

export const halftoneWave: SheetPattern = {
  slug: "halftone-wave",
  name: "Halftone wave",
  thesis: "Swiss print halftone dots swelling with a travelling wave.",
  inspiration: "Offset print halftones, Swiss posters",
  tone: ({ x, y, depth, time }) => {
    const cx = Math.floor(x / CELL) * CELL + CELL / 2;
    const cy = Math.floor(y / CELL) * CELL + CELL / 2;
    const wave =
      0.5 +
      0.5 * Math.sin(cx * 0.11 + time * 1.6) * Math.cos(cy * 0.09 - time * 1.1);
    const radius = (CELL / 2) * (0.25 + 0.9 * wave * fadeFromCrease(depth));
    return Math.hypot(x + 0.5 - cx, y + 0.5 - cy) < radius ? INK : PAPER;
  },
};
