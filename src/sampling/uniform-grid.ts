import { SampleGrid } from '@/sampling/grid-types';

export function generateUniformGrid(
  fn: (x: number, y: number) => number,
  xRange: [number, number],
  yRange: [number, number],
  resolution: number
): SampleGrid {
  const cols = resolution;
  const rows = resolution;
  const xStep = (xRange[1] - xRange[0]) / (cols - 1);
  const yStep = (yRange[1] - yRange[0]) / (rows - 1);

  const xValues: number[] = [];
  const yValues: number[] = [];
  const zValues: number[][] = [];

  for (let i = 0; i < cols; i++) {
    xValues.push(xRange[0] + i * xStep);
  }

  for (let j = 0; j < rows; j++) {
    yValues.push(yRange[0] + j * yStep);
  }

  for (let j = 0; j < rows; j++) {
    const row: number[] = [];
    for (let i = 0; i < cols; i++) {
      row.push(fn(xValues[i], yValues[j]));
    }
    zValues.push(row);
  }

  return { xValues, yValues, zValues, rows, cols };
}
