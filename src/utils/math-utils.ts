export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function inverseLerp(a: number, b: number, v: number): number {
  if (a === b) return 0;
  return (v - a) / (b - a);
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function degreesToRadians(deg: number): number {
  return deg * Math.PI / 180;
}

export function radiansToDegrees(rad: number): number {
  return rad * 180 / Math.PI;
}

export function almostEqual(a: number, b: number, eps: number = 1e-10): boolean {
  return Math.abs(a - b) < eps;
}

export function isFiniteNumber(n: unknown): n is number {
  return typeof n === 'number' && isFinite(n) && !isNaN(n);
}

export function formatNumber(n: number, precision: number = 6): string {
  if (!isFiniteNumber(n)) return 'NaN';
  if (Math.abs(n) < 1e-15) return '0';
  if (Math.abs(n) >= 1e6 || (Math.abs(n) < 0.001 && n !== 0)) {
    return n.toExponential(precision - 2);
  }
  return parseFloat(n.toPrecision(precision)).toString();
}

export function generateId(): string {
  return Math.random().toString(36).substring(2, 11);
}

export function snapToGrid(value: number, gridSize: number): number {
  return Math.round(value / gridSize) * gridSize;
}

export function niceNumber(range: number, round: boolean): number {
  const exponent = Math.floor(Math.log10(range));
  const fraction = range / Math.pow(10, exponent);
  let niceFraction: number;

  if (round) {
    if (fraction < 1.5) niceFraction = 1;
    else if (fraction < 3) niceFraction = 2;
    else if (fraction < 7) niceFraction = 5;
    else niceFraction = 10;
  } else {
    if (fraction <= 1) niceFraction = 1;
    else if (fraction <= 2) niceFraction = 2;
    else if (fraction <= 5) niceFraction = 5;
    else niceFraction = 10;
  }

  return niceFraction * Math.pow(10, exponent);
}

export function computeNumericalDerivative(
  fn: (x: number) => number,
  x: number,
  h: number = 1e-8
): number {
  return (fn(x + h) - fn(x - h)) / (2 * h);
}

export function computeSecondDerivative(
  fn: (x: number) => number,
  x: number,
  h: number = 1e-6
): number {
  return (fn(x + h) - 2 * fn(x) + fn(x - h)) / (h * h);
}

export function detectPerformanceLevel(): {
  baseResolution: number;
  maxResolution: number;
  useWorker: boolean;
} {
  const cores = navigator.hardwareConcurrency || 4;
  const memory = (navigator as any).deviceMemory || 4;

  if (cores >= 8 && memory >= 8) {
    return { baseResolution: 80, maxResolution: 400, useWorker: true };
  } else if (cores >= 4 && memory >= 4) {
    return { baseResolution: 60, maxResolution: 250, useWorker: true };
  } else {
    return { baseResolution: 40, maxResolution: 150, useWorker: false };
  }
}

export function throttle<T extends (...args: any[]) => any>(
  fn: T,
  limit: number
): (...args: Parameters<T>) => void {
  let lastCall = 0;
  let timeout: ReturnType<typeof setTimeout> | null = null;
  let lastArgs: Parameters<T> | null = null;

  return function (this: any, ...args: Parameters<T>) {
    const now = Date.now();
    const remaining = limit - (now - lastCall);
    lastArgs = args;

    if (remaining <= 0) {
      if (timeout) {
        clearTimeout(timeout);
        timeout = null;
      }
      lastCall = now;
      fn.apply(this, args);
    } else if (!timeout) {
      timeout = setTimeout(() => {
        lastCall = Date.now();
        timeout = null;
        if (lastArgs) fn.apply(this, lastArgs);
      }, remaining);
    }
  };
}

export function debounce<T extends (...args: any[]) => any>(
  fn: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: ReturnType<typeof setTimeout> | null = null;

  return function (this: any, ...args: Parameters<T>) {
    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(() => fn.apply(this, args), wait);
  };
}
