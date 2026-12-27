// RM172E FU-3, FU-47, FU-56–59, FU-61. Local X points toward the head.
// Normalized examples in the governing range. No RPM or calibrated spring law.
import { Quaternion, Vector3, type Mesh } from "three";
import { stroke } from "./pumpDrive";
export type GovernorInput = {
  throttle: number;
  speed: number;
  // A common RPM input for the assembled pump. Standalone examples
  // retain their original normalized speed range.
  shaftRatio?: number;
  boost?: number;
  // Normalized difference between intake and chamber during signal loss.
  loss?: number;
  cutback?: boolean;
};
export const examples = [
  { name: "Light pedal", throttle: 0.16, speed: 0.29 },
  { name: "Add throttle", throttle: 0.89, speed: 0.29 },
  { name: "Speed rises", throttle: 0.89, speed: 0.94 },
];
export const initialInput: GovernorInput = { throttle: 0.64, speed: 0.45 };
export const shaftY = 0.753;
export const hingeX = -0.527,
  hingeRadius = 0.226;
export const ballX = 0.446,
  ballY = 0.161;
const pivotY = 0.447;
export const shaftX = -0.729,
  springZ = 0.33,
  springY = 1.035,
  springEnd = 0.205;
export const speedSpan = springEnd - shaftX;
export const speedStretch = 0.34;
const freeSpan = 0.826;
const contactX = 0.211;
const heelX = 0.033,
  heelDepth = 0.113;
export const sleeveLeft = hingeX + heelX + 0.025;
export const sleeveRight = contactX - 0.043;
// The travel comes from the very same two spill settings as the cross port.
export const lowSetting = 0.28,
  highSetting = 0.78;
// FU-84–85 show a lower full-load limit, a rising region and a plateau.
// Normalized stops illustrate this shape ONLY. There is no conversion to kPa,
// test stand volume or a destination-specific pump calibration.
export const boostLimit = (travel: number) => 0.32 + 0.68 * travel;
export function boostResponse(input: GovernorInput) {
  const pressure = Math.max(0, (input.boost ?? 1) - (input.loss ?? 0));
  const travel = Math.max(0, Math.min(1, (pressure - 0.1) / 0.8));
  return { pressure, travel, limit: boostLimit(travel) };
}
export const linkAngle = (demand: number) =>
  Math.asin(
    ((demand - 1) * (highSetting - lowSetting) * stroke) / (pivotY - ballY),
  );
export function leverSeat(lever: number) {
  const c = Math.cos(lever),
    s = Math.sin(lever);
  return new Vector3(
    ballX + (springEnd - ballX) * c - (springY - pivotY) * s,
    pivotY + (springEnd - ballX) * s + (springY - pivotY) * c,
    springZ,
  );
}
// Quasi-static moment balance, solved at the actual moving anchors. The
// normalized force constant covers flyweight mass, gear speed and leverage.
// The model has no measured rates, inertia, preload or damper time constant.
export function balance(input: GovernorInput) {
  const { pressure, travel, limit } = boostResponse(input);
  const omega = input.shaftRatio ?? 0.4 + 0.6 * input.speed;
  // Fixed opposing load sets the illustrative idle equilibrium. Only
  // centrifugal force scales with the square of the shaft speed.
  const bias = input.shaftRatio === undefined ? 0 : 0.125;
  // An early cutback example changes the balance, never the gear ratio.
  const effort = omega ** 2 * (input.cutback ? 2.2 : 1);
  const throttle = 0.32 - 0.78 * input.throttle;
  const start = new Vector3(
    shaftX + springZ * Math.sin(throttle),
    springY,
    springZ * Math.cos(throttle),
  );
  function residual(demand: number) {
    const a = linkAngle(demand);
    const end = leverSeat(a);
    const length = end.distanceTo(start);
    const extension = Math.max(0, length - freeSpan);
    const arm =
      ((end.y - pivotY) * (end.x - start.x) -
        (end.x - ballX) * (end.y - start.y)) /
      length;
    const shoe =
      (shaftY - pivotY) * Math.cos(a) + (contactX - ballX) * Math.sin(a);
    return extension * arm - 0.69 * (effort + bias) * shoe;
  }
  let lo = 0,
    hi = 1;
  if (residual(0) <= 0) hi = 0;
  else if (residual(1) >= 0) lo = 1;
  else
    for (let i = 0; i < 22; i++) {
      const mid = (lo + hi) / 2;
      if (residual(mid) > 0) lo = mid;
      else hi = mid;
    }
  const request = (lo + hi) / 2;
  const demand = Math.min(request, limit);
  const lever = linkAngle(demand);
  const end = leverSeat(lever);
  return {
    request,
    demand,
    omega,
    effort,
    pressure,
    travel,
    limit,
    lever,
    throttle,
    start,
    end,
    extension: Math.max(0, end.distanceTo(start) - freeSpan),
    residual: residual(demand),
  };
}
export { drivenRotation as gearAngle } from "./pumpGears";
export function governorPose(input: GovernorInput) {
  const result = balance(input);
  const { demand, lever } = result;
  const ringShift = (demand - 1) * (highSetting - lowSetting) * stroke;

  const c = Math.cos(lever),
    s = Math.sin(lever);
  // The upper shoe bears on the end of the sleeve. Its axial travel is
  // imposed by the same rigid link that carries the ball pin below the pivot.
  const slide = (contactX - ballX) * (c - 1) - (shaftY - pivotY) * s;
  // Solve heelX*cos(a)+heelDepth*sin(a)=heelX+slide at the washer.
  const tilt =
    Math.asin((heelX + slide) / Math.hypot(heelX, heelDepth)) -
    Math.atan2(heelX, heelDepth);
  return { ...result, ringShift, slide, tilt };
}
const pivot = new Vector3(ballX, pivotY, 0);
const throttleAxis = new Vector3(shaftX, 0, 0);
const xAxis = new Vector3(1, 0, 0),
  yAxis = new Vector3(0, 1, 0),
  zAxis = new Vector3(0, 0, 1);
const axis = new Vector3(0, shaftY, 0);
const hinge = new Vector3(hingeX, hingeRadius, 0);
const delta = new Vector3();
const before = new Quaternion();
const springRest = new Vector3(shaftX, springY, springZ);
// Flyweights are drawn once in their local radial plane. Rock each on its
// own tangential fulcrum before carrying it around the common shaft.
export function poseWeight(mesh: Mesh, spin: number, tilt: number) {
  const a = spin + mesh.userData.azimuth;
  mesh.rotation.set(a, 0, tilt, "XYZ");
  mesh.quaternion.multiply(
    before.setFromAxisAngle(xAxis, -mesh.userData.azimuth),
  );
  mesh.position
    .copy(hinge)
    .applyAxisAngle(xAxis, a)
    .add(axis)
    .sub(
      delta
        .copy(hinge)
        .applyAxisAngle(xAxis, mesh.userData.azimuth)
        .add(axis)
        .applyQuaternion(mesh.quaternion),
    );
}
export function poseGovernor(
  mesh: Mesh,
  spin: number,
  g: ReturnType<typeof governorPose>,
) {
  switch (mesh.userData.drive) {
    case "flyweight":
      poseWeight(mesh, spin, g.tilt);
      break;
    case "governorSleeve":
      mesh.position.x = g.slide;
      break;
    case "governorLink":
      mesh.quaternion.setFromAxisAngle(zAxis, g.lever);
      mesh.position
        .copy(pivot)
        .sub(delta.copy(pivot).applyQuaternion(mesh.quaternion));
      break;
    case "adjustingLever":
      mesh.quaternion.setFromAxisAngle(yAxis, g.throttle);
      mesh.position
        .copy(throttleAxis)
        .sub(delta.copy(throttleAxis).applyQuaternion(mesh.quaternion));
      break;
    case "speedSpring":
      delta.subVectors(g.end, g.start);
      // Only coil pitch changes. Eyelets and damper seat translate rigidly.
      mesh.morphTargetInfluences![0] =
        (delta.length() - speedSpan) / speedStretch;
      mesh.quaternion.setFromUnitVectors(xAxis, delta.normalize());
      mesh.position
        .copy(g.start)
        .sub(delta.copy(springRest).applyQuaternion(mesh.quaternion));
      break;
  }
}
