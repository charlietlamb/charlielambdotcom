import {
  hash,
  INK,
  PAPER,
  type SheetPattern,
  WASH,
} from "@/lib/sheet-patterns/contract";

const SIZE = 96;
const STEPS_PER_SECOND = 9;
const RESEED_EVERY = 160;

let cells = new Uint8Array(SIZE * SIZE);
let trail = new Uint8Array(SIZE * SIZE);
let generation = -1;

function seed(round: number) {
  for (let index = 0; index < cells.length; index++) {
    cells[index] = hash(index, round, 31) > 0.72 ? 1 : 0;
  }
}

function step() {
  const next = new Uint8Array(SIZE * SIZE);
  const fading = new Uint8Array(SIZE * SIZE);
  for (let row = 0; row < SIZE; row++) {
    for (let column = 0; column < SIZE; column++) {
      let neighbours = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const r = (row + dy + SIZE) % SIZE;
          const c = (column + dx + SIZE) % SIZE;
          neighbours += cells[r * SIZE + c];
        }
      }
      const index = row * SIZE + column;
      const alive = cells[index] === 1;
      next[index] = neighbours === 3 || (alive && neighbours === 2) ? 1 : 0;
      fading[index] = alive && !next[index] ? 3 : Math.max(0, trail[index] - 1);
    }
  }
  cells = next;
  trail = fading;
}

function advanceTo(target: number) {
  if (generation < 0 || target < generation || target - generation > 200) {
    generation = target;
    seed(Math.floor(target / RESEED_EVERY));
    return;
  }
  while (generation < target) {
    generation++;
    if (generation % RESEED_EVERY === 0) seed(generation / RESEED_EVERY);
    else step();
  }
}

export const life: SheetPattern = {
  slug: "life",
  name: "Life",
  thesis: "Conway's Game of Life evolving on the paper grid.",
  inspiration: "Generative art, cellular automata",
  prepare: (time) => advanceTo(Math.floor(time * STEPS_PER_SECOND)),
  tone: ({ x, y }) => {
    const index =
      (((y % SIZE) + SIZE) % SIZE) * SIZE + (((x % SIZE) + SIZE) % SIZE);
    if (cells[index]) return INK;
    return trail[index] > 0 ? WASH : PAPER;
  },
};
