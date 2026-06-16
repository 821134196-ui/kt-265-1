import type { SurfaceMesh } from './surface-mesh';

export function cutSection(mesh: SurfaceMesh, z: number): Float32Array {
  const { vertices, indices } = mesh;
  const segments: number[] = [];

  for (let i = 0; i < indices.length; i += 3) {
    const i0 = indices[i];
    const i1 = indices[i + 1];
    const i2 = indices[i + 2];

    const v0z = vertices[i0 * 3 + 2];
    const v1z = vertices[i1 * 3 + 2];
    const v2z = vertices[i2 * 3 + 2];

    const intersections: number[] = [];

    const edges: [number, number][] = [[i0, i1], [i1, i2], [i2, i0]];
    for (const [a, b] of edges) {
      const za = vertices[a * 3 + 2];
      const zb = vertices[b * 3 + 2];
      if ((za - z) * (zb - z) < 0) {
        const t = (z - za) / (zb - za);
        const ix = vertices[a * 3] + t * (vertices[b * 3] - vertices[a * 3]);
        const iy = vertices[a * 3 + 1] + t * (vertices[b * 3 + 1] - vertices[a * 3 + 1]);
        intersections.push(ix, iy, z);
      } else if (Math.abs(za - z) < 1e-10) {
        intersections.push(vertices[a * 3], vertices[a * 3 + 1], z);
      }
    }

    const uniquePoints = deduplicatePoints(intersections);
    if (uniquePoints.length >= 6) {
      segments.push(
        uniquePoints[0], uniquePoints[1], uniquePoints[2],
        uniquePoints[3], uniquePoints[4], uniquePoints[5]
      );
    }
  }

  return new Float32Array(segments);
}

function deduplicatePoints(points: number[]): number[] {
  const result: number[] = [];
  for (let i = 0; i < points.length; i += 3) {
    let duplicate = false;
    for (let j = 0; j < result.length; j += 3) {
      const dx = points[i] - result[j];
      const dy = points[i + 1] - result[j + 1];
      const dz = points[i + 2] - result[j + 2];
      if (dx * dx + dy * dy + dz * dz < 1e-12) {
        duplicate = true;
        break;
      }
    }
    if (!duplicate) {
      result.push(points[i], points[i + 1], points[i + 2]);
    }
  }
  return result;
}
