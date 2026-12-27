// Toyota RM172E FU-31, 68–69, 90–91. Illustrative drawing coordinates.
// The 1HD-T timer and fast-idle checks use fuel temperature as the reference.
// Do not infer a wax temperature, stroke in mm or a time constant from these.
export const waxPivot = { x: -0.557, y: 0.07 };
export const idlePivot = { x: -0.45, y: 0.84 };
export const upperArm = 0.717,
  lowerArm = 0.47,
  coldArm = 0.3;
export const stopZ = 0.536,
  stopRadius = 0.05,
  toe = 0.047;
export function coldAt(warm: number) {
  // Solve the idle-up roller against the governor adjusting lever's flank.
  // The driver can lift the adjusting lever clear of this minimum setting.
  const minimum = 0.145 * (1 - warm);
  const throttle = 0.32 - 0.78 * minimum;
  const stopX =
    -0.729 +
    stopZ * Math.tan(throttle) +
    (0.0855 + stopRadius) / Math.cos(throttle);
  const idleAngle = Math.asin((idlePivot.x - stopX) / upperArm);
  const toeX = idlePivot.x + lowerArm * Math.sin(idleAngle);
  const toeY = idlePivot.y - lowerArm * Math.cos(idleAngle);
  // Two contacting round pads. Their centres remain two radii apart
  // even as the ends of the two arms move through different arcs.
  const dx = toeX - waxPivot.x,
    dy = toeY - waxPivot.y,
    d = Math.hypot(dx, dy);
  const leverAngle =
    Math.atan2(dy, dx) +
    Math.acos(
      (coldArm * coldArm + d * d - (2 * toe) ** 2) / (2 * coldArm * d),
    ) -
    Math.PI / 2;
  const rodX = waxPivot.x - coldArm * Math.sin(leverAngle) + toe;
  return { minimum, idleAngle, leverAngle, rodX, stopX, toeX, toeY };
}
export const rodRest = coldAt(1).rodX;
