import { PolarSample } from '@/sampling/grid-types';

export function samplePolar(
  rFn: (theta: number) => number,
  thetaRange: [number, number],
  numSamples: number
): PolarSample {
  const step = (thetaRange[1] - thetaRange[0]) / (numSamples - 1);
  const thetaValues: number[] = [];
  const rValues: number[] = [];
  const xValues: number[] = [];
  const yValues: number[] = [];

  for (let i = 0; i < numSamples; i++) {
    const theta = thetaRange[0] + i * step;
    const r = rFn(theta);
    thetaValues.push(theta);
    rValues.push(r);
    xValues.push(r * Math.cos(theta));
    yValues.push(r * Math.sin(theta));
  }

  return { thetaValues, rValues, xValues, yValues };
}
