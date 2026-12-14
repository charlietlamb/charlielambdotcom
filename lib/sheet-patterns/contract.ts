export const PAPER = 0;
export const WASH = 1;
export const INK = 2;

export type Tone = typeof PAPER | typeof WASH | typeof INK;

export type Texel = {
  x: number;
  y: number;
  depth: number;
  time: number;
  threshold: number;
};

export type SheetPattern = {
  slug: string;
  name: string;
  thesis: string;
  inspiration: string;
  prepare?: (time: number) => void;
  tone: (texel: Texel) => Tone;
};

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

export function bayer(column: number, row: number) {
  return (BAYER[(row & 3) * 4 + (column & 3)] + 0.5) / 16;
}

export function hash(x: number, y: number, seed = 0) {
  let value = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  value = Math.imul(value ^ (seed | 0), 1274126177);
  value ^= value >>> 13;
  value = Math.imul(value, 1103515245);
  return ((value ^ (value >>> 16)) >>> 0) / 4294967295;
}

function smooth(value: number) {
  return value * value * (3 - 2 * value);
}

export function noise(x: number, y: number, seed = 0) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = smooth(x - ix);
  const fy = smooth(y - iy);
  const top =
    hash(ix, iy, seed) + (hash(ix + 1, iy, seed) - hash(ix, iy, seed)) * fx;
  const bottom =
    hash(ix, iy + 1, seed) +
    (hash(ix + 1, iy + 1, seed) - hash(ix, iy + 1, seed)) * fx;
  return top + (bottom - top) * fy;
}

export function fraction(value: number) {
  return value - Math.floor(value);
}

export function fadeFromCrease(depth: number) {
  return Math.min(1, depth * 1.6);
}
