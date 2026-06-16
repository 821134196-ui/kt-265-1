export function bisection(
  fn: (x: number) => number,
  a: number,
  b: number,
  tol: number = 1e-10,
  maxIter: number = 100
): number | null {
  let lo = a;
  let hi = b;
  let fLo = fn(lo);
  let fHi = fn(hi);

  if (fLo * fHi > 0) return null;

  for (let i = 0; i < maxIter; i++) {
    const mid = (lo + hi) / 2;
    const fMid = fn(mid);

    if (Math.abs(fMid) < tol || (hi - lo) / 2 < tol) {
      return mid;
    }

    if (fLo * fMid < 0) {
      hi = mid;
      fHi = fMid;
    } else {
      lo = mid;
      fLo = fMid;
    }
  }

  return (lo + hi) / 2;
}

export function findZeros(
  fn: (x: number) => number,
  range: [number, number],
  numSamples: number = 1000
): { x: number; y: number }[] {
  const [a, b] = range;
  const step = (b - a) / numSamples;
  const zeros: { x: number; y: number }[] = [];

  let prevX = a;
  let prevY = fn(a);

  for (let i = 1; i <= numSamples; i++) {
    const currX = a + i * step;
    const currY = fn(currX);

    if (prevY === 0) {
      zeros.push({ x: prevX, y: 0 });
    } else if (currY === 0) {
      zeros.push({ x: currX, y: 0 });
    } else if (prevY * currY < 0) {
      const root = bisection(fn, prevX, currX);
      if (root !== null) {
        zeros.push({ x: root, y: fn(root) });
      }
    }

    prevX = currX;
    prevY = currY;
  }

  return zeros;
}
