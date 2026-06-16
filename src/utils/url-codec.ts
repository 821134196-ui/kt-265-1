import type { FunctionEntry, ParameterDef, ViewState, RenderOptions, FunctionType } from '@/types';

export interface ShareState {
  functions: FunctionEntry[];
  parameters: ParameterDef[];
  viewState: ViewState;
  renderOptions: RenderOptions;
}

export function encodeShareState(state: ShareState): string {
  try {
    const json = JSON.stringify(state);
    return btoa(unescape(encodeURIComponent(json)));
  } catch {
    return '';
  }
}

export function decodeShareState(encoded: string): ShareState | null {
  try {
    const json = decodeURIComponent(escape(atob(encoded)));
    const parsed = JSON.parse(json);
    return validateShareState(parsed);
  } catch {
    return null;
  }
}

function validateShareState(data: any): ShareState | null {
  if (!data || typeof data !== 'object') return null;

  const validTypes: FunctionType[] = [
    'cartesian', 'parametric', 'polar', 'implicit', 'surface', 'parametric-surface'
  ];

  const safeFunctions: FunctionEntry[] = [];
  if (Array.isArray(data.functions)) {
    for (const fn of data.functions) {
      if (
        typeof fn.id && typeof fn.expression === 'string' &&
        validTypes.includes(fn.type)
      ) {
        safeFunctions.push({
          id: fn.id,
          type: fn.type,
          expression: fn.expression,
          expressionY: typeof fn.expressionY,
          expressionZ: typeof fn.expressionZ,
          color: typeof fn.color === 'string' ? fn.color : '#00e5a0',
          visible: typeof fn.visible === 'boolean' ? fn.visible : true,
          lineWidth: typeof fn.lineWidth === 'number' ? fn.lineWidth : 2,
        });
      }
    }
  }

  const safeParams: ParameterDef[] = [];
  if (Array.isArray(data.parameters)) {
    for (const p of data.parameters) {
      if (
        typeof p.name === 'string' &&
        typeof p.min === 'number' &&
        typeof p.max === 'number' &&
        typeof p.step === 'number' &&
        typeof p.value === 'number'
      ) {
        safeParams.push(p);
      }
    }
  }

  const safeViewState: ViewState = {
    mode: data.viewState?.mode === '3d' ? '3d' : '2d',
    xRange: isValidRange(data.viewState?.xRange) ? data.viewState!.xRange : [-10, 10],
    yRange: isValidRange(data.viewState?.yRange) ? data.viewState!.yRange : [-10, 10],
    zRange: isValidRange(data.viewState?.zRange) ? data.viewState!.zRange : [-10, 10],
    cameraAzimuth: typeof data.viewState?.cameraAzimuth === 'number' ? data.viewState!.cameraAzimuth : 45,
    cameraElevation: typeof data.viewState?.cameraElevation === 'number' ? data.viewState!.cameraElevation : 30,
    cameraDistance: typeof data.viewState?.cameraDistance === 'number' ? data.viewState!.cameraDistance : 10,
  };

  const safeRenderOptions: RenderOptions = {
    showGrid: data.renderOptions?.showGrid !== false,
    showAxes: data.renderOptions?.showAxes !== false,
    showDerivative: data.renderOptions?.showDerivative ?? false,
    showIntegral: data.renderOptions?.showIntegral ?? false,
    showAsymptotes: data.renderOptions?.showAsymptotes ?? false,
    showContour: data.renderOptions?.showContour ?? false,
    showContourProjection: data.renderOptions?.showContourProjection ?? false,
    colorMap: data.renderOptions?.colorMap ?? 'viridis',
    fillSurface: data.renderOptions?.fillSurface !== false,
    wireframe: data.renderOptions?.wireframe ?? false,
  };

  return {
    functions: safeFunctions,
    parameters: safeParams,
    viewState: safeViewState,
    renderOptions: safeRenderOptions,
  };
}

function isValidRange(arr: any): arr is [number, number] {
  return Array.isArray(arr) &&
    arr.length === 2 &&
    typeof arr[0] === 'number' &&
    typeof arr[1] === 'number';
}

export function generateShareUrl(state: ShareState): string {
  const encoded = encodeShareState(state);
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}#state=${encoded}`;
}

export function parseShareUrl(): ShareState | null {
  const hash = window.location.hash;
  const match = hash.match(/state=([^&]+)/);
  if (!match) return null;
  return decodeShareState(match[1]);
}
