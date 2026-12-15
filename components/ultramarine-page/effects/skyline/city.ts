import { GLYPH_PIXELS } from "@/lib/ultramarine-page/glyphs";

export const PERIOD = 480;
export function atlas() {
  const canvas = document.createElement("canvas");
  canvas.width = GLYPH_PIXELS.length * 5;
  canvas.height = 7;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.fillStyle = "white";
  GLYPH_PIXELS.forEach((glyph, level) => {
    for (let i = 0; i < glyph.length; i += 2)
      ctx.fillRect(level * 5 + glyph[i], glyph[i + 1], 1, 1);
  });
  return canvas;
}
