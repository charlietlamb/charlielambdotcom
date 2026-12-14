import {
  bayer,
  INK,
  type SheetPattern,
  WASH,
} from "@/lib/sheet-patterns/contract";

type Rgb = [number, number, number];
export type SheetColours = { paper: Rgb; wash: Rgb; ink: Rgb };

const WASH_WEIGHT = 0.22;

function resolve(value: string): Rgb {
  const probe = document.createElement("canvas").getContext("2d");
  if (!probe) return [0, 0, 0];
  probe.fillStyle = value;
  probe.fillRect(0, 0, 1, 1);
  const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
  return [r, g, b];
}

export function readSheetColours(element: HTMLElement): SheetColours {
  const style = getComputedStyle(element);
  const paper = resolve(style.borderTopColor);
  const ink = resolve(style.color);
  const wash = paper.map(
    (channel, index) => channel + (ink[index] - channel) * WASH_WEIGHT,
  ) as Rgb;
  return { paper, wash, ink };
}

export function renderFlapSwatch(
  canvas: HTMLCanvasElement,
  pattern: SheetPattern,
  time: number,
  colours: SheetColours,
) {
  const size = canvas.width;
  const context = canvas.getContext("2d");
  if (!context) return;
  const image = context.createImageData(size, size);
  const pixels = image.data;
  pattern.prepare?.(time);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (x + y >= size) continue;
      const tone = pattern.tone({
        x,
        y,
        depth: 1 - (x + y) / size,
        time,
        threshold: bayer(x, y),
      });
      const colour =
        tone === INK
          ? colours.ink
          : tone === WASH
            ? colours.wash
            : colours.paper;
      const offset = (y * size + x) * 4;
      pixels[offset] = colour[0];
      pixels[offset + 1] = colour[1];
      pixels[offset + 2] = colour[2];
      pixels[offset + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
}
