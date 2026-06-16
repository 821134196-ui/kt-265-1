export function drawGrid(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  xRange: [number, number],
  yRange: [number, number],
  worldToScreen: (x: number, y: number) => [number, number]
): void {
  const xSpan = xRange[1] - xRange[0];
  const ySpan = yRange[1] - yRange[0];
  const xStep = niceStep(xSpan);
  const yStep = niceStep(ySpan);

  ctx.save();
  ctx.strokeStyle = '#e0e0e0';
  ctx.lineWidth = 1;

  const xStart = Math.ceil(xRange[0] / xStep) * xStep;
  for (let x = xStart; x <= xRange[1]; x += xStep) {
    const [sx] = worldToScreen(x, 0);
    ctx.beginPath();
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx, height);
    ctx.stroke();
  }

  const yStart = Math.ceil(yRange[0] / yStep) * yStep;
  for (let y = yStart; y <= yRange[1]; y += yStep) {
    const [, sy] = worldToScreen(0, y);
    ctx.beginPath();
    ctx.moveTo(0, sy);
    ctx.lineTo(width, sy);
    ctx.stroke();
  }

  ctx.restore();
}

export function drawAxes(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  xRange: [number, number],
  yRange: [number, number],
  worldToScreen: (x: number, y: number) => [number, number]
): void {
  const xSpan = xRange[1] - xRange[0];
  const ySpan = yRange[1] - yRange[0];
  const xStep = niceStep(xSpan);
  const yStep = niceStep(ySpan);

  const [originSx, originSy] = worldToScreen(0, 0);

  ctx.save();

  ctx.strokeStyle = '#333';
  ctx.lineWidth = 2;

  if (originSy >= 0 && originSy <= height) {
    ctx.beginPath();
    ctx.moveTo(0, originSy);
    ctx.lineTo(width, originSy);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(width - 10, originSy - 5);
    ctx.lineTo(width, originSy);
    ctx.lineTo(width - 10, originSy + 5);
    ctx.stroke();
  }

  if (originSx >= 0 && originSx <= width) {
    ctx.beginPath();
    ctx.moveTo(originSx, height);
    ctx.lineTo(originSx, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(originSx - 5, 10);
    ctx.lineTo(originSx, 0);
    ctx.lineTo(originSx + 5, 10);
    ctx.stroke();
  }

  ctx.fillStyle = '#333';
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';

  const xStart = Math.ceil(xRange[0] / xStep) * xStep;
  for (let x = xStart; x <= xRange[1]; x += xStep) {
    if (Math.abs(x) < xStep * 0.01) continue;
    const [sx] = worldToScreen(x, 0);
    const ty = Math.min(Math.max(originSy + 4, 4), height - 16);
    ctx.fillText(formatNumber(x), sx, ty);
    if (originSy >= 0 && originSy <= height) {
      ctx.beginPath();
      ctx.moveTo(sx, originSy - 4);
      ctx.lineTo(sx, originSy + 4);
      ctx.strokeStyle = '#333';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';

  const yStart = Math.ceil(yRange[0] / yStep) * yStep;
  for (let y = yStart; y <= yRange[1]; y += yStep) {
    if (Math.abs(y) < yStep * 0.01) continue;
    const [, sy] = worldToScreen(0, y);
    const tx = Math.min(Math.max(originSx - 6, 30), width - 4);
    ctx.fillText(formatNumber(y), tx, sy);
    if (originSx >= 0 && originSx <= width) {
      ctx.beginPath();
      ctx.moveTo(originSx - 4, sy);
      ctx.lineTo(originSx + 4, sy);
      ctx.strokeStyle = '#333';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  ctx.restore();
}

function niceStep(span: number): number {
  const rough = span / 10;
  const mag = Math.pow(10, Math.floor(Math.log10(rough)));
  const norm = rough / mag;
  if (norm < 1.5) return mag;
  if (norm < 3.5) return 2 * mag;
  if (norm < 7.5) return 5 * mag;
  return 10 * mag;
}

function formatNumber(n: number): string {
  if (Number.isInteger(n)) return n.toString();
  const abs = Math.abs(n);
  if (abs >= 0.01 && abs < 10000) return parseFloat(n.toPrecision(6)).toString();
  return n.toExponential(1);
}
