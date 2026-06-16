export function drawDerivativeCurve(
  ctx: CanvasRenderingContext2D,
  points: [number, number][],
  order: number,
  color: string,
  worldToScreen: (x: number, y: number) => [number, number]
): void {
  if (points.length === 0) return;

  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (order > 1) {
    ctx.setLineDash([6, 3]);
  }

  let drawing = false;

  for (const [x, y] of points) {
    if (!isFinite(x) || !isFinite(y)) {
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

export function drawIntegralArea(
  ctx: CanvasRenderingContext2D,
  points: [number, number][],
  color: string,
  alpha: number,
  worldToScreen: (x: number, y: number) => [number, number]
): void {
  if (points.length === 0) return;

  const validPoints = points.filter(
    ([x, y]) => isFinite(x) && isFinite(y)
  );

  if (validPoints.length === 0) return;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;

  const [, baselineSy] = worldToScreen(0, 0);

  ctx.beginPath();

  const [firstSx, firstSy] = worldToScreen(validPoints[0][0], validPoints[0][1]);
  ctx.moveTo(firstSx, isFinite(baselineSy) ? baselineSy : firstSy);
  ctx.lineTo(firstSx, firstSy);

  for (let i = 1; i < validPoints.length; i++) {
    const [sx, sy] = worldToScreen(validPoints[i][0], validPoints[i][1]);
    if (isFinite(sx) && isFinite(sy)) {
      ctx.lineTo(sx, sy);
    }
  }

  const [lastSx] = worldToScreen(
    validPoints[validPoints.length - 1][0],
    validPoints[validPoints.length - 1][1]
  );
  ctx.lineTo(lastSx, isFinite(baselineSy) ? baselineSy : firstSy);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}
