export function pickCoordinate(
  fn: (x: number) => number,
  screenX: number,
  screenY: number,
  screenToWorld: (sx: number, sy: number) => [number, number],
  worldToScreen: (x: number, y: number) => [number, number]
): { x: number; y: number; screenX: number; screenY: number } | null {
  const [wx] = screenToWorld(screenX, screenY);
  const wy = fn(wx);

  if (!isFinite(wx) || !isFinite(wy)) return null;

  const [snapSx, snapSy] = worldToScreen(wx, wy);

  const dist = Math.sqrt(
    (snapSx - screenX) ** 2 + (snapSy - screenY) ** 2
  );

  if (dist > 20) return null;

  return { x: wx, y: wy, screenX: snapSx, screenY: snapSy };
}
