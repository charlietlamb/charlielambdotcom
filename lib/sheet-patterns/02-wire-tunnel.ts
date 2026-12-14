import {
  fraction,
  INK,
  PAPER,
  type SheetPattern,
  WASH,
} from "@/lib/sheet-patterns/contract";

const VANISH = { x: 22, y: 22 };
const CORE_RADIUS = 5;

export const wireTunnel: SheetPattern = {
  slug: "wire-tunnel",
  name: "Wire tunnel",
  thesis: "A perspective wireframe that pulls you through the paper.",
  inspiration: "djdave.xyz mesh tunnel",
  tone: ({ x, y, depth, time, threshold }) => {
    const dx = x - VANISH.x;
    const dy = y - VANISH.y;
    const radius = Math.hypot(dx, dy);
    if (radius < CORE_RADIUS) return PAPER;
    const ring = fraction(60 / radius + time * 0.5);
    const angle = (Math.atan2(dy, dx) + Math.PI) / (Math.PI * 2);
    const spoke = fraction(angle * 20 + Math.sin(time * 0.4) * 0.2);
    const ringWidth = Math.min(0.3, 0.05 + 1.4 / radius);
    const spokeWidth = Math.min(0.2, 0.9 / radius + 0.02);
    if (ring < ringWidth || spoke < spokeWidth) return INK;
    return depth * 0.18 > threshold ? WASH : PAPER;
  },
};
