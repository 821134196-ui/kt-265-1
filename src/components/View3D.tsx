import { useRef, useEffect, useState, useCallback } from 'react';
import { useRenderer3D } from '@/hooks/use-renderer3d';
import { useAppStore } from '@/store/use-app-store';
import { evaluate } from '@/engine/evaluator';
import {
  generateUniformGrid,
  generateAdaptiveGrid,
  sampleParametricSurface,
  extractContour,
} from '@/sampling';
import {
  detectPerformanceLevel,
  formatNumber,
} from '@/utils';
import type { ColorMap, FunctionEntry } from '@/types';

/**
 * 3D视图容器组件
 * 负责渲染3D曲面、视角控制、剖切截面等功能
 */
export default function View3D() {
  // Canvas引用
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // 使用3D渲染器Hook
  const { ready, fps, resize, render, applyCamera, renderer } = useRenderer3D(canvasRef);
  // 从全局状态获取数据
  const {
    functions,
    compiledFunctions,
    renderOptions,
    viewState,
    getParamValues,
    setRenderOption,
    setColorMap,
    resetView,
    setCamera,
  } = useAppStore();
  // 剖切截面Z值
  const [sectionZ, setSectionZ] = useState<number>(0);
  // 性能级别检测
  const perfLevel = useRef(detectPerformanceLevel());
  // 鼠标交互状态
  const isLeftDragging = useRef(false);
  const isRightDragging = useRef(false);
  const lastMousePos = useRef({ x: 0, y: 0 });
  // 动画帧ID
  const rafId = useRef<number>(0);
  // 配色方案选项
  const colorMapOptions: ColorMap[] = ['viridis', 'plasma', 'coolwarm', 'inferno', 'magma', 'cividis'];
  const [showColorPicker, setShowColorPicker] = useState(false);

  /**
   * 根据三角形数量计算合适的分辨率
   * 当三角形数量超过10万时降低分辨率
   */
  const calculateResolution = useCallback((baseRes: number, isAdaptive: boolean): number => {
    const triangles = isAdaptive ? baseRes * baseRes * 2 * 4 : baseRes * baseRes * 2;
    const maxTriangles = 100000;
    if (triangles > maxTriangles) {
      const ratio = Math.sqrt(maxTriangles / triangles);
      return Math.max(20, Math.floor(baseRes * ratio));
    }
    return baseRes;
  }, []);

  /**
   * 上传所有可见的3D函数曲面数据
   */
  const uploadSurfaces = useCallback(() => {
    if (!renderer) return;

    const paramValues = getParamValues();
    const { xRange, yRange, zRange } = viewState;
    const visibleSurfaces = functions.filter((fn) => fn.visible && (fn.type === 'surface' || fn.type === 'parametric-surface'));

    if (visibleSurfaces.length === 0) return;

    // 只渲染第一个可见的3D曲面
    const fn: FunctionEntry = visibleSurfaces[0];
    const compiled = compiledFunctions[fn.id];
    if (!compiled || compiled.error || !compiled.ast) return;

    const ast = compiled.ast;
    const baseRes = perfLevel.current.baseResolution;
    const maxRes = perfLevel.current.maxResolution;

    if (fn.type === 'surface') {
      // 普通曲面 z = f(x, y)
      const useAdaptive = true;
      let resolution: number;

      if (useAdaptive) {
        const grid = generateAdaptiveGrid(
          (x, y) => evaluate(ast, { ...paramValues, x, y }),
          xRange,
          yRange,
          calculateResolution(baseRes, true),
          calculateResolution(maxRes, true),
          0.5
        );
        renderer.uploadSurface(grid, renderOptions);
      } else {
        resolution = calculateResolution(baseRes, false);
        const grid = generateUniformGrid(
          (x, y) => evaluate(ast, { ...paramValues, x, y }),
          xRange,
          yRange,
          resolution
        );
        renderer.uploadSurface(grid, renderOptions);
      }

      // 等高线投影
      if (renderOptions.showContourProjection) {
        const contourRes = Math.floor(baseRes * 0.8);
        const numLevels = 10;
        const zMin = zRange[0];
        const zMax = zRange[1];
        const levels: number[] = [];
        for (let i = 0; i <= numLevels; i++) {
          levels.push(zMin + (zMax - zMin) * (i / numLevels));
        }
        const contours = extractContour(
          (x, y) => evaluate(ast, { ...paramValues, x, y }),
          xRange,
          yRange,
          contourRes,
          levels
        );
        renderer.uploadContourProjection(contours);
      }
    } else if (fn.type === 'parametric-surface') {
      // 参数曲面 x = f(u, v), y = g(u, v), z = h(u, v)
      if (!compiled.astY || !compiled.astZ) return;

      const uRes = calculateResolution(baseRes, false);
      const vRes = calculateResolution(baseRes, false);
      const uRange: [number, number] = [0, Math.PI * 2];
      const vRange: [number, number] = [0, Math.PI];

      const sample = sampleParametricSurface(
        (u, v) => evaluate(ast, { ...paramValues, u, v }),
        (u, v) => evaluate(compiled.astY!, { ...paramValues, u, v }),
        (u, v) => evaluate(compiled.astZ!, { ...paramValues, u, v }),
        uRange,
        vRange,
        uRes,
        vRes
      );
      renderer.uploadParametricSurface(sample, renderOptions);
    }
  }, [renderer, functions, compiledFunctions, renderOptions, viewState, getParamValues, calculateResolution]);

  /**
   * 主动画循环
   */
  useEffect(() => {
    if (!ready || !renderer) return;

    applyCamera(viewState);
    uploadSurfaces();

    const animate = () => {
      render(renderOptions);

      // 渲染剖切截面
      if (sectionZ !== 0) {
        renderer.renderSectionPlane(sectionZ);
      }

      rafId.current = requestAnimationFrame(animate);
    };

    rafId.current = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId.current);
    };
  }, [ready, renderer, render, renderOptions, applyCamera, viewState, uploadSurfaces, sectionZ]);

  /**
   * 监听曲面相关状态变化，重新上传数据
   */
  useEffect(() => {
    if (!ready || !renderer) return;
    uploadSurfaces();
  }, [ready, renderer, uploadSurfaces, functions, viewState.xRange, viewState.yRange, renderOptions.colorMap]);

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
    e.preventDefault();
    if (e.button === 0) {
      isLeftDragging.current = true;
    } else if (e.button === 2) {
      isRightDragging.current = true;
    }
    lastMousePos.current = { x: e.clientX, y: e.clientY };
  }, []);

  /**
   * 鼠标移动事件：处理旋转和平移
   */
  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!renderer) return;

    const dx = e.clientX - lastMousePos.current.x;
    const dy = e.clientY - lastMousePos.current.y;

    if (isLeftDragging.current) {
      // 左键拖动：旋转视角
      const rotSpeed = 0.5;
      const newAzimuth = viewState.cameraAzimuth + dx * rotSpeed;
      const newElevation = viewState.cameraElevation - dy * rotSpeed;
      setCamera(newAzimuth, newElevation, viewState.cameraDistance);
      renderer.rotate(dx * rotSpeed, -dy * rotSpeed);
    } else if (isRightDragging.current) {
      // 右键拖动：平移视角
      const panSpeed = 0.02;
      renderer.pan(dx * panSpeed, dy * panSpeed);
    }

    lastMousePos.current = { x: e.clientX, y: e.clientY };
  }, [renderer, viewState, setCamera]);

  /**
   * 鼠标释放事件
   */
  const handleMouseUp = useCallback(() => {
    isLeftDragging.current = false;
    isRightDragging.current = false;
  }, []);

  /**
   * 鼠标离开事件
   */
  const handleMouseLeave = useCallback(() => {
    isLeftDragging.current = false;
    isRightDragging.current = false;
  }, []);

  /**
   * 滚轮缩放事件
   */
  const handleWheel = useCallback((e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    if (!renderer) return;

    const factor = e.deltaY < 0 ? 0.92 : 1.08;
    renderer.zoom(factor);
    const newDistance = Math.max(0.1, viewState.cameraDistance * factor);
    setCamera(viewState.cameraAzimuth, viewState.cameraElevation, newDistance);
  }, [renderer, viewState, setCamera]);

  /**
   * 阻止右键菜单
   */
  const handleContextMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
  }, []);

  /**
   * 重置视角
   */
  const handleResetView = useCallback(() => {
    resetView();
    if (renderer) {
      renderer.setCamera(45, 30, 15);
    }
  }, [resetView, renderer]);

  /**
   * 切换线框模式
   */
  const toggleWireframe = useCallback(() => {
    setRenderOption('wireframe', !renderOptions.wireframe);
  }, [renderOptions.wireframe, setRenderOption]);

  /**
   * 切换填充模式
   */
  const toggleFillSurface = useCallback(() => {
    setRenderOption('fillSurface', !renderOptions.fillSurface);
  }, [renderOptions.fillSurface, setRenderOption]);

  /**
   * 切换等高线投影
   */
  const toggleContourProjection = useCallback(() => {
    setRenderOption('showContourProjection', !renderOptions.showContourProjection);
  }, [renderOptions.showContourProjection, setRenderOption]);

  return (
    <div className="relative w-full h-full bg-[#0a0e1a] overflow-hidden border border-[#1e3a5f] rounded-lg shadow-2xl shadow-blue-900/30">
      {/* Canvas 画布 */}
      <canvas
        ref={canvasRef}
        className="w-full h-full cursor-grab active:cursor-grabbing select-none"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseLeave}
        onWheel={handleWheel}
        onContextMenu={handleContextMenu}
      />

      {/* FPS 显示（右下角） */}
      <div className="absolute bottom-3 right-3 px-3 py-1.5 bg-[#0d1321]/90 border border-[#2a4a7a] rounded-md backdrop-blur-sm">
        <span className="text-xs font-mono text-[#4fc3f7]">
          FPS: <span className="text-[#80deea]">{fps}</span>
        </span>
      </div>

      {/* 右上角控制按钮组 */}
      <div className="absolute top-3 right-3 flex flex-col gap-2">
        {/* 3D 标识 */}
        <div className="px-3 py-1.5 bg-gradient-to-r from-[#1e3a5f] to-[#2a4a7a] rounded-md border border-[#3a6ea5] text-center">
          <span className="text-xs font-semibold text-[#80deea] tracking-wide">3D 视图</span>
        </div>

        {/* 重置视角按钮 */}
        <button
          onClick={handleResetView}
          className="group w-9 h-9 flex items-center justify-center bg-[#0d1321]/90 border border-[#2a4a7a] rounded-md hover:bg-[#1a2540] hover:border-[#3a6ea5] transition-all duration-200"
          title="重置视角"
        >
          <svg
            className="w-4 h-4 text-[#4fc3f7] group-hover:text-[#80deea] transition-colors"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
            />
          </svg>
        </button>

        {/* 线框切换按钮 */}
        <button
          onClick={toggleWireframe}
          className={`group w-9 h-9 flex items-center justify-center border rounded-md transition-all duration-200 ${
            renderOptions.wireframe
              ? 'bg-[#1a3a5a] border-[#4fc3f7]'
              : 'bg-[#0d1321]/90 border-[#2a4a7a] hover:bg-[#1a2540] hover:border-[#3a6ea5]'
          }`}
          title="切换线框模式"
        >
          <svg
            className={`w-4 h-4 transition-colors ${
              renderOptions.wireframe ? 'text-[#80deea]' : 'text-[#4fc3f7] group-hover:text-[#80deea]'
            }`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M14 10l-2 1m0 0l-2-1m2 1v2.5M20 7l-2 1m2-1l-2-1m2 1v2.5M14 4l-2-1-2 1M4 7l2-1M4 7l2 1M4 7v2.5M12 21l-2-1m2 1l2-1m-2 1v-2.5M6 18l-2-1v-2.5M18 18l2-1v-2.5"
            />
          </svg>
        </button>

        {/* 填充切换按钮 */}
        <button
          onClick={toggleFillSurface}
          className={`group w-9 h-9 flex items-center justify-center border rounded-md transition-all duration-200 ${
            renderOptions.fillSurface
              ? 'bg-[#1a3a5a] border-[#4fc3f7]'
              : 'bg-[#0d1321]/90 border-[#2a4a7a] hover:bg-[#1a2540] hover:border-[#3a6ea5]'
          }`}
          title="切换填充模式"
        >
          <svg
            className={`w-4 h-4 transition-colors ${
              renderOptions.fillSurface ? 'text-[#80deea]' : 'text-[#4fc3f7] group-hover:text-[#80deea]'
            }`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01"
            />
          </svg>
        </button>

        {/* 等高线投影按钮 */}
        <button
          onClick={toggleContourProjection}
          className={`group w-9 h-9 flex items-center justify-center border rounded-md transition-all duration-200 ${
            renderOptions.showContourProjection
              ? 'bg-[#1a3a5a] border-[#4fc3f7]'
              : 'bg-[#0d1321]/90 border-[#2a4a7a] hover:bg-[#1a2540] hover:border-[#3a6ea5]'
          }`}
          title="等高线投影"
        >
          <svg
            className={`w-4 h-4 transition-colors ${
              renderOptions.showContourProjection ? 'text-[#80deea]' : 'text-[#4fc3f7] group-hover:text-[#80deea]'
            }`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 6h16M4 12h16m-7 6h7"
            />
          </svg>
        </button>

        {/* 配色方案按钮 */}
        <div className="relative">
          <button
            onClick={() => setShowColorPicker(!showColorPicker)}
            className="group w-9 h-9 flex items-center justify-center bg-[#0d1321]/90 border border-[#2a4a7a] rounded-md hover:bg-[#1a2540] hover:border-[#3a6ea5] transition-all duration-200"
            title="配色方案"
          >
            <svg
              className="w-4 h-4 text-[#4fc3f7] group-hover:text-[#80deea] transition-colors"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01"
              />
            </svg>
          </button>

          {/* 配色方案选择器下拉 */}
          {showColorPicker && (
            <div className="absolute right-12 top-0 bg-[#0d1321]/95 border border-[#2a4a7a] rounded-md backdrop-blur-sm p-2 shadow-xl z-20 min-w-[140px]">
              <div className="text-xs text-[#4fc3f7] mb-2 px-2 font-semibold">配色方案</div>
              {colorMapOptions.map((cm) => (
                <button
                  key={cm}
                  onClick={() => {
                    setColorMap(cm);
                    setShowColorPicker(false);
                  }}
                  className={`w-full text-left px-3 py-1.5 rounded text-xs font-mono transition-all duration-150 ${
                    renderOptions.colorMap === cm
                      ? 'bg-[#1a3a5a] text-[#80deea]'
                      : 'text-[#4fc3f7] hover:bg-[#1a2540]'
                  }`}
                >
                  {cm}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 左下角剖切截面控制面板 */}
      <div className="absolute bottom-3 left-3 w-64 bg-[#0d1321]/90 border border-[#2a4a7a] rounded-md backdrop-blur-sm p-3">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold text-[#4fc3f7]">剖切截面</span>
          <span className="text-xs font-mono text-[#80deea]">
            z = {formatNumber(sectionZ, 3)}
          </span>
        </div>
        <input
          type="range"
          min={viewState.zRange[0]}
          max={viewState.zRange[1]}
          step={(viewState.zRange[1] - viewState.zRange[0]) / 200}
          value={sectionZ}
          onChange={(e) => setSectionZ(parseFloat(e.target.value))}
          className="w-full h-1.5 bg-[#1a2540] rounded-full appearance-none cursor-pointer accent-[#4fc3f7]"
        />
        <div className="flex justify-between mt-1">
          <span className="text-[10px] font-mono text-[#4fc3f7]/70">
            {formatNumber(viewState.zRange[0], 1)}
          </span>
          <button
            onClick={() => setSectionZ(0)}
            className="text-[10px] text-[#4fc3f7] hover:text-[#80deea] transition-colors"
          >
            归零
          </button>
          <span className="text-[10px] font-mono text-[#4fc3f7]/70">
            {formatNumber(viewState.zRange[1], 1)}
          </span>
        </div>
      </div>

      {/* 左上角相机状态显示 */}
      <div className="absolute top-3 left-3 px-3 py-2 bg-[#0d1321]/90 border border-[#2a4a7a] rounded-md backdrop-blur-sm">
        <div className="text-xs font-mono space-y-0.5">
          <div className="text-[#80deea]">
            <span className="text-[#4fc3f7]">方位角: </span>
            {formatNumber(viewState.cameraAzimuth, 1)}°
          </div>
          <div className="text-[#80deea]">
            <span className="text-[#4fc3f7]">仰角: </span>
            {formatNumber(viewState.cameraElevation, 1)}°
          </div>
          <div className="text-[#80deea]">
            <span className="text-[#4fc3f7]">距离: </span>
            {formatNumber(viewState.cameraDistance, 2)}
          </div>
        </div>
      </div>

      {/* 点击配色方案外部关闭 */}
      {showColorPicker && (
        <div
          className="absolute inset-0 z-10"
          onClick={() => setShowColorPicker(false)}
        />
      )}
    </div>
  );
}
