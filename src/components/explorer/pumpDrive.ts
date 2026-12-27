// Reference-model coordinates, never instrument readings. RM172E FU-51,
// FU-56 and FU-57 establish the arrangement, not a measured lift law.
export const lobes = 6;
export const low = -0.038;
export const stroke = 0.07;
export const roller = {
  center: -0.315,
  radius: 0.105,
  station: 0.427,
  length: 0.223,
};
export const pumpTravel = (angle: number) => (1 + Math.cos(lobes * angle)) / 2;
export const pumpLift = (angle: number) => low + stroke * pumpTravel(angle);

// The running surface is the envelope of the cylinder over the full lift.
// Merely adding lift at the radial centreline buries the shoulder of the
// roller in the ramp. Sweep its circular section in the tangential direction.
// At the inner land, continue the innermost track up to the bore.
const section = Array.from({ length: 81 }, (_, i) => {
  const a = (i / 80 - 0.5) * Math.PI;
  return {
    across: roller.radius * Math.sin(a),
    axial: roller.center + roller.radius * Math.cos(a),
  };
});
export function camFace(radius: number, azimuth: number) {
  const r = Math.max(roller.station - roller.length / 2, radius);
  let x = -Infinity;
  for (const { across, axial } of section) {
    const offset = Math.asin(across / r);
    x = Math.max(x, axial - pumpLift(offset - azimuth));
  }
  return x;
}

// One normalized revolution of the distributor. Start in the valley, not
// at an assumed injection point. The angles are pump angles, not crank angles.
export function driveReading(turn: number) {
  const sweep = turn * lobes;
  const part = sweep % 1;
  const phase =
    part < 0.01 || part > 0.99
      ? "Low point"
      : Math.abs(part - 0.5) < 0.01
        ? "Peak lift"
        : part < 0.5
          ? "Rising"
          : "Returning";
  return {
    phase,
    number: Math.min(lobes, 1 + Math.floor(sweep)),
    height: pumpTravel((turn + 0.5 / lobes) * 2 * Math.PI),
  };
}
