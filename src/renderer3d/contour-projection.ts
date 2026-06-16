import type { ContourLine } from '@/sampling/grid-types';

export function projectContoursToPlane(
  contours: ContourLine[],
  zLevel: number
): Float32Array {
  let totalSegments = 0;
  for (const contour of contours) {
    if (contour.points.length >= 2) {
      totalSegments += contour.points.length - 1;
    }
  }

  const result = new Float32Array(totalSegments * 6);
  let offset = 0;

  for (const contour of contours) {
    for (let i = 0; i < contour.points.length - 1; i++) {
      const p0 = contour.points[i];
      const p1 = contour.points[i + 1];

      result[offset++] = p0.x;
      result[offset++] = p0.y;
      result[offset++] = zLevel;

      result[offset++] = p1.x;
      result[offset++] = p1.y;
      result[offset++] = zLevel;
    }
  }

  return result;
}
