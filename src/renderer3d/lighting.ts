export function computePhong(
  normal: [number, number, number],
  lightDir: [number, number, number],
  viewDir: [number, number, number],
  baseColor: [number, number, number],
  ambient: number,
  diffuse: number,
  specular: number,
  shininess: number
): [number, number, number] {
  const nLen = Math.sqrt(normal[0] * normal[0] + normal[1] * normal[1] + normal[2] * normal[2]);
  if (nLen < 1e-10) return [ambient * baseColor[0], ambient * baseColor[1], ambient * baseColor[2]];

  const nx = normal[0] / nLen;
  const ny = normal[1] / nLen;
  const nz = normal[2] / nLen;

  const lLen = Math.sqrt(lightDir[0] * lightDir[0] + lightDir[1] * lightDir[1] + lightDir[2] * lightDir[2]);
  const lx = lightDir[0] / lLen;
  const ly = lightDir[1] / lLen;
  const lz = lightDir[2] / lLen;

  const vLen = Math.sqrt(viewDir[0] * viewDir[0] + viewDir[1] * viewDir[1] + viewDir[2] * viewDir[2]);
  const vx = viewDir[0] / vLen;
  const vy = viewDir[1] / vLen;
  const vz = viewDir[2] / vLen;

  const hx = lx + vx;
  const hy = ly + vy;
  const hz = lz + vz;
  const hLen = Math.sqrt(hx * hx + hy * hy + hz * hz);
  const hnx = hx / hLen;
  const hny = hy / hLen;
  const hnz = hz / hLen;

  const nDotL = Math.max(0, nx * lx + ny * ly + nz * lz);
  const nDotH = Math.max(0, nx * hnx + ny * hny + nz * hnz);
  const specPow = Math.pow(nDotH, shininess);

  const r = ambient * baseColor[0] + diffuse * nDotL * baseColor[0] + specular * specPow;
  const g = ambient * baseColor[1] + diffuse * nDotL * baseColor[1] + specular * specPow;
  const b = ambient * baseColor[2] + diffuse * nDotL * baseColor[2] + specular * specPow;

  return [Math.min(1, r), Math.min(1, g), Math.min(1, b)];
}
