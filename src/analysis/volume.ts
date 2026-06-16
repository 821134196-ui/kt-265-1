export function volumeOfRevolution(
  fn: (x: number) => number,
  a: number,
  b: number,
  n: number = 1000
): number {
  const h = (b - a) / n;
  let sum = 0;

  for (let i = 0; i <= n; i++) {
    const x = a + i * h;
    const y = fn(x);
    const y2 = y * y;
    let coefficient: number;

    if (i === 0 || i === n) {
      coefficient = 1;
    } else if (i % 2 === 1) {
      coefficient = 4;
    } else {
      coefficient = 2;
    }

    sum += coefficient * y2;
  }

  return Math.PI * h * sum / 3;
}
