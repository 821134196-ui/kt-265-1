import type { ContourLine } from '@/sampling/grid-types';

export function drawContours(
  ctx: CanvasRenderingContext2D,
  contours: ContourLine[],
  color: string,
  lineWidth: number,
  worldToScreen: (x: number, y: number) => [number, number]
): void {
  if (contours.length === 0) return;

  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  for (const contour of contours) {
    if (contour.points.length === 0) continue;

    ctx.beginPath();
    let started = false;

    for (const pt of contour.points) {
      if (!isFinite(pt.x) || !isFinite(pt.y)) {
        started = false;
        continue;
      }

      const [sx, sy] = worldToScreen(pt.x, pt.y);

      if (!isFinite(sx) || !isFinite(sy)) {
        started = false;
        continue;
      }

      if (!started) {
        ctx.moveTo(sx, sy);
        started = true;
      } else {
        ctx.lineTo(sx, sy);
      }
    }

    ctx.stroke();
  }

  ctx.restore();
}
