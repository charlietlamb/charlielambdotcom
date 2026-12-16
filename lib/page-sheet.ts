import { halftoneWave } from "@/lib/sheet-patterns/05-halftone-wave";
import { bayer, INK, WASH } from "@/lib/sheet-patterns/contract";
import {
  readSheetColours,
  type SheetColours,
} from "@/lib/sheet-patterns/render";

type Point = { x: number; y: number };
type Fold = { corner: Point; tip: Point; flap: Point[]; time: number };

const PIXEL = 4;

const sheet = {
  colours: null as SheetColours | null,
  columns: 0,
  rows: 0,
  image: null as ImageData | null,
  previous: [] as Point[],
};

export function prepareSheet(canvas: HTMLCanvasElement) {
  sheet.colours = readSheetColours(canvas);
  const columns = Math.ceil(document.documentElement.clientWidth / PIXEL);
  const rows = Math.ceil(document.documentElement.clientHeight / PIXEL);
  if (columns === sheet.columns && rows === sheet.rows && sheet.image) return;
  sheet.columns = columns;
  sheet.rows = rows;
  canvas.width = columns;
  canvas.height = rows;
  canvas.style.width = `${columns * PIXEL}px`;
  canvas.style.height = `${rows * PIXEL}px`;
  sheet.previous = [];
  sheet.image = new ImageData(columns, rows);
}

function pixelBounds(points: Point[]) {
  const xs = points.map((point) => point.x);
  const ys = points.map((point) => point.y);
  return {
    minColumn: Math.max(0, Math.floor(Math.min(...xs) / PIXEL)),
    maxColumn: Math.min(sheet.columns - 1, Math.ceil(Math.max(...xs) / PIXEL)),
    minRow: Math.max(0, Math.floor(Math.min(...ys) / PIXEL)),
    maxRow: Math.min(sheet.rows - 1, Math.ceil(Math.max(...ys) / PIXEL)),
  };
}

export function printSheet(
  canvas: HTMLCanvasElement,
  { corner, tip, flap, time }: Fold,
) {
  const context = canvas.getContext("2d");
  const { image, colours } = sheet;
  if (!context || !image || !colours) return;
  const pixels = image.data;
  // Only erase and upload the moving flap, usually a few corner pixels.
  const dirty = pixelBounds([...sheet.previous, ...flap]);
  sheet.previous = flap;
  const {
    minColumn: left,
    maxColumn: right,
    minRow: top,
    maxRow: bottom,
  } = dirty;
  if (right < left || bottom < top) return;
  for (let y = top; y <= bottom; y++)
    pixels.fill(
      0,
      (y * sheet.columns + left) * 4,
      (y * sheet.columns + right + 1) * 4,
    );
  const paint = () =>
    context.putImageData(
      image,
      0,
      0,
      left,
      top,
      right - left + 1,
      bottom - top + 1,
    );

  const along = { x: tip.x - corner.x, y: tip.y - corner.y };
  const length = Math.hypot(along.x, along.y);
  if (length < 1 || flap.length < 3) return paint();
  const normal = { x: along.x / length, y: along.y / length };
  const crease = { x: (corner.x + tip.x) / 2, y: (corner.y + tip.y) / 2 };
  const reach = length / 2;
  const width = document.documentElement.clientWidth;
  const height = document.documentElement.clientHeight;
  const pattern = halftoneWave;
  pattern.prepare?.(time);
  const { minColumn, maxColumn, minRow, maxRow } = pixelBounds(flap);

  for (let row = minRow; row <= maxRow; row++) {
    for (let column = minColumn; column <= maxColumn; column++) {
      const screenX = (column + 0.5) * PIXEL;
      const screenY = (row + 0.5) * PIXEL;
      const distance =
        (screenX - crease.x) * normal.x + (screenY - crease.y) * normal.y;
      if (distance <= 0) continue;
      const pageX = screenX - 2 * distance * normal.x;
      const pageY = screenY - 2 * distance * normal.y;
      if (pageX < 0 || pageY < 0 || pageX > width || pageY > height) continue;

      const tone = pattern.tone({
        x: Math.floor(Math.abs(pageY - corner.y) / PIXEL),
        y: Math.floor(Math.abs(pageX - corner.x) / PIXEL),
        depth: Math.min(distance / reach, 1),
        time,
        threshold: bayer(column, row),
      });
      const colour =
        tone === INK
          ? colours.ink
          : tone === WASH
            ? colours.wash
            : colours.paper;
      const offset = (row * sheet.columns + column) * 4;
      pixels[offset] = colour[0];
      pixels[offset + 1] = colour[1];
      pixels[offset + 2] = colour[2];
      pixels[offset + 3] = 255;
    }
  }
  paint();
}
