import type { SampleGrid, ParametricSurfaceSample } from '@/sampling/grid-types';

export interface SurfaceMesh {
  vertices: Float32Array;
  normals: Float32Array;
  indices: Uint32Array;
  zMin: number;
  zMax: number;
}

export function gridToMesh(grid: SampleGrid): SurfaceMesh {
  const { xValues, yValues, zValues, rows, cols } = grid;

  const vertexCount = rows * cols;
  const vertices = new Float32Array(vertexCount * 3);
  const normals = new Float32Array(vertexCount * 3);

  let zMin = Infinity;
  let zMax = -Infinity;

  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const idx = j * cols + i;
      const x = xValues[i];
      const y = yValues[j];
      const z = zValues[j][i];

      vertices[idx * 3] = x;
      vertices[idx * 3 + 1] = y;
      vertices[idx * 3 + 2] = isNaN(z) ? 0 : z;

      if (!isNaN(z)) {
        if (z < zMin) zMin = z;
        if (z > zMax) zMax = z;
      }
    }
  }

  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const idx = j * cols + i;
      const z = zValues[j][i];

      if (isNaN(z)) {
        normals[idx * 3] = 0;
        normals[idx * 3 + 1] = 0;
        normals[idx * 3 + 2] = 1;
        continue;
      }

      const iPrev = Math.max(0, i - 1);
      const iNext = Math.min(cols - 1, i + 1);
      const jPrev = Math.max(0, j - 1);
      const jNext = Math.min(rows - 1, j + 1);

      const dx = xValues[iNext] - xValues[iPrev];
      const dzdx = (zValues[j][iNext] - zValues[j][iPrev]) / (dx || 1);

      const dy = yValues[jNext] - yValues[jPrev];
      const dzdy = (zValues[jNext][i] - zValues[jPrev][i]) / (dy || 1);

      let nx = -dzdx;
      let ny = -dzdy;
      let nz = 1;
      const len = Math.sqrt(nx * nx + ny * ny + nz * nz);
      normals[idx * 3] = nx / len;
      normals[idx * 3 + 1] = ny / len;
      normals[idx * 3 + 2] = nz / len;
    }
  }

  const indices: number[] = [];
  for (let j = 0; j < rows - 1; j++) {
    for (let i = 0; i < cols - 1; i++) {
      const i00 = j * cols + i;
      const i10 = j * cols + i + 1;
      const i01 = (j + 1) * cols + i;
      const i11 = (j + 1) * cols + i + 1;

      const z00 = zValues[j][i];
      const z10 = zValues[j][i + 1];
      const z01 = zValues[j + 1][i];
      const z11 = zValues[j + 1][i + 1];

      const hasNaN = isNaN(z00) || isNaN(z10) || isNaN(z01) || isNaN(z11);
      if (!hasNaN) {
        indices.push(i00, i10, i01);
        indices.push(i10, i11, i01);
      }
    }
  }

  return {
    vertices,
    normals,
    indices: new Uint32Array(indices),
    zMin: zMin === Infinity ? 0 : zMin,
    zMax: zMax === -Infinity ? 0 : zMax,
  };
}

export function parametricToMesh(sample: ParametricSurfaceSample): SurfaceMesh {
  const { uValues, vValues, xValues, yValues, zValues, rows, cols } = sample;

  const vertexCount = rows * cols;
  const vertices = new Float32Array(vertexCount * 3);
  const normals = new Float32Array(vertexCount * 3);

  let zMin = Infinity;
  let zMax = -Infinity;

  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const idx = j * cols + i;
      const x = xValues[j][i];
      const y = yValues[j][i];
      const z = zValues[j][i];

      vertices[idx * 3] = isNaN(x) ? 0 : x;
      vertices[idx * 3 + 1] = isNaN(y) ? 0 : y;
      vertices[idx * 3 + 2] = isNaN(z) ? 0 : z;

      if (!isNaN(z)) {
        if (z < zMin) zMin = z;
        if (z > zMax) zMax = z;
      }
    }
  }

  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const idx = j * cols + i;
      const z = zValues[j][i];
      const x = xValues[j][i];
      const y = yValues[j][i];

      if (isNaN(x) || isNaN(y) || isNaN(z)) {
        normals[idx * 3] = 0;
        normals[idx * 3 + 1] = 0;
        normals[idx * 3 + 2] = 1;
        continue;
      }

      const iPrev = Math.max(0, i - 1);
      const iNext = Math.min(cols - 1, i + 1);
      const jPrev = Math.max(0, j - 1);
      const jNext = Math.min(rows - 1, j + 1);

      const pX = vertices[idx * 3];
      const pY = vertices[idx * 3 + 1];
      const pZ = vertices[idx * 3 + 2];

      const duX = xValues[j][iNext] - xValues[j][iPrev];
      const duY = yValues[j][iNext] - yValues[j][iPrev];
      const duZ = zValues[j][iNext] - zValues[j][iPrev];

      const dvX = xValues[jNext][i] - xValues[jPrev][i];
      const dvY = yValues[jNext][i] - yValues[jPrev][i];
      const dvZ = zValues[jNext][i] - zValues[jPrev][i];

      let nx = duY * dvZ - duZ * dvY;
      let ny = duZ * dvX - duX * dvZ;
      let nz = duX * dvY - duY * dvX;
      const len = Math.sqrt(nx * nx + ny * ny + nz * nz);
      if (len > 1e-10) {
        normals[idx * 3] = nx / len;
        normals[idx * 3 + 1] = ny / len;
        normals[idx * 3 + 2] = nz / len;
      } else {
        normals[idx * 3] = 0;
        normals[idx * 3 + 1] = 0;
        normals[idx * 3 + 2] = 1;
      }
    }
  }

  const indices: number[] = [];
  for (let j = 0; j < rows - 1; j++) {
    for (let i = 0; i < cols - 1; i++) {
      const i00 = j * cols + i;
      const i10 = j * cols + i + 1;
      const i01 = (j + 1) * cols + i;
      const i11 = (j + 1) * cols + i + 1;

      const hasNaN =
        isNaN(xValues[j][i]) || isNaN(yValues[j][i]) || isNaN(zValues[j][i]) ||
        isNaN(xValues[j][i + 1]) || isNaN(yValues[j][i + 1]) || isNaN(zValues[j][i + 1]) ||
        isNaN(xValues[j + 1][i]) || isNaN(yValues[j + 1][i]) || isNaN(zValues[j + 1][i]) ||
        isNaN(xValues[j + 1][i + 1]) || isNaN(yValues[j + 1][i + 1]) || isNaN(zValues[j + 1][i + 1]);

      if (!hasNaN) {
        indices.push(i00, i10, i01);
        indices.push(i10, i11, i01);
      }
    }
  }

  return {
    vertices,
    normals,
    indices: new Uint32Array(indices),
    zMin: zMin === Infinity ? 0 : zMin,
    zMax: zMax === -Infinity ? 0 : zMax,
  };
}
