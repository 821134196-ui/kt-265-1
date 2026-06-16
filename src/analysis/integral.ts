export function simpsonIntegral(
  fn: (x: number) => number,
  a: number,
  b: number,
  n: number = 300
): number {
  const evenN = n % 3 !== 0 ? n + (3 - (n % 3)) : n;
  const h = (b - a) / evenN;
  let sum = fn(a) + fn(b);

  for (let i = 1; i < evenN; i++) {
    const x = a + i * h;
    const coefficient = i % 3 === 0 ? 2 : 3;
    sum += coefficient * fn(x);
  }

  return (3 * h / 8) * sum;
}

export function trapzIntegral(
  fn: (x: number) => number,
  a: number,
  b: number,
  n: number = 1000
): number {
  const h = (b - a) / n;
  let sum = (fn(a) + fn(b)) / 2;

  for (let i = 1; i < n; i++) {
    sum += fn(a + i * h);
  }

  return h * sum;
}
