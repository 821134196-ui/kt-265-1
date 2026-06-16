export function findIntersections(
  fn1: (x: number) => number,
  fn2: (x: number) => number,
  range: [number, number],
  numSamples: number = 1000
): { x: number; y: number }[] {
  const [a, b] = range;
  const step = (b - a) / numSamples;
  const diff = (x: number) => fn1(x) - fn2(x);

  const intersections: { x: number; y: number }[] = [];

  let prevX = a;
  let prevDiff = diff(a);

  for (let i = 1; i <= numSamples; i++) {
    const currX = a + i * step;
    const currDiff = diff(currX);

    if (prevDiff === 0) {
      intersections.push({ x: prevX, y: fn1(prevX) });
    } else if (currDiff === 0) {
      intersections.push({ x: currX, y: fn1(currX) });
    } else if (prevDiff * currDiff < 0) {
      const root = bisect(diff, prevX, currX);
      if (root !== null) {
        intersections.push({ x: root, y: fn1(root) });
      }
    }

    prevX = currX;
    prevDiff = currDiff;
  }

  return intersections;
}

function bisect(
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
