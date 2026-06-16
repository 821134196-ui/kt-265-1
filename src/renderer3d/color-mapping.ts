import type { ColorMap } from '@/types';

function viridis(t: number): [number, number, number] {
  const r = clamp01(-1.259 + 3.225 * t - 3.925 * t * t + 2.192 * t * t * t);
  const g = clamp01(-0.017 + 1.641 * t - 1.437 * t * t + 0.542 * t * t * t);
  const b = clamp01(1.114 - 3.326 * t + 5.074 * t * t - 2.939 * t * t * t);
  return [r, g, b];
}

function plasma(t: number): [number, number, number] {
  const r = clamp01(0.050 + 2.432 * t - 2.132 * t * t + 0.650 * t * t * t);
  const g = clamp01(0.030 + 0.365 * t + 1.305 * t * t - 1.700 * t * t * t);
  const b = clamp01(0.530 + 1.010 * t - 2.650 * t * t + 2.110 * t * t * t);
  return [r, g, b];
}

function coolwarm(t: number): [number, number, number] {
  const r = clamp01(0.230 + 1.540 * t - 0.770 * t * t);
  const g = clamp01(0.300 + 0.400 * t + 0.300 * t * t - 0.500 * t * t * t);
  const b = clamp01(0.770 - 0.540 * t - 0.230 * t * t);
  return [r, g, b];
}

function inferno(t: number): [number, number, number] {
  const r = clamp01(0.001 + 2.750 * t - 3.680 * t * t + 1.930 * t * t * t);
  const g = clamp01(0.003 + 0.280 * t + 1.350 * t * t - 1.630 * t * t * t);
  const b = clamp01(0.016 + 2.590 * t - 5.370 * t * t + 3.770 * t * t * t);
  return [r, g, b];
}

function magma(t: number): [number, number, number] {
  const r = clamp01(0.001 + 2.250 * t - 2.660 * t * t + 1.410 * t * t * t);
  const g = clamp01(0.000 + 0.175 * t + 0.950 * t * t - 1.125 * t * t * t);
  const b = clamp01(0.014 + 2.440 * t - 4.770 * t * t + 3.320 * t * t * t);
  return [r, g, b];
}

function cividis(t: number): [number, number, number] {
  const r = clamp01(-0.065 + 1.635 * t - 1.170 * t * t + 0.600 * t * t * t);
  const g = clamp01(0.125 + 0.875 * t - 0.250 * t * t + 0.250 * t * t * t);
  const b = clamp01(0.340 + 1.320 * t - 2.250 * t * t + 1.590 * t * t * t);
  return [r, g, b];
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

const COLOR_MAP_FNS: Record<ColorMap, (t: number) => [number, number, number]> = {
  viridis,
  plasma,
  coolwarm,
  inferno,
  magma,
  cividis,
};

export function getColorMapFn(map: ColorMap): (t: number) => [number, number, number] {
  return COLOR_MAP_FNS[map];
}

export function applyColorMap(
  values: Float32Array,
  min: number,
  max: number,
  map: ColorMap
): Float32Array {
  const fn = getColorMapFn(map);
  const colors = new Float32Array(values.length * 3);
  const range = max - min;
  const eps = 1e-10;

  for (let i = 0; i < values.length; i++) {
    const v = values[i];
    if (isNaN(v)) {
      colors[i * 3] = 0.3;
      colors[i * 3 + 1] = 0.3;
      colors[i * 3 + 2] = 0.3;
      continue;
    }
    const t = range > eps ? (v - min) / range : 0.5;
    const [r, g, b] = fn(clamp01(t));
    colors[i * 3] = r;
    colors[i * 3 + 1] = g;
    colors[i * 3 + 2] = b;
  }

  return colors;
}
