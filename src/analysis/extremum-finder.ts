export function findExtrema(
  fn: (x: number) => number,
  range: [number, number],
  numSamples: number = 1000
): { x: number; y: number; type: "max" | "min" }[] {
  const [a, b] = range;
  const step = (b - a) / numSamples;
  const extrema: { x: number; y: number; type: "max" | "min" }[] = [];

  const h = step / 2;
  const samples: { x: number; deriv: number; y: number }[] = [];

  for (let i = 0; i <= numSamples; i++) {
    const x = a + i * step;
    const deriv = (fn(x + h) - fn(x - h)) / (2 * h);
    samples.push({ x, deriv, y: fn(x) });
  }

  for (let i = 1; i < samples.length - 1; i++) {
    const prev = samples[i - 1].deriv;
    const curr = samples[i].deriv;
    const next = samples[i + 1].deriv;

    if (prev > 0 && curr <= 0 && next < 0) {
      const refined = refineExtremum(fn, samples[i].x, h);
      extrema.push({ x: refined, y: fn(refined), type: "max" });
    } else if (prev < 0 && curr >= 0 && next > 0) {
      const refined = refineExtremum(fn, samples[i].x, h);
      extrema.push({ x: refined, y: fn(refined), type: "min" });
    }
  }

  return extrema;
}

function refineExtremum(
  fn: (x: number) => number,
  x0: number,
  h: number,
  tol: number = 1e-12,
  maxIter: number = 50
): number {
  let x = x0;
  for (let i = 0; i < maxIter; i++) {
    const fp = (fn(x + h) - fn(x - h)) / (2 * h);
    const fpp = (fn(x + h) - 2 * fn(x) + fn(x - h)) / (h * h);

    if (Math.abs(fpp) < 1e-15) break;

    const step = fp / fpp;
    x -= step;

    if (Math.abs(step) < tol) break;

    h = Math.max(h * 0.9, 1e-10);
  }
  return x;
}
