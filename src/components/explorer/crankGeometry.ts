// Shared authoring units. Big and small end centres must stay one rod length
// apart at every crank angle. Positive rotation follows the 1HD-T crank throws.
export function crankStation(n: number, rotation: number) {
  const phase = ([0, 1, -1, -1, 1, 0][n - 1] * Math.PI * 2) / 3;
  const angle = rotation + phase;
  const y = 0.39 * Math.cos(angle),
    z = 0.39 * Math.sin(angle);
  const len = 1.133,
    dy = Math.sqrt(len * len - z * z);
  return { angle, y, z, len, dy, p: y + dy, tilt: -Math.asin(z / len) };
}
