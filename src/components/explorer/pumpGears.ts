// Involute spur pair for the reference drawing. Retain the existing
// illustrated tooth counts. These are not 1HD-T replacement specifications.
export const driveCount = 23,
  drivenCount = 18;
export const drivenRotation = (a: number) => (-a * driveCount) / drivenCount;
export function gearProfile(spacing: number, driven: boolean) {
  const n = driven ? drivenCount : driveCount;
  const pitch = (spacing * n) / (driveCount + drivenCount);
  const toothModule = (2 * pitch) / n;
  const pressure = Math.PI / 9;
  const base = pitch * Math.cos(pressure);
  const root = pitch - toothModule * 1.09,
    tip = pitch + toothModule * 0.9;
  const involute = (a: number) => Math.tan(a) - a;
  const halfWidth = (r: number) =>
    Math.PI / (2 * n) -
    0.0015 +
    involute(pressure) -
    involute(Math.acos(Math.min(1, base / r)));
  const step = (2 * Math.PI) / n;
  // The driven wheel faces the driver with a tooth space at zero angle.
  const phase = driven ? Math.PI + step / 2 : 0;
  const outline: { y: number; z: number }[] = [];
  const add = (r: number, a: number) =>
    outline.push({ y: r * Math.cos(a), z: r * Math.sin(a) });
  for (let i = 0; i < n; i++) {
    const angle = phase + i * step;
    add(root, angle - step / 2);
    for (const sign of [-1, 1]) {
      if (sign < 0) add(root, angle - halfWidth(root));
      for (let j = 0; j <= 8; j++) {
        const r = base + ((tip - base) * (sign < 0 ? j : 8 - j)) / 8;
        add(r, angle + sign * halfWidth(r));
      }
      if (sign < 0) add(tip, angle);
      else add(root, angle + halfWidth(root));
    }
  }
  return { n, pitch, root, tip, step, phase, halfWidth, outline };
}
