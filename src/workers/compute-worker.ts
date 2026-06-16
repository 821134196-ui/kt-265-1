import type { ASTNode } from '@/engine';
import { evaluate } from '@/engine';
import { generateUniformGrid, generateAdaptiveGrid, sampleParametricCurve, sampleParametricSurface, samplePolar, extractContour } from '@/sampling';
import type { SampleGrid, ParametricSample, ParametricSurfaceSample, PolarSample, ContourLine } from '@/sampling';

interface EvalBatch1DReq {
  type: 'eval1d';
  ast: ASTNode;
  varName: string;
  values: number[];
  extraVars: Record<string, number>;
}

interface EvalBatch2DReq {
  type: 'eval2d';
  ast: ASTNode;
  varX: string;
  varY: string;
  xValues: number[];
  yValues: number[];
  extraVars: Record<string, number>;
}

interface GridReq {
  type: 'grid';
  mode: 'uniform' | 'adaptive';
  ast: ASTNode;
  xRange: [number, number];
  yRange: [number, number];
  resolution: number;
  maxResolution?: number;
  threshold?: number;
  extraVars: Record<string, number>;
}

interface ParametricReq {
  type: 'parametric2d' | 'parametric3d';
  astX: ASTNode;
  astY: ASTNode;
  astZ?: ASTNode;
  tRange?: [number, number];
  uRange?: [number, number];
  vRange?: [number, number];
  samples: number;
  uSamples?: number;
  vSamples?: number;
  extraVars: Record<string, number>;
}

interface PolarReq {
  type: 'polar';
  ast: ASTNode;
  thetaRange: [number, number];
  samples: number;
  extraVars: Record<string, number>;
}

interface ContourReq {
  type: 'contour';
  ast: ASTNode;
  xRange: [number, number];
  yRange: [number, number];
  resolution: number;
  levels: number[];
  extraVars: Record<string, number>;
}

type WorkerRequest =
  | EvalBatch1DReq
  | EvalBatch2DReq
  | GridReq
  | ParametricReq
  | PolarReq
  | ContourReq;

const ctx: Worker = self as any;

ctx.addEventListener('message', (e: MessageEvent<WorkerRequest & { id: number }>) => {
  const { id, ...req } = e.data;
  try {
    let result: any;
    switch (req.type) {
      case 'eval1d': {
        result = (req as EvalBatch1DReq).values.map((v) =>
          evaluate(req.ast, { ...req.extraVars, [req.varName]: v })
        );
        break;
      }
      case 'eval2d': {
        const r = req as EvalBatch2DReq;
        result = [];
        for (let j = 0; j < r.yValues.length; j++) {
          const row: number[] = [];
          for (let i = 0; i < r.xValues.length; i++) {
            row.push(evaluate(r.ast, { ...r.extraVars, [r.varX]: r.xValues[i], [r.varY]: r.yValues[j] }));
          }
          result.push(row);
        }
        break;
      }
      case 'grid': {
        const r = req as GridReq;
        const fn = (x: number, y: number) => evaluate(r.ast, { ...r.extraVars, x, y });
        if (r.mode === 'adaptive') {
          result = generateAdaptiveGrid(fn, r.xRange, r.yRange, r.resolution, r.maxResolution ?? 200, r.threshold ?? 0.5);
        } else {
          result = generateUniformGrid(fn, r.xRange, r.yRange, r.resolution);
        }
        break;
      }
      case 'parametric2d': {
        const r = req as ParametricReq;
        const xFn = (t: number) => evaluate(r.astX, { ...r.extraVars, t });
        const yFn = (t: number) => evaluate(r.astY, { ...r.extraVars, t });
        result = sampleParametricCurve(xFn, yFn, r.tRange!, r.samples);
        break;
      }
      case 'parametric3d': {
        const r = req as ParametricReq;
        const xFn = (u: number, v: number) => evaluate(r.astX, { ...r.extraVars, u, v });
        const yFn = (u: number, v: number) => evaluate(r.astY, { ...r.extraVars, u, v });
        const zFn = (u: number, v: number) => evaluate(r.astZ!, { ...r.extraVars, u, v });
        result = sampleParametricSurface(xFn, yFn, zFn, r.uRange!, r.vRange!, r.uSamples ?? r.samples, r.vSamples ?? r.samples);
        break;
      }
      case 'polar': {
        const r = req as PolarReq;
        const fn = (theta: number) => evaluate(r.ast, { ...r.extraVars, t: theta });
        result = samplePolar(fn, r.thetaRange, r.samples);
        break;
      }
      case 'contour': {
        const r = req as ContourReq;
        const fn = (x: number, y: number) => evaluate(r.ast, { ...r.extraVars, x, y });
        result = extractContour(fn, r.xRange, r.yRange, r.resolution, r.levels);
        break;
      }
    }
    ctx.postMessage({ id, success: true, data: result });
  } catch (error: any) {
    ctx.postMessage({ id, success: false, error: error?.message || String(error) });
  }
});

export {};
