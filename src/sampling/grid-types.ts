export interface SampleGrid {
  xValues: number[];
  yValues: number[];
  zValues: number[][];
  rows: number;
  cols: number;
}

export interface ParametricSample {
  tValues: number[];
  xValues: number[];
  yValues: number[];
}

export interface ParametricSurfaceSample {
  uValues: number[];
  vValues: number[];
  xValues: number[][];
  yValues: number[][];
  zValues: number[][];
  rows: number;
  cols: number;
}

export interface PolarSample {
  thetaValues: number[];
  rValues: number[];
  xValues: number[];
  yValues: number[];
}

export interface ContourLine {
  points: { x: number; y: number }[];
  level: number;
}
