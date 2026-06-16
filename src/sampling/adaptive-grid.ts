import { SampleGrid } from '@/sampling/grid-types';

export function generateAdaptiveGrid(
  fn: (x: number, y: number) => number,
  xRange: [number, number],
  yRange: [number, number],
  baseResolution: number,
  maxResolution: number,
  threshold: number = 0.5
): SampleGrid {
  const xSet = new Set<number>();
  const ySet = new Set<number>();
  const zMap = new Map<string, number>();

  function key(x: number, y: number): string {
    return `${x},${y}`;
  }

  function addSample(x: number, y: number): void {
    xSet.add(x);
    ySet.add(y);
    const k = key(x, y);
    if (!zMap.has(k)) {
      zMap.set(k, fn(x, y));
    }
  }

  function subdivide(
    x0: number, x1: number,
    y0: number, y1: number,
    depth: number
  ): void {
    const xMid = (x0 + x1) / 2;
    const yMid = (y0 + y1) / 2;

    addSample(x0, y0);
    addSample(x1, y0);
    addSample(x0, y1);
    addSample(x1, y1);
    addSample(xMid, yMid);
    addSample(x0, yMid);
    addSample(x1, yMid);
    addSample(xMid, y0);
    addSample(xMid, y1);

    const z00 = zMap.get(key(x0, y0))!;
    const z10 = zMap.get(key(x1, y0))!;
    const z01 = zMap.get(key(x0, y1))!;
    const z11 = zMap.get(key(x1, y1))!;
    const zMid = zMap.get(key(xMid, yMid))!;

    const allZ = [z00, z10, z01, z11, zMid];
    const maxDiff = Math.max(...allZ) - Math.min(...allZ);

    if (maxDiff > threshold && depth < Math.log2(maxResolution / baseResolution)) {
      subdivide(x0, xMid, y0, yMid, depth + 1);
      subdivide(xMid, x1, y0, yMid, depth + 1);
      subdivide(x0, xMid, yMid, y1, depth + 1);
      subdivide(xMid, x1, yMid, y1, depth + 1);
    }
  }

  const xStep = (xRange[1] - xRange[0]) / (baseResolution - 1);
  const yStep = (yRange[1] - yRange[0]) / (baseResolution - 1);

  for (let i = 0; i < baseResolution; i++) {
    for (let j = 0; j < baseResolution; j++) {
      const x = xRange[0] + i * xStep;
      const y = yRange[0] + j * yStep;
      addSample(x, y);
    }
  }

  for (let i = 0; i < baseResolution - 1; i++) {
    for (let j = 0; j < baseResolution - 1; j++) {
      const x0 = xRange[0] + i * xStep;
      const x1 = xRange[0] + (i + 1) * xStep;
      const y0 = yRange[0] + j * yStep;
      const y1 = yRange[0] + (j + 1) * yStep;
      subdivide(x0, x1, y0, y1, 0);
    }
  }

  const xValues = Array.from(xSet).sort((a, b) => a - b);
  const yValues = Array.from(ySet).sort((a, b) => a - b);
  const cols = xValues.length;
  const rows = yValues.length;

  const zValues: number[][] = [];
  for (let j = 0; j < rows; j++) {
    const row: number[] = [];
    for (let i = 0; i < cols; i++) {
      const k = key(xValues[i], yValues[j]);
      row.push(zMap.get(k)!);
    }
    zValues.push(row);
  }

  return { xValues, yValues, zValues, rows, cols };
}
