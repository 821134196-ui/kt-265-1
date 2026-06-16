import { ParametricSample, ParametricSurfaceSample } from '@/sampling/grid-types';

export function sampleParametricCurve(
  xFn: (t: number) => number,
  yFn: (t: number) => number,
  tRange: [number, number],
  numSamples: number
): ParametricSample {
  const tStep = (tRange[1] - tRange[0]) / (numSamples - 1);
  const tValues: number[] = [];
  const xValues: number[] = [];
  const yValues: number[] = [];

  for (let i = 0; i < numSamples; i++) {
    const t = tRange[0] + i * tStep;
    tValues.push(t);
    xValues.push(xFn(t));
    yValues.push(yFn(t));
  }

  return { tValues, xValues, yValues };
}

export function sampleParametricSurface(
  xFn: (u: number, v: number) => number,
  yFn: (u: number, v: number) => number,
  zFn: (u: number, v: number) => number,
  uRange: [number, number],
  vRange: [number, number],
  uRes: number,
  vRes: number
): ParametricSurfaceSample {
  const uStep = (uRange[1] - uRange[0]) / (uRes - 1);
  const vStep = (vRange[1] - vRange[0]) / (vRes - 1);

  const uValues: number[] = [];
  const vValues: number[] = [];
  const xValues: number[][] = [];
  const yValues: number[][] = [];
  const zValues: number[][] = [];

  for (let i = 0; i < uRes; i++) {
    uValues.push(uRange[0] + i * uStep);
  }

  for (let j = 0; j < vRes; j++) {
    vValues.push(vRange[0] + j * vStep);
  }

  for (let j = 0; j < vRes; j++) {
    const xRow: number[] = [];
    const yRow: number[] = [];
    const zRow: number[] = [];
    for (let i = 0; i < uRes; i++) {
      const u = uValues[i];
      const v = vValues[j];
      xRow.push(xFn(u, v));
      yRow.push(yFn(u, v));
      zRow.push(zFn(u, v));
    }
    xValues.push(xRow);
    yValues.push(yRow);
    zValues.push(zRow);
  }

  return { uValues, vValues, xValues, yValues, zValues, rows: vRes, cols: uRes };
}
