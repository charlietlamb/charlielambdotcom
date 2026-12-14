type Origin = { x: number; y: number };

type Timing = { cover: number; reveal: number };

type PixelTransitionOptions = {
  origin: Origin;
  timing: Timing;
  onCovered: () => void;
  color?: string;
  softness?: number;
};

type Cell = { x: number; y: number; threshold: number };

const CELL = 8;
const DIRECTION = 0.55;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

const ALPHA_LEVELS = 12;

export const PIXEL_TIMING: Timing = { cover: 240, reveal: 280 };

function cubicBezier(x1: number, y1: number, x2: number, y2: number) {
  const sample = (a: number, b: number, t: number) =>
    3 * a * t * (1 - t) ** 2 + 3 * b * t ** 2 * (1 - t) + t ** 3;

  return (x: number) => {
    let low = 0;
    let high = 1;
    for (let i = 0; i < 20; i++) {
      const mid = (low + high) / 2;
      if (sample(x1, x2, mid) < x) low = mid;
      else high = mid;
    }
    return sample(y1, y2, (low + high) / 2);
  };
}

const EASE_IN_OUT = cubicBezier(0.65, 0, 0.35, 1);

function buildCells(width: number, height: number, origin: Origin): Cell[] {
  const cols = Math.ceil(width / CELL);
  const rows = Math.ceil(height / CELL);
  const corners = [
    [0, 0],
    [width, 0],
    [0, height],
    [width, height],
  ];
  const farthest = Math.max(
    ...corners.map(([x, y]) => Math.hypot(x - origin.x, y - origin.y)),
  );

  return Array.from({ length: cols * rows }, (_, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = col * CELL;
    const y = row * CELL;
    const distance =
      Math.hypot(x + CELL / 2 - origin.x, y + CELL / 2 - origin.y) / farthest;
    const dither = (BAYER[(row % 4) * 4 + (col % 4)] + 0.5) / 16;
    return {
      x,
      y,
      threshold: distance * DIRECTION + dither * (1 - DIRECTION),
    };
  });
}

function createCanvas(width: number, height: number, ratio: number) {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  Object.assign(canvas.style, {
    position: "fixed",
    inset: "0",
    width: `${width}px`,
    height: `${height}px`,
    zIndex: "100",
    pointerEvents: "none",
  });
  return canvas;
}

function nextFrame(): Promise<number> {
  return new Promise((resolve) => requestAnimationFrame(resolve));
}

export async function playPixelTransition({
  origin,
  timing,
  onCovered,
  color,
  softness = 0,
}: PixelTransitionOptions) {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const canvas = createCanvas(width, height, ratio);
  const context = canvas.getContext("2d");

  if (!context) {
    onCovered();
    return;
  }

  document.body.append(canvas);
  context.scale(ratio, ratio);
  context.fillStyle = color ?? getComputedStyle(document.body).backgroundColor;

  const cells = buildCells(width, height, origin);

  const paintHard = (progress: number, covering: boolean) => {
    for (const cell of cells) {
      const passed = cell.threshold < progress;
      if (passed === covering) context.fillRect(cell.x, cell.y, CELL, CELL);
    }
  };

  const paintSoft = (progress: number, covering: boolean) => {
    const levels = Array.from({ length: ALPHA_LEVELS + 1 }, () => new Path2D());
    const sweep = progress * (1 + softness);
    for (const cell of cells) {
      const local = Math.min(
        Math.max((sweep - cell.threshold) / softness, 0),
        1,
      );
      const eased = local * local * (3 - 2 * local);
      const alpha = covering ? eased : 1 - eased;
      const level = Math.round(alpha * ALPHA_LEVELS);
      if (level > 0) levels[level].rect(cell.x, cell.y, CELL, CELL);
    }
    levels.forEach((path, level) => {
      if (level === 0) return;
      context.globalAlpha = level / ALPHA_LEVELS;
      context.fill(path);
    });
    context.globalAlpha = 1;
  };

  const phase = async (duration: number, covering: boolean) => {
    const start = await nextFrame();
    let now = start;
    while (now - start < duration) {
      const progress = EASE_IN_OUT((now - start) / duration);
      context.clearRect(0, 0, width, height);
      if (softness > 0) paintSoft(progress, covering);
      else paintHard(progress, covering);
      now = await nextFrame();
    }
  };

  await phase(timing.cover, true);
  context.fillRect(0, 0, width, height);
  onCovered();
  await nextFrame();
  await phase(timing.reveal, false);
  canvas.remove();
}
