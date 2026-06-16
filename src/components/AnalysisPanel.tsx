import { useState, useMemo } from 'react';
import { ChevronUp, ChevronDown, Target, TrendingUp, Crosshair, Tangent, Calculator, RotateCcw, Eye, EyeOff, ZoomIn } from 'lucide-react';
import { useAppStore } from '@/store/use-app-store';
import { findZeros, findExtrema, findIntersections, computeTangentLine, computeNormalLine, simpsonIntegral, volumeOfRevolution } from '@/analysis';
import { formatNumber } from '@/utils';
import { evaluate } from '@/engine';
import type { ASTNode } from '@/engine';
import { cn } from '@/lib/utils';

export default function AnalysisPanel() {
  const {
    functions,
    compiledFunctions,
    selectedFunctionId,
    viewState,
    analysisState,
    uiState,
    toggleAnalysis,
    setShowTangentAt,
    setShowNormalAt,
    setIntegralRange,
    setShowZeros,
    setShowExtrema,
    setShowIntersections,
    setXRange,
    setYRange,
    getParamValues,
  } = useAppStore();

  const [tangentInput, setTangentInput] = useState<string>('0');
  const [normalInput, setNormalInput] = useState<string>('0');
  const [integralFrom, setIntegralFrom] = useState<string>(analysisState.integralRange[0].toString());
  const [integralTo, setIntegralTo] = useState<string>(analysisState.integralRange[1].toString());

  const selectedFunction = functions.find((f) => f.id === selectedFunctionId);
  const selectedCompiled = selectedFunctionId ? compiledFunctions[selectedFunctionId] : null;

  const paramValues = useMemo(() => getParamValues(), [getParamValues, functions]);

  const createEvaluator = useMemo(() => {
    return (ast: ASTNode | null | undefined) => {
      if (!ast) return null;
      return (x: number) => {
        try {
          return evaluate(ast, { x, ...paramValues });
        } catch {
          return NaN;
        }
      };
    };
  }, [paramValues]);

  const selectedEvaluator = selectedCompiled ? createEvaluator(selectedCompiled.ast) : null;

  const zeros = useMemo(() => {
    if (!selectedEvaluator || selectedFunction?.type !== 'cartesian') return [];
    return findZeros(selectedEvaluator, viewState.xRange);
  }, [selectedEvaluator, selectedFunction?.type, viewState.xRange]);

  const extrema = useMemo(() => {
    if (!selectedEvaluator || selectedFunction?.type !== 'cartesian') return [];
    return findExtrema(selectedEvaluator, viewState.xRange);
  }, [selectedEvaluator, selectedFunction?.type, viewState.xRange]);

  const cartesianFunctions = useMemo(() => {
    return functions.filter((f) => f.type === 'cartesian' && compiledFunctions[f.id]?.ast);
  }, [functions, compiledFunctions]);

  const intersections = useMemo(() => {
    if (cartesianFunctions.length < 2) return [];
    const results: Array<{ x: number; y: number; pair: string }> = [];
    for (let i = 0; i < cartesianFunctions.length; i++) {
      for (let j = i + 1; j < cartesianFunctions.length; j++) {
        const fn1 = createEvaluator(compiledFunctions[cartesianFunctions[i].id]?.ast);
        const fn2 = createEvaluator(compiledFunctions[cartesianFunctions[j].id]?.ast);
        if (fn1 && fn2) {
          const pts = findIntersections(fn1, fn2, viewState.xRange);
          for (const pt of pts) {
            results.push({ ...pt, pair: `${cartesianFunctions[i].id.slice(0, 4)} & ${cartesianFunctions[j].id.slice(0, 4)}` });
          }
        }
      }
    }
    return results;
  }, [cartesianFunctions, compiledFunctions, createEvaluator, viewState.xRange]);

  const tangentResult = useMemo(() => {
    if (!selectedEvaluator || selectedFunction?.type !== 'cartesian' || analysisState.showTangentAt === null) return null;
    return computeTangentLine(selectedEvaluator, analysisState.showTangentAt);
  }, [selectedEvaluator, selectedFunction?.type, analysisState.showTangentAt]);

  const normalResult = useMemo(() => {
    if (!selectedEvaluator || selectedFunction?.type !== 'cartesian' || analysisState.showNormalAt === null) return null;
    return computeNormalLine(selectedEvaluator, analysisState.showNormalAt);
  }, [selectedEvaluator, selectedFunction?.type, analysisState.showNormalAt]);

  const integralResult = useMemo(() => {
    if (!selectedEvaluator || selectedFunction?.type !== 'cartesian') return null;
    try {
      return simpsonIntegral(selectedEvaluator, analysisState.integralRange[0], analysisState.integralRange[1]);
    } catch {
      return null;
    }
  }, [selectedEvaluator, selectedFunction?.type, analysisState.integralRange]);

  const volumeResult = useMemo(() => {
    if (!selectedEvaluator || selectedFunction?.type !== 'cartesian') return null;
    try {
      return volumeOfRevolution(selectedEvaluator, analysisState.integralRange[0], analysisState.integralRange[1]);
    } catch {
      return null;
    }
  }, [selectedEvaluator, selectedFunction?.type, analysisState.integralRange]);

  const focusOnPoint = (x: number, y: number) => {
    const span = Math.max(viewState.xRange[1] - viewState.xRange[0], viewState.yRange[1] - viewState.yRange[0]) / 4;
    setXRange([x - span, x + span]);
    setYRange([y - span, y + span]);
  };

  const handleTangentApply = () => {
    const val = parseFloat(tangentInput);
    if (!isNaN(val)) setShowTangentAt(val);
  };

  const handleNormalApply = () => {
    const val = parseFloat(normalInput);
    if (!isNaN(val)) setShowNormalAt(val);
  };

  const handleIntegralApply = () => {
    const from = parseFloat(integralFrom);
    const to = parseFloat(integralTo);
    if (!isNaN(from) && !isNaN(to) && from < to) {
      setIntegralRange([from, to]);
    }
  };

  const isOpen = uiState.showAnalysis;
  const is2DCartesian = selectedFunction?.type === 'cartesian';

  const formatTangentEquation = (t: { point: [number, number]; slope: number }) => {
    const [a, fa] = t.point;
    const m = t.slope;
    if (!isFinite(m)) return `x = ${formatNumber(a)}`;
    const b = fa - m * a;
    if (Math.abs(b) < 1e-15) return `y = ${formatNumber(m)}x`;
    return `y = ${formatNumber(m)}x + ${formatNumber(b)}`;
  };

  const formatNormalEquation = (n: { point: [number, number]; slope: number }) => {
    const [a, fa] = n.point;
    const m = n.slope;
    if (!isFinite(m)) return `x = ${formatNumber(a)}`;
    if (Math.abs(m) < 1e-15) return `y = ${formatNumber(fa)}`;
    const b = fa - m * a;
    if (Math.abs(b) < 1e-15) return `y = ${formatNumber(m)}x`;
    return `y = ${formatNumber(m)}x + ${formatNumber(b)}`;
  };

  return (
    <div className={cn(
      'fixed left-1/2 -translate-x-1/2 w-[min(900px,95vw)] transition-all duration-300 z-40',
      isOpen ? 'bottom-0' : '-bottom-[calc(100%-44px)]'
    )}>
      <div className="bg-slate-900/95 backdrop-blur-md border border-cyan-500/30 rounded-t-xl shadow-2xl shadow-cyan-500/10">
        <button
          onClick={toggleAnalysis}
          className="w-full flex items-center justify-between px-5 py-3 hover:bg-slate-800/50 transition-colors rounded-t-xl border-b border-cyan-500/20"
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center">
              <TrendingUp size={18} className="text-white" />
            </div>
            <div className="text-left">
              <h3 className="text-cyan-100 font-semibold text-sm">数值分析面板</h3>
              <p className="text-cyan-400/60 text-xs">
                {selectedFunction ? `当前选中: ${selectedFunction.expression.slice(0, 30)}${selectedFunction.expression.length > 30 ? '...' : ''}` : '请选择一个函数'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-cyan-400/80 text-xs px-2 py-1 bg-cyan-500/10 rounded">
              {is2DCartesian ? '2D 分析模式' : selectedFunction ? '仅支持笛卡尔函数' : '未选中'}
            </span>
            {isOpen ? <ChevronDown size={20} className="text-cyan-400" /> : <ChevronUp size={20} className="text-cyan-400" />}
          </div>
        </button>

        <div className="max-h-[60vh] overflow-y-auto p-5 space-y-5">
          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => setShowZeros(!analysisState.showZeros)}
              className={cn(
                'flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs transition-all',
                analysisState.showZeros
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  : 'bg-slate-800 text-slate-400 border border-slate-700 hover:border-slate-600'
              )}
            >
              {analysisState.showZeros ? <Eye size={14} /> : <EyeOff size={14} />}
              显示零点
            </button>
            <button
              onClick={() => setShowExtrema(!analysisState.showExtrema)}
              className={cn(
                'flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs transition-all',
                analysisState.showExtrema
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                  : 'bg-slate-800 text-slate-400 border border-slate-700 hover:border-slate-600'
              )}
            >
              {analysisState.showExtrema ? <Eye size={14} /> : <EyeOff size={14} />}
              显示极值
            </button>
            <button
              onClick={() => setShowIntersections(!analysisState.showIntersections)}
              className={cn(
                'flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs transition-all',
                analysisState.showIntersections
                  ? 'bg-pink-500/20 text-pink-300 border border-pink-500/40'
                  : 'bg-slate-800 text-slate-400 border border-slate-700 hover:border-slate-600'
              )}
            >
              {analysisState.showIntersections ? <Eye size={14} /> : <EyeOff size={14} />}
              显示交点
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-slate-800/60 rounded-xl p-4 border border-emerald-500/20">
              <div className="flex items-center gap-2 mb-3">
                <Target size={16} className="text-emerald-400" />
                <h4 className="text-emerald-300 font-medium text-sm">零点列表</h4>
                <span className="text-emerald-400/60 text-xs ml-auto">{zeros.length} 个</span>
              </div>
              {zeros.length === 0 ? (
                <p className="text-slate-500 text-xs">未找到零点</p>
              ) : (
                <div className="space-y-1 max-h-32 overflow-y-auto">
                  {zeros.slice(0, 20).map((z, i) => (
                    <button
                      key={i}
                      onClick={() => focusOnPoint(z.x, z.y)}
                      className="w-full flex items-center justify-between px-3 py-1.5 rounded-lg bg-slate-700/50 hover:bg-emerald-500/10 hover:border-emerald-500/30 border border-transparent transition-all text-left group"
                    >
                      <span className="text-slate-300 text-xs font-mono">
                        ({formatNumber(z.x)}, {formatNumber(z.y)})
                      </span>
                      <ZoomIn size={12} className="text-slate-500 group-hover:text-emerald-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </button>
                  ))}
                  {zeros.length > 20 && (
                    <p className="text-slate-500 text-xs text-center py-1">... 仅显示前 20 个</p>
                  )}
                </div>
              )}
            </div>

            <div className="bg-slate-800/60 rounded-xl p-4 border border-amber-500/20">
              <div className="flex items-center gap-2 mb-3">
                <TrendingUp size={16} className="text-amber-400" />
                <h4 className="text-amber-300 font-medium text-sm">极值列表</h4>
                <span className="text-amber-400/60 text-xs ml-auto">{extrema.length} 个</span>
              </div>
              {extrema.length === 0 ? (
                <p className="text-slate-500 text-xs">未找到极值</p>
              ) : (
                <div className="space-y-1 max-h-32 overflow-y-auto">
                  {extrema.slice(0, 20).map((e, i) => (
                    <button
                      key={i}
                      onClick={() => focusOnPoint(e.x, e.y)}
                      className="w-full flex items-center justify-between px-3 py-1.5 rounded-lg bg-slate-700/50 hover:bg-amber-500/10 hover:border-amber-500/30 border border-transparent transition-all text-left group"
                    >
                      <div className="flex items-center gap-2">
                        <span className={cn(
                          'px-1.5 py-0.5 rounded text-[10px] font-bold',
                          e.type === 'max' ? 'bg-red-500/30 text-red-300' : 'bg-blue-500/30 text-blue-300'
                        )}>
                          {e.type === 'max' ? 'MAX' : 'MIN'}
                        </span>
                        <span className="text-slate-300 text-xs font-mono">
                          ({formatNumber(e.x)}, {formatNumber(e.y)})
                        </span>
                      </div>
                      <ZoomIn size={12} className="text-slate-500 group-hover:text-amber-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </button>
                  ))}
                  {extrema.length > 20 && (
                    <p className="text-slate-500 text-xs text-center py-1">... 仅显示前 20 个</p>
                  )}
                </div>
              )}
            </div>

            <div className="bg-slate-800/60 rounded-xl p-4 border border-pink-500/20">
              <div className="flex items-center gap-2 mb-3">
                <Crosshair size={16} className="text-pink-400" />
                <h4 className="text-pink-300 font-medium text-sm">函数交点</h4>
                <span className="text-pink-400/60 text-xs ml-auto">{intersections.length} 个</span>
              </div>
              {cartesianFunctions.length < 2 ? (
                <p className="text-slate-500 text-xs">需要至少 2 个笛卡尔函数</p>
              ) : intersections.length === 0 ? (
                <p className="text-slate-500 text-xs">未找到交点</p>
              ) : (
                <div className="space-y-1 max-h-32 overflow-y-auto">
                  {intersections.slice(0, 20).map((pt, i) => (
                    <button
                      key={i}
                      onClick={() => focusOnPoint(pt.x, pt.y)}
                      className="w-full flex items-center justify-between px-3 py-1.5 rounded-lg bg-slate-700/50 hover:bg-pink-500/10 hover:border-pink-500/30 border border-transparent transition-all text-left group"
                    >
                      <div className="flex flex-col">
                        <span className="text-slate-300 text-xs font-mono">
                          ({formatNumber(pt.x)}, {formatNumber(pt.y)})
                        </span>
                        <span className="text-pink-400/50 text-[10px]">{pt.pair}</span>
                      </div>
                      <ZoomIn size={12} className="text-slate-500 group-hover:text-pink-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </button>
                  ))}
                  {intersections.length > 20 && (
                    <p className="text-slate-500 text-xs text-center py-1">... 仅显示前 20 个</p>
                  )}
                </div>
              )}
            </div>

            <div className="bg-slate-800/60 rounded-xl p-4 border border-violet-500/20">
              <div className="flex items-center gap-2 mb-3">
                <Tangent size={16} className="text-violet-400" />
                <h4 className="text-violet-300 font-medium text-sm">切线 / 法线</h4>
              </div>
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <label className="text-violet-400/70 text-[11px] flex items-center gap-1">
                    切线 · x =
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      step="any"
                      value={tangentInput}
                      onChange={(e) => setTangentInput(e.target.value)}
                      className="flex-1 bg-slate-900/80 border border-slate-700 focus:border-violet-500/50 rounded-lg px-3 py-1.5 text-xs text-slate-200 outline-none font-mono transition-colors"
                      placeholder="输入 x 值"
                    />
                    <button
                      onClick={handleTangentApply}
                      className="px-3 py-1.5 bg-violet-500/20 hover:bg-violet-500/30 text-violet-300 rounded-lg text-xs border border-violet-500/30 transition-colors"
                    >
                      应用
                    </button>
                    {analysisState.showTangentAt !== null && (
                      <button
                        onClick={() => setShowTangentAt(null)}
                        className="px-2 py-1.5 bg-slate-700 hover:bg-slate-600 text-slate-400 rounded-lg text-xs transition-colors"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                  {tangentResult && (
                    <div className="bg-violet-500/10 rounded-lg px-3 py-2 border border-violet-500/20">
                      <p className="text-violet-200 text-xs font-mono">{formatTangentEquation(tangentResult)}</p>
                      <p className="text-violet-400/60 text-[10px] mt-1">
                        切点 ({formatNumber(tangentResult.point[0])}, {formatNumber(tangentResult.point[1])}) · 斜率 {formatNumber(tangentResult.slope)}
                      </p>
                    </div>
                  )}
                </div>
                <div className="space-y-1.5">
                  <label className="text-violet-400/70 text-[11px] flex items-center gap-1">
                    法线 · x =
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      step="any"
                      value={normalInput}
                      onChange={(e) => setNormalInput(e.target.value)}
                      className="flex-1 bg-slate-900/80 border border-slate-700 focus:border-violet-500/50 rounded-lg px-3 py-1.5 text-xs text-slate-200 outline-none font-mono transition-colors"
                      placeholder="输入 x 值"
                    />
                    <button
                      onClick={handleNormalApply}
                      className="px-3 py-1.5 bg-violet-500/20 hover:bg-violet-500/30 text-violet-300 rounded-lg text-xs border border-violet-500/30 transition-colors"
                    >
                      应用
                    </button>
                    {analysisState.showNormalAt !== null && (
                      <button
                        onClick={() => setShowNormalAt(null)}
                        className="px-2 py-1.5 bg-slate-700 hover:bg-slate-600 text-slate-400 rounded-lg text-xs transition-colors"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                  {normalResult && (
                    <div className="bg-violet-500/10 rounded-lg px-3 py-2 border border-violet-500/20">
                      <p className="text-violet-200 text-xs font-mono">{formatNormalEquation(normalResult)}</p>
                      <p className="text-violet-400/60 text-[10px] mt-1">
                        法线点 ({formatNumber(normalResult.point[0])}, {formatNumber(normalResult.point[1])}) · 斜率 {formatNumber(normalResult.slope)}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="bg-slate-800/60 rounded-xl p-4 border border-cyan-500/20">
              <div className="flex items-center gap-2 mb-3">
                <Calculator size={16} className="text-cyan-400" />
                <h4 className="text-cyan-300 font-medium text-sm">积分面积（辛普森法）</h4>
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="text-cyan-400/60 text-xs">区间:</span>
                  <input
                    type="number"
                    step="any"
                    value={integralFrom}
                    onChange={(e) => setIntegralFrom(e.target.value)}
                    className="w-20 bg-slate-900/80 border border-slate-700 focus:border-cyan-500/50 rounded-lg px-2 py-1.5 text-xs text-slate-200 outline-none font-mono transition-colors"
                  />
                  <span className="text-slate-500 text-xs">~</span>
                  <input
                    type="number"
                    step="any"
                    value={integralTo}
                    onChange={(e) => setIntegralTo(e.target.value)}
                    className="w-20 bg-slate-900/80 border border-slate-700 focus:border-cyan-500/50 rounded-lg px-2 py-1.5 text-xs text-slate-200 outline-none font-mono transition-colors"
                  />
                  <button
                    onClick={handleIntegralApply}
                    className="ml-auto px-3 py-1.5 bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 rounded-lg text-xs border border-cyan-500/30 transition-colors"
                  >
                    应用
                  </button>
                </div>
                <div className="bg-cyan-500/10 rounded-lg px-4 py-3 border border-cyan-500/20 text-center">
                  <p className="text-cyan-400/60 text-[11px] mb-1">∫ f(x) dx =</p>
                  <p className="text-cyan-200 text-lg font-bold font-mono">
                    {integralResult !== null ? formatNumber(integralResult) : '—'}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-slate-800/60 rounded-xl p-4 border border-indigo-500/20">
              <div className="flex items-center gap-2 mb-3">
                <RotateCcw size={16} className="text-indigo-400" />
                <h4 className="text-indigo-300 font-medium text-sm">旋转体体积（绕 X 轴）</h4>
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="text-indigo-400/60 text-xs">
                    区间: [{formatNumber(analysisState.integralRange[0])}, {formatNumber(analysisState.integralRange[1])}]
                  </span>
                  <span className="text-slate-500 text-[10px] ml-auto">使用积分区间</span>
                </div>
                <div className="bg-indigo-500/10 rounded-lg px-4 py-3 border border-indigo-500/20 text-center">
                  <p className="text-indigo-400/60 text-[11px] mb-1">V = π ∫ f(x)² dx =</p>
                  <p className="text-indigo-200 text-lg font-bold font-mono">
                    {volumeResult !== null ? formatNumber(volumeResult) : '—'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
