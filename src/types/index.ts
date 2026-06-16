export type FunctionType =
  | 'cartesian'
  | 'parametric'
  | 'polar'
  | 'implicit'
  | 'surface'
  | 'parametric-surface';

export interface FunctionEntry {
  id: string;
  type: FunctionType;
  expression: string;
  expressionY?: string;
  expressionZ?: string;
  color: string;
  visible: boolean;
  lineWidth: number;
}

export interface ParameterDef {
  name: string;
  min: number;
  max: number;
  step: number;
  value: number;
}

export interface ViewState {
  mode: '2d' | '3d';
  xRange: [number, number];
  yRange: [number, number];
  zRange: [number, number];
  cameraAzimuth: number;
  cameraElevation: number;
  cameraDistance: number;
}

export interface AnalysisResult {
  zeros: Point2D[];
  extrema: Point2DWithType[];
  intersections: Point2D[];
  tangentLine: TangentLine | null;
  areaUnderCurve: number | null;
  volumeOfRevolution: number | null;
}

export interface Point2D {
  x: number;
  y: number;
}

export interface Point2DWithType {
  x: number;
  y: number;
  type: 'max' | 'min';
}

export interface TangentLine {
  point: [number, number];
  slope: number;
}

export interface ParseError {
  message: string;
  start: number;
  end: number;
}

export type ColorMap = 'viridis' | 'plasma' | 'coolwarm' | 'inferno' | 'magma' | 'cividis';

export interface RenderOptions {
  showGrid: boolean;
  showAxes: boolean;
  showDerivative: boolean;
  showIntegral: boolean;
  showAsymptotes: boolean;
  showContour: boolean;
  showContourProjection: boolean;
  colorMap: ColorMap;
  fillSurface: boolean;
  wireframe: boolean;
}

export type { ASTNode, BinaryOp, UnaryOp } from '@/engine/ast-types';
export type { Token, TokenType } from '@/engine/token-types';
