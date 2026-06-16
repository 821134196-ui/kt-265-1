import { useRef, useEffect, useState, useCallback } from 'react';
import { useRenderer2D } from '@/hooks/use-renderer2d';
import { useAppStore } from '@/store/use-app-store';
import {
  evaluate,
  evaluateBatch,
} from '@/engine/evaluator';
import {
  sampleParametricCurve,
  samplePolar,
  extractContour,
} from '@/sampling';
import type { ContourLine } from '@/sampling/grid-types';
import {
  findZeros,
  findExtrema,
  findIntersections,
  computeTangentLine,
  computeNormalLine,
  simpsonIntegral,
} from '@/analysis';
import { findAsymptotes } from '@/renderer2d';
import {
  detectPerformanceLevel,
  formatNumber,
  computeNumericalDerivative,
  computeSecondDerivative,
} from '@/utils';
import type { CanvasRenderer } from '@/renderer2d';
import type { ASTNode } from '@/types';

/**
 * 2D视图容器组件
 * 负责渲染所有2D函数图像、交互和分析可视化
 */
export default function View2D() {
  // Canvas引用
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // 使用2D渲染器Hook
  const { ready, fps, resize, renderAll, renderer } = useRenderer2D(canvasRef);
  // 从全局状态获取数据
  const {
    functions,
    compiledFunctions,
    renderOptions,
    viewState,
    analysisState,
    getParamValues,
  } = useAppStore();
  // 鼠标坐标拾取状态
  const [mousePos, setMousePos] = useState<{ x: number; y: number; sx: number; sy: number } | null>(null);
  // 性能级别检测
  const perfLevel = useRef(detectPerformanceLevel());
  // 鼠标拖拽状态
  const isDragging = useRef(false);
  const lastMousePos = useRef({ x: 0, y: 0 });
  // 动画帧ID
  const rafId = useRef<number>(0);

  /**
   * 降采样函数：当点数超过阈值时自动降采样
   */
  const downsample = useCallback((points: [number, number][], maxPoints: number = 5000): [number, number][] => {
    if (points.length <= maxPoints) return points;
    const step = Math.ceil(points.length / maxPoints);
    const result: [number, number][] = [];
    for (let i = 0; i < points.length; i += step) {
      result.push(points[i]);
    }
    if (result[result.length - 1] !== points[points.length - 1]) {
      result.push(points[points.length - 1]);
    }
    return result;
  }, []);

  /**
   * 创建评估函数包装器
   */
  const createFn = useCallback((ast: ASTNode | null, extraVars: Record<string, number> = {}) => {
    if (!ast) return () => NaN;
    return (x: number) => evaluate(ast, { ...extraVars, x });
  }, []);

  /**
   * 渲染所有函数图像内容
   */
  const renderContent = useCallback((r: CanvasRenderer) => {
    const paramValues = getParamValues();
    const xRange = r.getXRange();
    const yRange = r.getYRange();

    // 遍历所有可见函数
    const visibleFunctions = functions.filter((fn) => fn.visible);

    // 收集所有cartesian类型的函数用于交点计算
    const cartesianFns: { id: string; fn: (x: number) => number; color: string }[] = [];

    for (const fn of visibleFunctions) {
      const compiled = compiledFunctions[fn.id];
      if (!compiled || compiled.error || !compiled.ast) continue;

      const ast = compiled.ast;

      switch (fn.type) {
        case 'cartesian': {
          // 笛卡尔坐标系函数 y = f(x)
          const numSamples = 1000;
          const xStep = (xRange[1] - xRange[0]) / (numSamples - 1);
          const xValues: number[] = [];
          for (let i = 0; i < numSamples; i++) {
            xValues.push(xRange[0] + i * xStep);
          }
          const yValues = evaluateBatch(ast, 'x', xValues, paramValues);
          const points: [number, number][] = xValues.map((x, i) => [x, yValues[i]] as [number, number]);
          const finalPoints = downsample(points);
          r.renderCurve(finalPoints, fn.color, fn.lineWidth);

          // 保存用于交点计算
          const fnEval = createFn(ast, paramValues);
          cartesianFns.push({ id: fn.id, fn: fnEval, color: fn.color });

          // 显示导数曲线
          if (renderOptions.showDerivative) {
            // 一阶导数
            const deriv1Points: [number, number][] = xValues.map((x) => {
              const d1 = computeNumericalDerivative(fnEval, x);
              return [x, d1] as [number, number];
            });
            r.renderDerivativeCurve(downsample(deriv1Points), 1, '#ff6b6b');
            // 二阶导数
            const deriv2Points: [number, number][] = xValues.map((x) => {
              const d2 = computeSecondDerivative(fnEval, x);
              return [x, d2] as [number, number];
            });
            r.renderDerivativeCurve(downsample(deriv2Points), 2, '#4ecdc4');
          }

          // 显示积分区域
          if (renderOptions.showIntegral) {
            const [a, b] = analysisState.integralRange;
            const n = 200;
            const step = (b - a) / n;
            const intPoints: [number, number][] = [];
            intPoints.push([a, 0]);
            for (let i = 0; i <= n; i++) {
              const x = a + i * step;
              intPoints.push([x, fnEval(x)]);
            }
            intPoints.push([b, 0]);
            r.renderIntegralArea(intPoints, fn.color, 0.25);
          }

          // 显示渐近线
          if (renderOptions.showAsymptotes) {
            const asymptotes = findAsymptotes(fnEval, xRange);
            r.renderAsymptotes(asymptotes, '#ff9f43');
          }

          // 显示零点
          if (analysisState.showZeros) {
            const zeros = findZeros(fnEval, xRange);
            zeros.forEach((z) => {
              r.renderPoint(z.x, z.y, '#00ff88', `(${formatNumber(z.x, 3)}, ${formatNumber(z.y, 3)})`);
            });
          }

          // 显示极值
          if (analysisState.showExtrema) {
            const extrema = findExtrema(fnEval, xRange);
            extrema.forEach((e) => {
              const label = e.type === 'max' ? '极大值' : '极小值';
              r.renderPoint(e.x, e.y, e.type === 'max' ? '#ff4757' : '#2ed573',
                `${label}(${formatNumber(e.x, 3)}, ${formatNumber(e.y, 3)})`);
            });
          }

          // 显示切线
          if (analysisState.showTangentAt !== null) {
            const tangent = computeTangentLine(fnEval, analysisState.showTangentAt);
            r.renderTangentLine(tangent.point, tangent.slope, '#ffa502');
            r.renderPoint(tangent.point[0], tangent.point[1], '#ffa502',
              `切点(${formatNumber(tangent.point[0], 3)}, ${formatNumber(tangent.point[1], 3)})`);
          }

          // 显示法线
          if (analysisState.showNormalAt !== null) {
            const normal = computeNormalLine(fnEval, analysisState.showNormalAt);
            r.renderNormalLine(normal.point, normal.slope, '#a55eea');
            r.renderPoint(normal.point[0], normal.point[1], '#a55eea',
              `法线点(${formatNumber(normal.point[0], 3)}, ${formatNumber(normal.point[1], 3)})`);
          }
          break;
        }

        case 'parametric': {
          // 参数方程 x = f(t), y = g(t)
          if (!compiled.astY) break;
          const tRange: [number, number] = [-10, 10];
          const numSamples = 1500;
          const sample = sampleParametricCurve(
            (t) => evaluate(ast, { ...paramValues, t }),
            (t) => evaluate(compiled.astY!, { ...paramValues, t }),
            tRange,
            numSamples
          );
          const points: [number, number][] = sample.xValues.map((x, i) => [x, sample.yValues[i]] as [number, number]);
          r.renderParametricCurve(downsample(points), fn.color, fn.lineWidth);
          break;
        }

        case 'polar': {
          // 极坐标 r = f(θ)
          const thetaRange: [number, number] = [0, 2 * Math.PI];
          const numSamples = 1500;
          const sample = samplePolar(
            (theta) => evaluate(ast, { ...paramValues, t: theta }),
            thetaRange,
            numSamples
          );
          const points: [number, number][] = sample.xValues.map((x, i) => [x, sample.yValues[i]] as [number, number]);
          r.renderPolarCurve(downsample(points), fn.color, fn.lineWidth);
          break;
        }

        case 'implicit': {
          // 隐函数 f(x, y) = 0，使用 Marching Squares 算法
          const resolution = perfLevel.current.baseResolution * 2;
          const contours = extractContour(
            (x, y) => evaluate(ast, { ...paramValues, x, y }),
            xRange,
            yRange,
            resolution,
            [0]
          );
          r.renderContours(contours as ContourLine[], fn.color, fn.lineWidth);
          break;
        }
      }
    }

    // 计算并显示交点
    if (analysisState.showIntersections && cartesianFns.length >= 2) {
      for (let i = 0; i < cartesianFns.length; i++) {
        for (let j = i + 1; j < cartesianFns.length; j++) {
          const intersections = findIntersections(
            cartesianFns[i].fn,
            cartesianFns[j].fn,
            xRange
          );
          intersections.forEach((pt) => {
            r.renderPoint(pt.x, pt.y, '#ffd700', `交点(${formatNumber(pt.x, 3)}, ${formatNumber(pt.y, 3)})`);
          });
        }
      }
    }

    // 显示坐标拾取十字线和tooltip
    if (mousePos) {
      r.renderCrosshair(mousePos.x, mousePos.y);
    }
  }, [functions, compiledFunctions, renderOptions, analysisState, getParamValues, createFn, downsample, mousePos]);

  /**
   * 主动画循环
   */
  useEffect(() => {
    if (!ready || !renderer) return;

    renderer.setView(viewState.xRange, viewState.yRange);

    const animate = () => {
      renderAll(renderOptions, renderContent);
      rafId.current = requestAnimationFrame(animate);
    };

    rafId.current = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId.current);
    };
  }, [ready, renderer, renderAll, renderOptions, renderContent, viewState.xRange, viewState.yRange]);

  /**
   * 窗口大小变化监听
   */
  useEffect(() => {
    const handleResize = () => resize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [resize]);

  /**
   * 鼠标按下事件
   */
  const handleMouseDown = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    isDragging.current = true;
    lastMousePos.current = { x: e.clientX, y: e.clientY };
  }, []);

  /**
   * 鼠标移动事件：处理拖动平移和坐标拾取
   */
  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!canvasRef.current || !renderer) return;

    const rect = canvasRef.current.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const [wx, wy] = renderer.screenToWorld(sx, sy);

    if (isDragging.current) {
      const dx = e.clientX - lastMousePos.current.x;
      const dy = e.clientY - lastMousePos.current.y;
      renderer.pan(dx, dy);
      lastMousePos.current = { x: e.clientX, y: e.clientY };
    }

    setMousePos({ x: wx, y: wy, sx, sy });
  }, [renderer]);

  /**
   * 鼠标释放事件
   */
  const handleMouseUp = useCallback(() => {
    isDragging.current = false;
  }, []);

  /**
   * 鼠标离开事件
   */
  const handleMouseLeave = useCallback(() => {
    isDragging.current = false;
    setMousePos(null);
  }, []);

  /**
   * 滚轮缩放事件
   */
  const handleWheel = useCallback((e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    if (!canvasRef.current || !renderer) return;

    const rect = canvasRef.current.getBoundingClientRect();
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;

    const factor = e.deltaY < 0 ? 1.1 : 0.9;
    renderer.zoom(factor, cx, cy);
  }, [renderer]);

  return (
    <div className="relative w-full h-full bg-[#0a0e1a] overflow-hidden border border-[#1e3a5f] rounded-lg shadow-2xl shadow-blue-900/30">
      {/* Canvas 画布 */}
      <canvas
        ref={canvasRef}
        className="w-full h-full cursor-crosshair select-none"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseLeave}
        onWheel={handleWheel}
      />

      {/* FPS 显示（右下角） */}
      <div className="absolute bottom-3 right-3 px-3 py-1.5 bg-[#0d1321]/90 border border-[#2a4a7a] rounded-md backdrop-blur-sm">
        <span className="text-xs font-mono text-[#4fc3f7]">
          FPS: <span className="text-[#80deea]">{fps}</span>
        </span>
      </div>

      {/* 坐标拾取 Tooltip */}
      {mousePos && (
        <div
          className="absolute pointer-events-none px-3 py-2 bg-[#0d1321]/95 border border-[#2a4a7a] rounded-md backdrop-blur-sm shadow-lg shadow-blue-900/50 z-10"
          style={{
            left: Math.min(mousePos.sx + 15, (canvasRef.current?.clientWidth || 0) - 160),
            top: Math.max(mousePos.sy + 15, 0),
            maxWidth: 180,
          }}
        >
          <div className="text-xs font-mono space-y-0.5">
            <div className="text-[#80deea]">
              <span className="text-[#4fc3f7]">x: </span>
              {formatNumber(mousePos.x, 4)}
            </div>
            <div className="text-[#80deea]">
              <span className="text-[#4fc3f7]">y: </span>
              {formatNumber(mousePos.y, 4)}
            </div>
          </div>
        </div>
      )}

      {/* 视图范围显示（左上角） */}
      <div className="absolute top-3 left-3 px-3 py-2 bg-[#0d1321]/90 border border-[#2a4a7a] rounded-md backdrop-blur-sm">
        <div className="text-xs font-mono space-y-0.5">
          <div className="text-[#80deea]">
            <span className="text-[#4fc3f7]">X: </span>
            [{formatNumber(renderer?.getXRange()[0] ?? 0, 2)}, {formatNumber(renderer?.getXRange()[1] ?? 0, 2)}]
          </div>
          <div className="text-[#80deea]">
            <span className="text-[#4fc3f7]">Y: </span>
            [{formatNumber(renderer?.getYRange()[0] ?? 0, 2)}, {formatNumber(renderer?.getYRange()[1] ?? 0, 2)}]
          </div>
        </div>
      </div>

      {/* 2D 标识（右上角） */}
      <div className="absolute top-3 right-3 px-3 py-1.5 bg-gradient-to-r from-[#1e3a5f] to-[#2a4a7a] rounded-md border border-[#3a6ea5]">
        <span className="text-xs font-semibold text-[#80deea] tracking-wide">2D 视图</span>
      </div>
    </div>
  );
}
