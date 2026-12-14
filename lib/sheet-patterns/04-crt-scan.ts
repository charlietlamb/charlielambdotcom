import {
  fadeFromCrease,
  hash,
  INK,
  PAPER,
  type SheetPattern,
  WASH,
} from "@/lib/sheet-patterns/contract";

const BAND = { height: 26, speed: 18 };

export const crtScan: SheetPattern = {
  slug: "crt-scan",
  name: "CRT scan",
  thesis: "Phosphor scanlines with a slow rolling bright band.",
  inspiration: "CRT monitors, broadcast test signals",
  tone: ({ x, y, depth, time, threshold }) => {
    const roll = (y - time * BAND.speed) % (BAND.height * 4);
    const inBand = roll > -BAND.height && roll < 0;
    const jitter =
      hash(Math.floor(time * 12), y) > 0.985 ? Math.floor(time * 40) % 5 : 0;
    const shifted = x + jitter;
    if (y % 3 !== 0) return PAPER;
    const density = fadeFromCrease(depth) * (inBand ? 0.95 : 0.4);
    if (density > threshold) return INK;
    return shifted % 2 === 0 ? WASH : PAPER;
  },
};
