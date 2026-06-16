import { useEffect, useRef, useState, useCallback } from 'react';
import { WebGLRenderer } from '@/renderer3d';
import type { RenderOptions, ViewState } from '@/types';

export function useRenderer3D(canvasRef: React.RefObject<HTMLCanvasElement>) {
  const rendererRef = useRef<WebGLRenderer | null>(null);
  const [ready, setReady] = useState(false);
  const [fps, setFps] = useState(60);
  const frameCountRef = useRef(0);
  const lastFpsTimeRef = useRef(performance.now());

  useEffect(() => {
    if (!canvasRef.current) return;
    try {
      const r = new WebGLRenderer(canvasRef.current);
      r.init();
      rendererRef.current = r;
      setReady(true);
    } catch (e) {
      console.error('Failed to create 3D renderer:', e);
    }
    return () => {
      rendererRef.current?.destroy();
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

  const applyCamera = useCallback((view: ViewState) => {
    rendererRef.current?.setCamera(view.cameraAzimuth, view.cameraElevation, view.cameraDistance);
  }, []);

  const render = useCallback((options: RenderOptions) => {
    const r = rendererRef.current;
    if (!r) return;
    r.render();
    if (options.showContourProjection) {
      r.renderContourProjection();
    }
    if (options.wireframe) {
      r.renderWireframe();
    }
    updateFps();
  }, [updateFps]);

  return {
    renderer: rendererRef.current,
    ready,
    fps,
    resize,
    render,
    applyCamera,
  };
}
