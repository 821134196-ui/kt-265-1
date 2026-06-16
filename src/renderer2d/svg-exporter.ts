export function exportToSVG(
  functions: { points: [number, number][]; color: string; lineWidth: number }[],
  xRange: [number, number],
  yRange: [number, number],
  width: number,
  height: number
): string {
  const xSpan = xRange[1] - xRange[0];
  const ySpan = yRange[1] - yRange[0];

  function wx(v: number): number {
    return ((v - xRange[0]) / xSpan) * width;
  }

  function wy(v: number): number {
    return height - ((v - yRange[0]) / ySpan) * height;
  }

  const parts: string[] = [];

  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`
  );

  parts.push(`<rect width="${width}" height="${height}" fill="white"/>`);

  const xStep = niceStep(xSpan);
  const yStep = niceStep(ySpan);

  const xGridStart = Math.ceil(xRange[0] / xStep) * xStep;
  for (let x = xGridStart; x <= xRange[1]; x += xStep) {
    parts.push(
      `<line x1="${wx(x)}" y1="0" x2="${wx(x)}" y2="${height}" stroke="#e0e0e0" stroke-width="1"/>`
    );
  }

  const yGridStart = Math.ceil(yRange[0] / yStep) * yStep;
  for (let y = yGridStart; y <= yRange[1]; y += yStep) {
    parts.push(
      `<line x1="0" y1="${wy(y)}" x2="${width}" y2="${wy(y)}" stroke="#e0e0e0" stroke-width="1"/>`
    );
  }

  const axisX = wx(0);
  const axisY = wy(0);

  if (axisX >= 0 && axisX <= width) {
    parts.push(
      `<line x1="${axisX}" y1="0" x2="${axisX}" y2="${height}" stroke="#333" stroke-width="2"/>`
    );
  }

  if (axisY >= 0 && axisY <= height) {
    parts.push(
      `<line x1="0" y1="${axisY}" x2="${width}" y2="${axisY}" stroke="#333" stroke-width="2"/>`
    );
  }

  for (const fn of functions) {
    if (fn.points.length === 0) continue;

    let d = '';
    let started = false;

    for (const [x, y] of fn.points) {
      if (!isFinite(x) || !isFinite(y)) {
        started = false;
        continue;
      }

      const sx = wx(x);
      const sy = wy(y);

      if (!started) {
        d += `M${sx},${sy} `;
        started = true;
      } else {
        d += `L${sx},${sy} `;
      }
    }

    if (d) {
      parts.push(
        `<path d="${d.trim()}" fill="none" stroke="${fn.color}" stroke-width="${fn.lineWidth}" stroke-linejoin="round" stroke-linecap="round"/>`
      );
    }
  }

  parts.push('</svg>');

  return parts.join('\n');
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
