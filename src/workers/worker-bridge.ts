import type { ASTNode } from '@/engine';
import type { SampleGrid, ParametricSample, ParametricSurfaceSample, PolarSample, ContourLine } from '@/sampling';

let workerInstance: Worker | null = null;
let messageId = 0;
const pendingRequests = new Map<number, { resolve: (v: any) => void; reject: (e: any) => void }>();
let workerAvailable = true;

function getWorker(): Worker | null {
  if (typeof window === 'undefined') return null;

  try {
    if (!workerInstance) {
      workerInstance = new Worker(
        new URL('./compute-worker.ts', import.meta.url),
        { type: 'module' }
      );
      workerInstance.addEventListener('message', (e) => {
        const { id, success, data, error } = e.data;
        const pending = pendingRequests.get(id);
        if (pending) {
          pendingRequests.delete(id);
          if (success) {
            pending.resolve(data);
          } else {
            pending.reject(new Error(error || 'Worker error'));
          }
        }
      });
      workerInstance.addEventListener('error', (e) => {
        console.warn('Compute worker error:', e.message);
        workerAvailable = false;
      });
    }
    return workerInstance;
  } catch (e) {
    console.warn('Web Worker not available, falling back to main thread');
    workerAvailable = false;
    return null;
  }
}

function sendRequest<T>(payload: any): Promise<T> {
  const w = getWorker();
  if (!w || !workerAvailable) {
    return Promise.reject(new Error('Worker unavailable'));
  }
  return new Promise<T>((resolve, reject) => {
    const id = messageId++;
    pendingRequests.set(id, { resolve, reject });
    w.postMessage({ id, ...payload });

    setTimeout(() => {
      if (pendingRequests.has(id)) {
        pendingRequests.delete(id);
        reject(new Error('Worker timeout'));
      }
    }, 30000);
  });
}

export const WorkerBridge = {
  isAvailable(): boolean {
    return workerAvailable && !!getWorker();
  },

  terminate(): void {
    if (workerInstance) {
      workerInstance.terminate();
      workerInstance = null;
    }
    pendingRequests.clear();
  },

  async eval1D(
    ast: ASTNode,
    varName: string,
    values: number[],
    extraVars: Record<string, number> = {}
  ): Promise<number[]> {
    return sendRequest<number[]>({
      type: 'eval1d',
      ast,
      varName,
      values,
      extraVars,
    });
  },

  async eval2D(
    ast: ASTNode,
    varX: string,
    varY: string,
    xValues: number[],
    yValues: number[],
    extraVars: Record<string, number> = {}
  ): Promise<number[][]> {
    return sendRequest<number[][]>({
      type: 'eval2d',
      ast,
      varX,
      varY,
      xValues,
      yValues,
      extraVars,
    });
  },

  async generateGrid(
    ast: ASTNode,
    mode: 'uniform' | 'adaptive',
    xRange: [number, number],
    yRange: [number, number],
    resolution: number,
    extraVars: Record<string, number> = {},
    maxResolution?: number,
    threshold?: number
  ): Promise<SampleGrid> {
    return sendRequest<SampleGrid>({
      type: 'grid',
      mode,
      ast,
      xRange,
      yRange,
      resolution,
      maxResolution,
      threshold,
      extraVars,
    });
  },

  async sampleParametric2D(
    astX: ASTNode,
    astY: ASTNode,
    tRange: [number, number],
    samples: number,
    extraVars: Record<string, number> = {}
  ): Promise<ParametricSample> {
    return sendRequest<ParametricSample>({
      type: 'parametric2d',
      astX,
      astY,
      tRange,
      samples,
      extraVars,
    });
  },

  async sampleParametric3D(
    astX: ASTNode,
    astY: ASTNode,
    astZ: ASTNode,
    uRange: [number, number],
    vRange: [number, number],
    uSamples: number,
    vSamples: number,
    extraVars: Record<string, number> = {}
  ): Promise<ParametricSurfaceSample> {
    return sendRequest<ParametricSurfaceSample>({
      type: 'parametric3d',
      astX,
      astY,
      astZ,
      uRange,
      vRange,
      uSamples,
      vSamples,
      extraVars,
    });
  },

  async samplePolar(
    ast: ASTNode,
    thetaRange: [number, number],
    samples: number,
    extraVars: Record<string, number> = {}
  ): Promise<PolarSample> {
    return sendRequest<PolarSample>({
      type: 'polar',
      ast,
      thetaRange,
      samples,
      extraVars,
    });
  },

  async extractContour(
    ast: ASTNode,
    xRange: [number, number],
    yRange: [number, number],
    resolution: number,
    levels: number[],
    extraVars: Record<string, number> = {}
  ): Promise<ContourLine[]> {
    return sendRequest<ContourLine[]>({
      type: 'contour',
      ast,
      xRange,
      yRange,
      resolution,
      levels,
      extraVars,
    });
  },
};
