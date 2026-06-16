import { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, Repeat, Sliders, ChevronDown, ChevronUp, Timer, Zap } from 'lucide-react';
import { useAppStore } from '@/store/use-app-store';
import { useParameterAnimator } from '@/hooks/use-animation';
import { formatNumber } from '@/utils';
import { cn } from '@/lib/utils';

export default function AnimationControls() {
  const {
    parameters,
    analysisState,
    uiState,
    setSelectedParamForAnimation,
    setParameter,
  } = useAppStore();

  const { start, stop, isAnimating, animatingParam } = useParameterAnimator();

  const [isCollapsed, setIsCollapsed] = useState(false);
  const [fromValue, setFromValue] = useState<string>('-5');
  const [toValue, setToValue] = useState<string>('5');
  const [duration, setDuration] = useState<number>(3);
  const [loopEnabled, setLoopEnabled] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);

  const animationFrameRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const currentValueRef = useRef<number>(0);

  const selectedParam = parameters.find((p) => p.name === analysisState.selectedParamForAnimation);

  useEffect(() => {
    if (selectedParam) {
      const span = selectedParam.max - selectedParam.min;
      setFromValue(formatNumber(selectedParam.min + span * 0.2));
      setToValue(formatNumber(selectedParam.min + span * 0.8));
    }
  }, [analysisState.selectedParamForAnimation]);

  const updateProgress = useCallback(() => {
    if (!startTimeRef.current) return;
    const elapsed = performance.now() - startTimeRef.current;
    const durMs = duration * 1000;
    const t = Math.min(elapsed / durMs, 1);
    setProgress(t * 100);

    if (t < 1) {
      animationFrameRef.current = requestAnimationFrame(updateProgress);
    } else if (loopEnabled) {
      startTimeRef.current = performance.now();
      startAnimationInternal(true);
    } else {
      setProgress(0);
      startTimeRef.current = 0;
    }
  }, [duration, loopEnabled]);

  const startAnimationInternal = useCallback((isRestart = false) => {
    if (!analysisState.selectedParamForAnimation) return;
    const from = parseFloat(fromValue);
    const to = parseFloat(toValue);
    if (isNaN(from) || isNaN(to)) return;

    const durMs = duration * 1000;

    if (!isRestart) {
      startTimeRef.current = performance.now();
    }

    start(
      analysisState.selectedParamForAnimation,
      from,
      to,
      durMs,
      (value) => {
        currentValueRef.current = value;
        setParameter(analysisState.selectedParamForAnimation!, value);
      }
    );

    if (!isRestart) {
      setProgress(0);
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = requestAnimationFrame(updateProgress);
    }
  }, [analysisState.selectedParamForAnimation, fromValue, toValue, duration, start, setParameter, updateProgress]);

  const handlePlayPause = () => {
    if (isAnimating) {
      stop();
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
      startTimeRef.current = 0;
      setProgress(0);
    } else {
      startAnimationInternal();
    }
  };

  useEffect(() => {
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, []);

  const canAnimate = parameters.length > 0 && analysisState.selectedParamForAnimation && !isNaN(parseFloat(fromValue)) && !isNaN(parseFloat(toValue));

  if (parameters.length === 0) return null;

  const bottomOffset = uiState.showAnalysis ? 'bottom-12' : 'bottom-4';

  return (
    <div className={cn(
      'fixed left-1/2 -translate-x-1/2 z-35 transition-all duration-300',
      bottomOffset,
      'w-[min(680px,94vw)]'
    )}>
      <div className={cn(
        'bg-slate-900/95 backdrop-blur-md rounded-2xl border shadow-2xl transition-all',
        isCollapsed
          ? 'border-cyan-500/20 shadow-cyan-500/5'
          : 'border-cyan-500/30 shadow-cyan-500/15'
      )}>
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="w-full flex items-center justify-between px-4 py-2.5 hover:bg-slate-800/40 transition-colors rounded-t-2xl border-b border-slate-800/60"
        >
          <div className="flex items-center gap-3">
            <div className={cn(
              'w-8 h-8 rounded-lg flex items-center justify-center transition-colors',
              isAnimating
                ? 'bg-gradient-to-br from-emerald-500 to-teal-600 animate-pulse'
                : 'bg-gradient-to-br from-cyan-500 to-blue-600'
            )}>
              <Sliders size={16} className="text-white" />
            </div>
            <div className="text-left">
              <h4 className="text-cyan-100 font-semibold text-xs">参数动画控制</h4>
              <p className="text-cyan-400/60 text-[10px]">
                {analysisState.selectedParamForAnimation
                  ? `当前参数: ${analysisState.selectedParamForAnimation}`
                  : '请选择要动画的参数'}
                {isAnimating && (
                  <span className="ml-2 text-emerald-400">
                    · 播放中 {formatNumber(currentValueRef.current, 4)}
                  </span>
                )}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {animatingParam && (
              <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 text-[10px] border border-emerald-500/30">
                <Zap size={10} />
                LIVE
              </span>
            )}
            {isCollapsed ? (
              <ChevronUp size={18} className="text-cyan-400" />
            ) : (
              <ChevronDown size={18} className="text-cyan-400" />
            )}
          </div>
        </button>

        {!isCollapsed && (
          <div className="p-4 space-y-4">
            <div className="grid grid-cols-12 gap-3 items-end">
              <div className="col-span-4">
                <label className="text-cyan-400/70 text-[11px] mb-1.5 flex items-center gap-1">
                  <Sliders size={11} />
                  选择参数
                </label>
                <div className="relative">
                  <select
                    value={analysisState.selectedParamForAnimation || ''}
                    onChange={(e) => setSelectedParamForAnimation(e.target.value || null)}
                    className="w-full appearance-none bg-slate-800/80 border border-slate-700 focus:border-cyan-500/50 rounded-xl px-3 py-2 text-xs text-slate-200 outline-none transition-colors pr-8 cursor-pointer"
                  >
                    <option value="" className="bg-slate-800">-- 选择参数 --</option>
                    {parameters.map((p) => (
                      <option key={p.name} value={p.name} className="bg-slate-800">
                        {p.name} (当前: {formatNumber(p.value, 3)})
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
                </div>
              </div>

              <div className="col-span-2">
                <label className="text-cyan-400/70 text-[11px] mb-1.5 block">起始值</label>
                <input
                  type="number"
                  step="any"
                  value={fromValue}
                  onChange={(e) => setFromValue(e.target.value)}
                  disabled={!analysisState.selectedParamForAnimation}
                  className="w-full bg-slate-800/80 border border-slate-700 focus:border-cyan-500/50 rounded-xl px-3 py-2 text-xs text-slate-200 outline-none font-mono transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                />
              </div>

              <div className="col-span-2">
                <label className="text-cyan-400/70 text-[11px] mb-1.5 block">结束值</label>
                <input
                  type="number"
                  step="any"
                  value={toValue}
                  onChange={(e) => setToValue(e.target.value)}
                  disabled={!analysisState.selectedParamForAnimation}
                  className="w-full bg-slate-800/80 border border-slate-700 focus:border-cyan-500/50 rounded-xl px-3 py-2 text-xs text-slate-200 outline-none font-mono transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                />
              </div>

              <div className="col-span-4">
                <label className="text-cyan-400/70 text-[11px] mb-1.5 flex items-center justify-between">
                  <span className="flex items-center gap-1">
                    <Timer size={11} />
                    时长
                  </span>
                  <span className="text-cyan-300 font-mono font-semibold">{formatNumber(duration, 2)}s</span>
                </label>
                <input
                  type="range"
                  min="0.5"
                  max="10"
                  step="0.1"
                  value={duration}
                  onChange={(e) => setDuration(parseFloat(e.target.value))}
                  className="w-full h-2 appearance-none bg-slate-700/80 rounded-full cursor-pointer accent-cyan-500 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-gradient-to-br [&::-webkit-slider-thumb]:from-cyan-400 [&::-webkit-slider-thumb]:to-blue-500 [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-slate-900 [&::-webkit-slider-thumb]:shadow-lg [&::-webkit-slider-thumb]:shadow-cyan-500/30"
                />
              </div>
            </div>

            <div className="relative">
              <div className="h-2 bg-slate-800/80 rounded-full overflow-hidden border border-slate-700/60">
                <div
                  className={cn(
                    'h-full rounded-full transition-all duration-100 relative',
                    isAnimating
                      ? 'bg-gradient-to-r from-emerald-400 via-cyan-400 to-blue-500 animate-pulse'
                      : 'bg-gradient-to-r from-cyan-500 to-blue-500'
                  )}
                  style={{ width: `${progress}%` }}
                >
                  {isAnimating && (
                    <div className="absolute inset-0 bg-white/20 animate-pulse rounded-full" />
                  )}
                </div>
              </div>
              <div className="absolute -top-1 left-0 right-0 flex justify-between text-[9px] text-slate-500 font-mono px-0.5">
                <span>0%</span>
                <span>50%</span>
                <span>100%</span>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setLoopEnabled(!loopEnabled)}
                  className={cn(
                    'flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs transition-all border',
                    loopEnabled
                      ? 'bg-cyan-500/15 text-cyan-200 border-cyan-500/40 shadow-sm shadow-cyan-500/10'
                      : 'bg-slate-800/60 text-slate-400 border-slate-700/50 hover:text-slate-200 hover:bg-slate-700/50'
                  )}
                >
                  <Repeat size={13} className={cn(loopEnabled && 'animate-spin-slow')} />
                  循环播放
                </button>

                {selectedParam && (
                  <div className="text-slate-500 text-[10px] flex items-center gap-2">
                    <span>范围:</span>
                    <span className="font-mono text-slate-400">
                      [{formatNumber(selectedParam.min)}, {formatNumber(selectedParam.max)}]
                    </span>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2">
                <span className="text-slate-500 text-[10px] font-mono mr-1">
                  {formatNumber(parseFloat(fromValue) + (parseFloat(toValue) - parseFloat(fromValue)) * (progress / 100), 4)}
                </span>
                <button
                  onClick={handlePlayPause}
                  disabled={!canAnimate}
                  className={cn(
                    'flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-semibold transition-all border',
                    canAnimate
                      ? isAnimating
                        ? 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white border-amber-400/40 shadow-lg shadow-amber-500/25 hover:shadow-amber-500/40'
                        : 'bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white border-emerald-400/40 shadow-lg shadow-emerald-500/25 hover:shadow-emerald-500/40'
                      : 'bg-slate-800/60 text-slate-500 border-slate-700/50 cursor-not-allowed'
                  )}
                >
                  {isAnimating ? (
                    <>
                      <Pause size={16} fill="currentColor" />
                      暂停
                    </>
                  ) : (
                    <>
                      <Play size={16} fill="currentColor" />
                      播放动画
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
