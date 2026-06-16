export function computeTangentLine(
  fn: (x: number) => number,
  x0: number,
  h: number = 1e-8
): { point: [number, number]; slope: number } {
  const y0 = fn(x0);
  const slope = (fn(x0 + h) - fn(x0 - h)) / (2 * h);
  return { point: [x0, y0], slope };
}

export function computeNormalLine(
  fn: (x: number) => number,
  x0: number,
  h: number = 1e-8
): { point: [number, number]; slope: number } {
  const tangent = computeTangentLine(fn, x0, h);
  const normalSlope = tangent.slope === 0 ? Infinity : -1 / tangent.slope;
  return { point: tangent.point, slope: normalSlope };
}
