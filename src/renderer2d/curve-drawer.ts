export function drawCurve(
  ctx: CanvasRenderingContext2D,
  points: [number, number][],
  color: string,
  lineWidth: number,
  worldToScreen: (x: number, y: number) => [number, number]
): void {
  if (points.length === 0) return;

  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  let drawing = false;

  for (const [x, y] of points) {
    if (!isFinite(x) || !isFinite(y) || isNaN(x) || isNaN(y)) {
      drawing = false;
      continue;
    }

    const [sx, sy] = worldToScreen(x, y);

    if (!isFinite(sx) || !isFinite(sy)) {
      drawing = false;
      continue;
    }

    if (!drawing) {
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      drawing = true;
    } else {
      ctx.lineTo(sx, sy);
    }
  }

  if (drawing) {
    ctx.stroke();
  }

  ctx.restore();
}
