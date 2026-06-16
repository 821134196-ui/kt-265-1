export function createViewMatrix(
  azimuth: number,
  elevation: number,
  distance: number,
  target: [number, number, number]
): Float32Array {
  const az = azimuth * Math.PI / 180;
  const el = elevation * Math.PI / 180;

  const eyeX = target[0] + distance * Math.sin(az) * Math.cos(el);
  const eyeY = target[1] + distance * Math.sin(el);
  const eyeZ = target[2] + distance * Math.cos(az) * Math.cos(el);

  const fX = target[0] - eyeX;
  const fY = target[1] - eyeY;
  const fZ = target[2] - eyeZ;
  const fLen = Math.sqrt(fX * fX + fY * fY + fZ * fZ);
  const fnX = fX / fLen;
  const fnY = fY / fLen;
  const fnZ = fZ / fLen;

  const sX = fnY * 0 - fnZ * 1;
  const sY = fnZ * 0 - fnX * 0;
  const sZ = fnX * 1 - fnY * 0;

  const sLen = Math.sqrt(sX * sX + sY * sY + sZ * sZ);
  const snX = sLen > 1e-10 ? sX / sLen : 1;
  const snY = sLen > 1e-10 ? sY / sLen : 0;
  const snZ = sLen > 1e-10 ? sZ / sLen : 0;

  const uX = snY * fnZ - snZ * fnY;
  const uY = snZ * fnX - snX * fnZ;
  const uZ = snX * fnY - snY * fnX;

  const out = new Float32Array(16);
  out[0] = snX;  out[4] = snY;  out[8] = snZ;   out[12] = -(snX * eyeX + snY * eyeY + snZ * eyeZ);
  out[1] = uX;   out[5] = uY;   out[9] = uZ;    out[13] = -(uX * eyeX + uY * eyeY + uZ * eyeZ);
  out[2] = fnX;  out[6] = fnY;  out[10] = fnZ;  out[14] = -(fnX * eyeX + fnY * eyeY + fnZ * eyeZ);
  out[3] = 0;    out[7] = 0;    out[11] = 0;     out[15] = 1;

  return out;
}

export function createProjectionMatrix(
  fov: number,
  aspect: number,
  near: number,
  far: number
): Float32Array {
  const f = 1.0 / Math.tan(fov * Math.PI / 360);
  const nf = 1 / (near - far);

  const out = new Float32Array(16);
  out[0] = f / aspect;
  out[1] = 0;
  out[2] = 0;
  out[3] = 0;

  out[4] = 0;
  out[5] = f;
  out[6] = 0;
  out[7] = 0;

  out[8] = 0;
  out[9] = 0;
  out[10] = (far + near) * nf;
  out[11] = -1;

  out[12] = 0;
  out[13] = 0;
  out[14] = 2 * far * near * nf;
  out[15] = 0;

  return out;
}
