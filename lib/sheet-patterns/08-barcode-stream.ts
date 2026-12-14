import {
  fadeFromCrease,
  hash,
  INK,
  PAPER,
  type SheetPattern,
  WASH,
} from "@/lib/sheet-patterns/contract";

const BLOCK = 16;
const SPEED = 9;

export const barcodeStream: SheetPattern = {
  slug: "barcode-stream",
  name: "Barcode stream",
  thesis: "Data barcode columns scrolling like an instrument readout.",
  inspiration: "Teenage Engineering, Nothing, data labels",
  tone: ({ x, y, depth, time }) => {
    const lane = Math.floor(x / BLOCK);
    const direction = lane % 2 === 0 ? 1 : -1;
    const travelled = y + direction * time * SPEED * (1 + hash(lane, 2) * 0.8);
    const record = Math.floor(travelled / BLOCK);
    const inner = x % BLOCK;
    if (inner >= BLOCK - 3) return PAPER;
    if (Math.floor(travelled) % BLOCK >= BLOCK - 2) return WASH;
    const bar = hash(lane * 13 + inner, record) > 0.5;
    if (!bar) return PAPER;
    return fadeFromCrease(depth) > 0.3 ? INK : WASH;
  },
};
