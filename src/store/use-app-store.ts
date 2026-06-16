import { create } from 'zustand';
import type { FunctionEntry, ParameterDef, ViewState, RenderOptions, ParseError, ColorMap, FunctionType } from '@/types';
import { compileExpression, extractParameters, type ASTNode } from '@/engine';
import { getDefaultColor, generateId } from '@/utils';
import type { PresetEntry } from '@/presets';

interface CompiledFunction {
  ast: ASTNode | null;
  astY?: ASTNode | null;
  astZ?: ASTNode | null;
  error: ParseError | null;
  errorY?: ParseError | null;
  errorZ?: ParseError | null;
  extractedParams: string[];
}

interface AppState {
  functions: FunctionEntry[];
  compiledFunctions: Record<string, CompiledFunction>;
  parameters: ParameterDef[];
  selectedFunctionId: string | null;

  viewState: ViewState;
  renderOptions: RenderOptions;

  analysisState: {
    showTangentAt: number | null;
    showNormalAt: number | null;
    integralRange: [number, number];
    selectedParamForAnimation: string | null;
    showZeros: boolean;
    showExtrema: boolean;
    showIntersections: boolean;
  };

  uiState: {
    showPresets: boolean;
    showAnalysis: boolean;
    presetsCategory: 'curves' | 'surfaces' | 'all';
  };

  addFunction: (type?: FunctionType, expression?: string) => void;
  removeFunction: (id: string) => void;
  updateFunction: (id: string, updates: Partial<FunctionEntry>) => void;
  compileFunction: (id: string) => void;
  setSelectedFunction: (id: string | null) => void;
  duplicateFunction: (id: string) => void;

  setParameter: (name: string, value: number) => void;
  setParameterRange: (name: string, min: number, max: number) => void;
  addParameter: (param: ParameterDef) => void;
  removeParameter: (name: string) => void;
  syncParametersFromPreset: (presetParams: ParameterDef[]) => void;

  setViewMode: (mode: '2d' | '3d') => void;
  setXRange: (range: [number, number]) => void;
  setYRange: (range: [number, number]) => void;
  setZRange: (range: [number, number]) => void;
  setCamera: (azimuth: number, elevation: number, distance: number) => void;

  setRenderOption: <K extends keyof RenderOptions>(key: K, value: RenderOptions[K]) => void;
  setColorMap: (cm: ColorMap) => void;

  setShowTangentAt: (x: number | null) => void;
  setShowNormalAt: (x: number | null) => void;
  setIntegralRange: (range: [number, number]) => void;
  setSelectedParamForAnimation: (param: string | null) => void;
  setShowZeros: (show: boolean) => void;
  setShowExtrema: (show: boolean) => void;
  setShowIntersections: (show: boolean) => void;

  togglePresets: () => void;
  toggleAnalysis: () => void;
  setPresetsCategory: (category: 'curves' | 'surfaces' | 'all') => void;

  loadPreset: (preset: PresetEntry) => void;

  resetAll: () => void;
  resetView: () => void;

  getParamValues: () => Record<string, number>;
}

const DEFAULT_VIEW_STATE: ViewState = {
  mode: '2d',
  xRange: [-10, 10],
  yRange: [-10, 10],
  zRange: [-10, 10],
  cameraAzimuth: 45,
  cameraElevation: 30,
  cameraDistance: 15,
};

const DEFAULT_RENDER_OPTIONS: RenderOptions = {
  showGrid: true,
  showAxes: true,
  showDerivative: false,
  showIntegral: false,
  showAsymptotes: false,
  showContour: false,
  showContourProjection: false,
  colorMap: 'viridis',
  fillSurface: true,
  wireframe: false,
};

const createInitialFunction = (): FunctionEntry => ({
  id: generateId(),
  type: 'cartesian',
  expression: 'sin(x)+x/3',
  color: getDefaultColor(0),
  visible: true,
  lineWidth: 2,
});

const compileFnEntry = (fn: FunctionEntry, paramValues: Record<string, number>): CompiledFunction => {
  const knownVars = new Set<string>(['x', 'y', 't', 'u', 'v', 'pi', 'e', ...Object.keys(paramValues)]);
  const resultX = compileExpression(fn.expression);
  const params = new Set<string>();
  if (resultX.ast) {
    for (const p of extractParameters(resultX.ast, knownVars)) params.add(p);
  }

  let resultY: CompiledFunction['errorY'] = undefined;
  let astY: CompiledFunction['astY'] = undefined;
  if (fn.expressionY) {
    const r = compileExpression(fn.expressionY);
    resultY = r.error;
    astY = r.ast;
    if (r.ast) {
      for (const p of extractParameters(r.ast, knownVars)) params.add(p);
    }
  }

  let resultZ: CompiledFunction['errorZ'] = undefined;
  let astZ: CompiledFunction['astZ'] = undefined;
  if (fn.expressionZ) {
    const r = compileExpression(fn.expressionZ);
    resultZ = r.error;
    astZ = r.ast;
    if (r.ast) {
      for (const p of extractParameters(r.ast, knownVars)) params.add(p);
    }
  }

  return {
    ast: resultX.ast,
    astY,
    astZ,
    error: resultX.error,
    errorY: resultY,
    errorZ: resultZ,
    extractedParams: Array.from(params),
  };
};

export const useAppStore = create<AppState>((set, get) => ({
  functions: [createInitialFunction()],
  compiledFunctions: {},
  parameters: [],
  selectedFunctionId: null,

  viewState: DEFAULT_VIEW_STATE,
  renderOptions: DEFAULT_RENDER_OPTIONS,

  analysisState: {
    showTangentAt: null,
    showNormalAt: null,
    integralRange: [0, 2 * Math.PI],
    selectedParamForAnimation: null,
    showZeros: true,
    showExtrema: true,
    showIntersections: true,
  },

  uiState: {
    showPresets: false,
    showAnalysis: false,
    presetsCategory: 'all',
  },

  addFunction: (type = 'cartesian', expression = '') => {
    const state = get();
    const color = getDefaultColor(state.functions.length);
    const newFn: FunctionEntry = {
      id: generateId(),
      type,
      expression: expression || getDefaultExpressionForType(type),
      color,
      visible: true,
      lineWidth: 2,
      ...getExtraExpressionsForType(type),
    };
    const compiled = compileFnEntry(newFn, get().getParamValues());
    set((s) => {
      const allParams = collectAllParameters([...s.functions, newFn], { ...s.compiledFunctions, [newFn.id]: compiled });
      const mergedParams = mergeParameters(s.parameters, allParams);
      return {
        functions: [...s.functions, newFn],
        compiledFunctions: { ...s.compiledFunctions, [newFn.id]: compiled },
        parameters: mergedParams,
        selectedFunctionId: newFn.id,
      };
    });
  },

  removeFunction: (id) => {
    set((s) => {
      const fns = s.functions.filter((f) => f.id !== id);
      const cf = { ...s.compiledFunctions };
      delete cf[id];
      const allParams = collectAllParameters(fns, cf);
      const mergedParams = mergeParameters(s.parameters, allParams);
      return {
        functions: fns,
        compiledFunctions: cf,
        parameters: mergedParams,
        selectedFunctionId: s.selectedFunctionId === id ? (fns[0]?.id ?? null) : s.selectedFunctionId,
      };
    });
  },

  updateFunction: (id, updates) => {
    set((s) => {
      const fns = s.functions.map((f) => (f.id === id ? { ...f, ...updates } : f));
      const targetFn = fns.find((f) => f.id === id);
      let newCompiled = s.compiledFunctions;
      let newParams = s.parameters;
      if (targetFn && (updates.expression !== undefined || updates.expressionY !== undefined || updates.expressionZ !== undefined || updates.type !== undefined)) {
        const compiled = compileFnEntry(targetFn, get().getParamValues());
        newCompiled = { ...s.compiledFunctions, [id]: compiled };
        const allParams = collectAllParameters(fns, newCompiled);
        newParams = mergeParameters(s.parameters, allParams);
      }
      return {
        functions: fns,
        compiledFunctions: newCompiled,
        parameters: newParams,
      };
    });
  },

  compileFunction: (id) => {
    const state = get();
    const fn = state.functions.find((f) => f.id === id);
    if (!fn) return;
    const compiled = compileFnEntry(fn, get().getParamValues());
    set((s) => {
      const newCf = { ...s.compiledFunctions, [id]: compiled };
      const allParams = collectAllParameters(s.functions, newCf);
      return {
        compiledFunctions: newCf,
        parameters: mergeParameters(s.parameters, allParams),
      };
    });
  },

  setSelectedFunction: (id) => set({ selectedFunctionId: id }),

  duplicateFunction: (id) => {
    const state = get();
    const fn = state.functions.find((f) => f.id === id);
    if (!fn) return;
    const newFn: FunctionEntry = {
      ...fn,
      id: generateId(),
      color: getDefaultColor(state.functions.length),
    };
    const compiled = compileFnEntry(newFn, get().getParamValues());
    set((s) => {
      const fns = [...s.functions, newFn];
      const cf = { ...s.compiledFunctions, [newFn.id]: compiled };
      const allParams = collectAllParameters(fns, cf);
      return {
        functions: fns,
        compiledFunctions: cf,
        parameters: mergeParameters(s.parameters, allParams),
        selectedFunctionId: newFn.id,
      };
    });
  },

  setParameter: (name, value) => {
    set((s) => ({
      parameters: s.parameters.map((p) => (p.name === name ? { ...p, value } : p)),
    }));
  },

  setParameterRange: (name, min, max) => {
    set((s) => ({
      parameters: s.parameters.map((p) => (p.name === name ? { ...p, min, max } : p)),
    }));
  },

  addParameter: (param) => {
    set((s) => {
      if (s.parameters.find((p) => p.name === param.name)) return s;
      return { parameters: [...s.parameters, param] };
    });
  },

  removeParameter: (name) => {
    set((s) => ({
      parameters: s.parameters.filter((p) => p.name !== name),
    }));
  },

  syncParametersFromPreset: (presetParams) => {
    set((s) => {
      const newParams: ParameterDef[] = [...s.parameters];
      for (const pp of presetParams) {
        const existing = newParams.find((p) => p.name === pp.name);
        if (existing) {
          Object.assign(existing, pp);
        } else {
          newParams.push(pp);
        }
      }
      return { parameters: newParams };
    });
  },

  setViewMode: (mode) => set((s) => ({ viewState: { ...s.viewState, mode } })),
  setXRange: (range) => set((s) => ({ viewState: { ...s.viewState, xRange: range } })),
  setYRange: (range) => set((s) => ({ viewState: { ...s.viewState, yRange: range } })),
  setZRange: (range) => set((s) => ({ viewState: { ...s.viewState, zRange: range } })),
  setCamera: (azimuth, elevation, distance) => set((s) => ({
    viewState: { ...s.viewState, cameraAzimuth: azimuth, cameraElevation: elevation, cameraDistance: distance },
  })),

  setRenderOption: (key, value) => set((s) => ({ renderOptions: { ...s.renderOptions, [key]: value } })),
  setColorMap: (cm) => set((s) => ({ renderOptions: { ...s.renderOptions, colorMap: cm } })),

  setShowTangentAt: (x) => set((s) => ({ analysisState: { ...s.analysisState, showTangentAt: x } })),
  setShowNormalAt: (x) => set((s) => ({ analysisState: { ...s.analysisState, showNormalAt: x } })),
  setIntegralRange: (range) => set((s) => ({ analysisState: { ...s.analysisState, integralRange: range } })),
  setSelectedParamForAnimation: (param) => set((s) => ({ analysisState: { ...s.analysisState, selectedParamForAnimation: param } })),
  setShowZeros: (show) => set((s) => ({ analysisState: { ...s.analysisState, showZeros: show } })),
  setShowExtrema: (show) => set((s) => ({ analysisState: { ...s.analysisState, showExtrema: show } })),
  setShowIntersections: (show) => set((s) => ({ analysisState: { ...s.analysisState, showIntersections: show } })),

  togglePresets: () => set((s) => ({ uiState: { ...s.uiState, showPresets: !s.uiState.showPresets } })),
  toggleAnalysis: () => set((s) => ({ uiState: { ...s.uiState, showAnalysis: !s.uiState.showAnalysis } })),
  setPresetsCategory: (category) => set((s) => ({ uiState: { ...s.uiState, presetsCategory: category } })),

  loadPreset: (preset) => {
    const newFns: FunctionEntry[] = [];
    const newFn: FunctionEntry = {
      id: generateId(),
      type: preset.type,
      expression: preset.expression,
      expressionY: preset.expressionY,
      expressionZ: preset.expressionZ,
      color: getDefaultColor(0),
      visible: true,
      lineWidth: 2,
    };
    newFns.push(newFn);
    const compiledFns: Record<string, CompiledFunction> = {};
    const pv: Record<string, number> = {};
    if (preset.parameters) {
      for (const p of preset.parameters) pv[p.name] = p.value;
    }
    for (const f of newFns) {
      compiledFns[f.id] = compileFnEntry(f, pv);
    }
    const presetParams = (preset.parameters || []).map((p) => ({ ...p }));

    set((s) => {
      const mergedParams = mergeParameters(
        presetParams.length > 0 ? presetParams : s.parameters,
        collectAllParameters(newFns, compiledFns)
      );
      const mode = preset.category === 'surface' ? '3d' : '2d';
      return {
        functions: newFns,
        compiledFunctions: compiledFns,
        parameters: mergedParams,
        selectedFunctionId: newFns[0].id,
        viewState: {
          ...s.viewState,
          mode,
          xRange: preset.ranges.x,
          yRange: preset.ranges.y,
          zRange: preset.ranges.z || s.viewState.zRange,
        },
      };
    });
  },

  resetAll: () => {
    const initialFn = createInitialFunction();
    const compiled = compileFnEntry(initialFn, {});
    set({
      functions: [initialFn],
      compiledFunctions: { [initialFn.id]: compiled },
      parameters: [],
      selectedFunctionId: initialFn.id,
      viewState: DEFAULT_VIEW_STATE,
      renderOptions: DEFAULT_RENDER_OPTIONS,
      analysisState: {
        showTangentAt: null,
        showNormalAt: null,
        integralRange: [0, 2 * Math.PI],
        selectedParamForAnimation: null,
        showZeros: true,
        showExtrema: true,
        showIntersections: true,
      },
    });
  },

  resetView: () => set((s) => ({ viewState: { ...DEFAULT_VIEW_STATE, mode: s.viewState.mode } })),

  getParamValues: () => {
    const result: Record<string, number> = {};
    for (const p of get().parameters) {
      result[p.name] = p.value;
    }
    return result;
  },
}));

function getDefaultExpressionForType(type: FunctionType): string {
  switch (type) {
    case 'cartesian': return 'sin(x)';
    case 'parametric': return 'cos(t)';
    case 'polar': return 'cos(2*t)';
    case 'implicit': return 'sin(x)*sin(y)-0.5';
    case 'surface': return 'sin(x)*cos(y)';
    case 'parametric-surface': return 'sin(u)*cos(v)';
    default: return '0';
  }
}

function getExtraExpressionsForType(type: FunctionType): Partial<FunctionEntry> {
  switch (type) {
    case 'parametric':
      return { expressionY: 'sin(t)' };
    case 'parametric-surface':
      return { expressionY: 'sin(u)*sin(v)', expressionZ: 'cos(u)' };
    default:
      return {};
  }
}

function collectAllParameters(
  functions: FunctionEntry[],
  compiledFunctions: Record<string, CompiledFunction>
): ParameterDef[] {
  const names = new Set<string>();
  for (const fn of functions) {
    const c = compiledFunctions[fn.id];
    if (c) {
      for (const p of c.extractedParams) names.add(p);
    }
  }
  const params: ParameterDef[] = [];
  for (const name of names) {
    params.push({ name, min: -10, max: 10, step: 0.1, value: 1 });
  }
  return params;
}

function mergeParameters(existing: ParameterDef[], discovered: ParameterDef[]): ParameterDef[] {
  const result: ParameterDef[] = [];
  const usedNames = new Set<string>();

  for (const e of existing) {
    if (discovered.find((d) => d.name === e.name)) {
      result.push({ ...e });
      usedNames.add(e.name);
    }
  }

  for (const d of discovered) {
    if (!usedNames.has(d.name)) {
      result.push({ ...d });
    }
  }

  result.sort((a, b) => a.name.localeCompare(b.name));
  return result;
}

export const initStore = () => {
  const state = useAppStore.getState();
  if (state.functions.length > 0 && Object.keys(state.compiledFunctions).length === 0) {
    const compiledFns: Record<string, CompiledFunction> = {};
    for (const f of state.functions) {
      compiledFns[f.id] = compileFnEntry(f, {});
    }
    const allParams = collectAllParameters(state.functions, compiledFns);
    useAppStore.setState({
      compiledFunctions: compiledFns,
      parameters: mergeParameters(state.parameters, allParams),
    });
  }
};
