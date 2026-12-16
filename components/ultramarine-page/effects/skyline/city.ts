import { GLYPH_PIXELS } from "@/lib/ultramarine-page/glyphs";

export const PERIOD = 480;
const digits = [0x699996, 0x262227, 0x69248f, 0xf12444, 0x696996, 0x69f116];
export const codeStart = GLYPH_PIXELS.length;
export function atlas() {
  const canvas = document.createElement("canvas");
  canvas.width = (codeStart + digits.length) * 5;
  canvas.height = 7;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.fillStyle = "white";
  GLYPH_PIXELS.forEach((glyph, level) => {
    for (let i = 0; i < glyph.length; i += 2)
      ctx.fillRect(level * 5 + glyph[i], glyph[i + 1], 1, 1);
  });
  digits.forEach((bits, index) => {
    for (let i = 0; i < 24; i++)
      if (bits & (1 << (23 - i)))
        ctx.fillRect(
          (codeStart + index) * 5 + (i % 4),
          Math.floor(i / 4),
          1,
          1,
        );
  });
  return canvas;
}
