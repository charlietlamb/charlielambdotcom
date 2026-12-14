import {
  fadeFromCrease,
  hash,
  INK,
  PAPER,
  type SheetPattern,
  WASH,
} from "@/lib/sheet-patterns/contract";

const GLYPHS = [
  0x7b6f, 0x2c97, 0x73e7, 0x73cf, 0x5bc9, 0x79cf, 0x79ef, 0x7249, 0x7bef,
  0x7bcf, 0x7bed, 0x6bae, 0x7927, 0x6b6e, 0x79e7, 0x79e4,
];
const CELL = { width: 4, height: 7 };
const SCROLL_RATE = 5;

export const terminalPrint: SheetPattern = {
  slug: "terminal-print",
  name: "Terminal print",
  thesis: "The back of the page is a live mono printout of hex.",
  inspiration: "Terminal output, CLI tools",
  tone: ({ x, y, depth, time }) => {
    const scroll = Math.floor(time * SCROLL_RATE);
    const column = Math.floor(x / CELL.width);
    const line = Math.floor(y / CELL.height) + scroll;
    const gx = x % CELL.width;
    const gy = y % CELL.height;
    const lineLength = 4 + Math.floor(hash(line, 7) * 14);
    if (column > lineLength || gx > 2 || gy > 4) {
      return gx === 3 && gy === 6 && depth > 0.7 ? WASH : PAPER;
    }
    const cursor = column === lineLength && line === scroll + 2;
    if (cursor) return Math.floor(time * 2) % 2 === 0 ? INK : PAPER;
    const glyph = GLYPHS[Math.floor(hash(column, line) * GLYPHS.length)];
    const lit = (glyph >> (14 - (gy * 3 + gx))) & 1;
    if (!lit) return PAPER;
    return fadeFromCrease(depth) > 0.35 ? INK : WASH;
  },
};
