import { useEffect, useRef, useState, useCallback } from 'react';
import { CanvasRenderer } from '@/renderer2d';
import type { RenderOptions } from '@/types';

export function useRenderer2D(canvasRef: React.RefObject<HTMLCanvasElement>) {
  const rendererRef = useRef<CanvasRenderer | null>(null);
  const [ready, setReady] = useState(false);
  const [fps, setFps] = useState(60);
  const frameCountRef = useRef(0);
  const lastFpsTimeRef = useRef(performance.now());

  useEffect(() => {
    if (!canvasRef.current) return;
    try {
      rendererRef.current = new CanvasRenderer(canvasRef.current);
      setReady(true);
    } catch (e) {
      console.error('Failed to create 2D renderer:', e);
    }
    return () => {
      rendererRef.current = null;
    };
  }, [canvasRef]);

  const resize = useCallback(() => {
    rendererRef.current?.resize();
  }, []);

  const updateFps = useCallback(() => {
    frameCountRef.current++;
    const now = performance.now();
    if (now - lastFpsTimeRef.current >= 1000) {
      setFps(Math.round((frameCountRef.current * 1000) / (now - lastFpsTimeRef.current)));
      frameCountRef.current = 0;
      lastFpsTimeRef.current = now;
    }
  }, []);

  const clear = useCallback(() => {
    rendererRef.current?.clear();
  }, []);

  const renderAll = useCallback((
    options: RenderOptions,
    drawContent: (r: CanvasRenderer) => void
  ) => {
    const r = rendererRef.current;
    if (!r) return;
    r.clear();
    r.renderGrid(options);
    r.renderAxes(options);
    drawContent(r);
    updateFps();
  }, [updateFps]);

  return {
    renderer: rendererRef.current,
    ready,
    fps,
    resize,
    clear,
    renderAll,
  };
}
