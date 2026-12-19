type Point = { x: number; y: number };
type Fold = { corner: Point; tip: Point; flap: Point[] };

export function prepareSheet(canvas: HTMLCanvasElement) {
  canvas.width = document.documentElement.clientWidth;
  canvas.height = document.documentElement.clientHeight;
}

export function printSheet(
  canvas: HTMLCanvasElement,
  { corner, tip, flap }: Fold,
) {
  const context = canvas.getContext("2d");
  if (!context) return;
  context.clearRect(0, 0, canvas.width, canvas.height);
  if (flap.length < 3) return;

  const style = getComputedStyle(canvas);
  const shade = context.createLinearGradient(
    (corner.x + tip.x) / 2,
    (corner.y + tip.y) / 2,
    tip.x,
    tip.y,
  );
  shade.addColorStop(0, style.color);
  shade.addColorStop(0.3, style.borderTopColor);
  shade.addColorStop(1, style.borderTopColor);
  context.fillStyle = shade;
  context.beginPath();
  for (const point of flap) context.lineTo(point.x, point.y);
  context.fill();
}
