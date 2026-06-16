import { useEffect, useRef, useState, useCallback } from 'react';
import { ParameterAnimator } from '@/analysis';

export function useAnimationFrame() {
  const frameRef = useRef<number | null>(null);
  const [frameCount, setFrameCount] = useState(0);
  const [fps, setFps] = useState(60);
  const lastTimeRef = useRef<number>(performance.now());
  const framesInSecondRef = useRef(0);

  const startLoop = useCallback((callback: (deltaMs: number) => void) => {
    const tick = (now: number) => {
      const delta = now - lastTimeRef.current;
      lastTimeRef.current = now;
      framesInSecondRef.current++;

      if (delta >= 1000) {
        setFps(Math.round((framesInSecondRef.current * 1000) / delta));
        framesInSecondRef.current = 0;
      }

      setFrameCount((c) => c + 1);
      callback(delta);
      frameRef.current = requestAnimationFrame(tick);
    };
    frameRef.current = requestAnimationFrame(tick);
  }, []);

  const stopLoop = useCallback(() => {
    if (frameRef.current !== null) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => stopLoop();
  }, [stopLoop]);

  return { startLoop, stopLoop, frameCount, fps };
}

export function useParameterAnimator() {
  const animatorRef = useRef<ParameterAnimator | null>(null);
  const [isAnimating, setIsAnimating] = useState(false);
  const [animatingParam, setAnimatingParam] = useState<string | null>(null);

  useEffect(() => {
    animatorRef.current = new ParameterAnimator();
    return () => {
      animatorRef.current?.stop();
    };
  }, []);

  const start = useCallback((
    paramName: string,
    from: number,
    to: number,
    durationMs: number,
    onUpdate: (value: number) => void
  ) => {
    setIsAnimating(true);
    setAnimatingParam(paramName);
    animatorRef.current?.start(paramName, from, to, durationMs, (v) => {
      onUpdate(v);
      if (animatorRef.current && !animatorRef.current.isRunning()) {
        setIsAnimating(false);
        setAnimatingParam(null);
      }
    });
  }, []);

  const stop = useCallback(() => {
    animatorRef.current?.stop();
    setIsAnimating(false);
    setAnimatingParam(null);
  }, []);

  return { start, stop, isAnimating, animatingParam };
}
