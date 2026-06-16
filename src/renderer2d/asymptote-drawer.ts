export function findAsymptotes(
  fn: (x: number) => number,
  xRange: [number, number],
  numSamples: number = 1000
): { x?: number; y?: number }[] {
  const asymptotes: { x?: number; y?: number }[] = [];
  const THRESHOLD = 1e6;
  const step = (xRange[1] - xRange[0]) / numSamples;

  for (let i = 0; i < numSamples; i++) {
    const x = xRange[0] + i * step;
    const y = fn(x);
    const yNext = fn(x + step);

    if (!isFinite(y) || Math.abs(y) > THRESHOLD) {
      if (isFinite(yNext) && Math.abs(yNext) < THRESHOLD) {
        const asymptoteX = x + step / 2;
        if (!asymptotes.some(a => a.x !== undefined && Math.abs(a.x - asymptoteX) < step * 2)) {
          asymptotes.push({ x: asymptoteX });
        }
      }
    } else if (isFinite(yNext) && (Math.abs(yNext) > THRESHOLD || !isFinite(yNext))) {
      const asymptoteX = x + step / 2;
      if (!asymptotes.some(a => a.x !== undefined && Math.abs(a.x - asymptoteX) < step * 2)) {
        asymptotes.push({ x: asymptoteX });
      }
    }
  }

  const leftY = fn(xRange[0] + step);
  const rightY = fn(xRange[1] - step);
  const midY = fn((xRange[0] + xRange[1]) / 2);

  if (isFinite(leftY) && isFinite(midY)) {
    const leftDelta = Math.abs(leftY - midY);
    if (leftDelta < Math.abs(midY) * 0.01 + 1) {
      asymptotes.push({ y: leftY });
    }
  }

  if (isFinite(rightY) && isFinite(midY)) {
    const rightDelta = Math.abs(rightY - midY);
    if (rightDelta < Math.abs(midY) * 0.01 + 1) {
      const existing = asymptotes.find(
        a => a.y !== undefined && Math.abs(a.y - rightY) < 1
      );
      if (!existing) {
        asymptotes.push({ y: rightY });
      }
    }
  }

  return asymptotes;
}

export function drawAsymptotes(
  ctx: CanvasRenderingContext2D,
  asymptotes: { x?: number; y?: number }[],
  color: string,
  width: number,
  height: number,
  worldToScreen: (x: number, y: number) => [number, number]
): void {
  if (asymptotes.length === 0) return;

  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.setLineDash([8, 4]);

  for (const a of asymptotes) {
    if (a.x !== undefined) {
      const [sx] = worldToScreen(a.x, 0);
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, height);
      ctx.stroke();
    }

    if (a.y !== undefined) {
      const [, sy] = worldToScreen(0, a.y);
      ctx.beginPath();
      ctx.moveTo(0, sy);
      ctx.lineTo(width, sy);
      ctx.stroke();
    }
  }

  ctx.restore();
}
