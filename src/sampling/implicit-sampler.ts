import { ContourLine } from '@/sampling/grid-types';

const EDGE_TABLE: Array<Array<[number, number]>> = [
  [],
  [[0, 3]],
  [[0, 1]],
  [[1, 3]],
  [[1, 2]],
  [[0, 1], [2, 3]],
  [[0, 2]],
  [[2, 3]],
  [[2, 3]],
  [[0, 2]],
  [[0, 3], [1, 2]],
  [[1, 2]],
  [[1, 3]],
  [[0, 1]],
  [[0, 3]],
  [],
];

function lerp(a: number, b: number, t: number): number {
  return a + t * (b - a);
}

function interpolate(
  x0: number, y0: number, v0: number,
  x1: number, y1: number, v1: number,
  level: number
): { x: number; y: number } {
  const t = (level - v0) / (v1 - v0);
  return {
    x: lerp(x0, x1, t),
    y: lerp(y0, y1, t),
  };
}

export function extractContour(
  fn: (x: number, y: number) => number,
  xRange: [number, number],
  yRange: [number, number],
  resolution: number,
  levels: number[] = [0]
): ContourLine[] {
  const xStep = (xRange[1] - xRange[0]) / (resolution - 1);
  const yStep = (yRange[1] - yRange[0]) / (resolution - 1);

  const grid: number[][] = [];
  const xCoords: number[] = [];
  const yCoords: number[] = [];

  for (let i = 0; i < resolution; i++) {
    xCoords.push(xRange[0] + i * xStep);
  }
  for (let j = 0; j < resolution; j++) {
    yCoords.push(yRange[0] + j * yStep);
  }

  for (let j = 0; j < resolution; j++) {
    const row: number[] = [];
    for (let i = 0; i < resolution; i++) {
      row.push(fn(xCoords[i], yCoords[j]));
    }
    grid.push(row);
  }

  const allContours: ContourLine[] = [];

  for (const level of levels) {
    const segments: { x: number; y: number }[][] = [];

    for (let j = 0; j < resolution - 1; j++) {
      for (let i = 0; i < resolution - 1; i++) {
        const x0 = xCoords[i];
        const x1 = xCoords[i + 1];
        const y0 = yCoords[j];
        const y1 = yCoords[j + 1];

        const v00 = grid[j][i] - level;
        const v10 = grid[j][i + 1] - level;
        const v01 = grid[j + 1][i] - level;
        const v11 = grid[j + 1][i + 1] - level;

        let caseIndex = 0;
        if (v00 > 0) caseIndex |= 1;
        if (v10 > 0) caseIndex |= 2;
        if (v11 > 0) caseIndex |= 4;
        if (v01 > 0) caseIndex |= 8;

        if (caseIndex === 0 || caseIndex === 15) continue;

        const edgePoints: { x: number; y: number }[] = [
          interpolate(x0, y0, v00 + level, x1, y0, v10 + level, level),
          interpolate(x0, y1, v01 + level, x1, y1, v11 + level, level),
          interpolate(x0, y0, v00 + level, x0, y1, v01 + level, level),
          interpolate(x1, y0, v10 + level, x1, y1, v11 + level, level),
        ];

        const edges = EDGE_TABLE[caseIndex];
        for (const edge of edges) {
          segments.push([edgePoints[edge[0]], edgePoints[edge[1]]]);
        }
      }
    }

    if (segments.length === 0) continue;

    const contourPoints = chainSegments(segments);
    for (const points of contourPoints) {
      allContours.push({ points, level });
    }
  }

  return allContours;
}

function chainSegments(segments: { x: number; y: number }[][]): { x: number; y: number }[][] {
  if (segments.length === 0) return [];

  const eps = 1e-10;
  const used = new Set<number>();
  const chains: { x: number; y: number }[][] = [];

  function pointsEqual(a: { x: number; y: number }, b: { x: number; y: number }): boolean {
    return Math.abs(a.x - b.x) < eps && Math.abs(a.y - b.y) < eps;
  }

  for (let start = 0; start < segments.length; start++) {
    if (used.has(start)) continue;

    const chain: { x: number; y: number }[] = [segments[start][0], segments[start][1]];
    used.add(start);

    let extended = true;
    while (extended) {
      extended = false;
      const tail = chain[chain.length - 1];
      const head = chain[0];

      for (let i = 0; i < segments.length; i++) {
        if (used.has(i)) continue;

        if (pointsEqual(tail, segments[i][0])) {
          chain.push(segments[i][1]);
          used.add(i);
          extended = true;
          break;
        }

        if (pointsEqual(tail, segments[i][1])) {
          chain.push(segments[i][0]);
          used.add(i);
          extended = true;
          break;
        }
      }

      if (!extended) {
        for (let i = 0; i < segments.length; i++) {
          if (used.has(i)) continue;

          if (pointsEqual(head, segments[i][1])) {
            chain.unshift(segments[i][0]);
            used.add(i);
            extended = true;
            break;
          }

          if (pointsEqual(head, segments[i][0])) {
            chain.unshift(segments[i][1]);
            used.add(i);
            extended = true;
            break;
          }
        }
      }
    }

    chains.push(chain);
  }

  return chains;
}
