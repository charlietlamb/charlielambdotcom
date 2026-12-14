import {
  fadeFromCrease,
  hash,
  INK,
  PAPER,
  type SheetPattern,
  WASH,
} from "@/lib/sheet-patterns/contract";

const BURST_EVERY = 2.6;
const BURST_LENGTH = 0.45;

export const glitchSort: SheetPattern = {
  slug: "glitch-sort",
  name: "Glitch sort",
  thesis: "Calm dither that briefly pixel-sorts into streaks, then settles.",
  inspiration: "Datamosh and pixel sorting, kept restrained",
  tone: ({ x, y, depth, time, threshold }) => {
    const phase = time % BURST_EVERY;
    const burst = phase < BURST_LENGTH;
    const round = Math.floor(time / BURST_EVERY);
    const band = Math.floor(y / 3);
    const streaking = burst && hash(band, round) > 0.62;
    const density = fadeFromCrease(depth) * 0.4;
    if (streaking) {
      const reach = Math.floor(
        hash(band, round, 5) * 60 * (phase / BURST_LENGTH),
      );
      const start = Math.floor(hash(band, round, 9) * 80);
      if (x >= start && x < start + reach) return y % 3 === 1 ? INK : WASH;
    }
    if (density > threshold) return INK;
    return (x + y) % 16 === 0 ? WASH : PAPER;
  },
};
