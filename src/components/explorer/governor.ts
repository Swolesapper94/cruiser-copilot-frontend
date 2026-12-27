// RM172E FU-3, FU-47, FU-56–59, FU-61. Local X points toward the head.
// Normalized examples in the governing range. No RPM or calibrated spring law.
import { Quaternion, Vector3, type Mesh } from "three";
import { stroke } from "./pumpDrive";
export type GovernorInput = { throttle: number; speed: number };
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
const shaftX = -0.729,
  springZ = 0.265;
const contactX = 0.211;
const heelX = 0.033,
  heelDepth = 0.113;
export const sleeveLeft = hingeX + heelX + 0.025;
export const sleeveRight = contactX - 0.043;
// The travel comes from the very same two spill settings as the cross port.
export const lowSetting = 0.28,
  highSetting = 0.78;
export function balance({ throttle, speed }: GovernorInput) {
  // Centrifugal effort grows with the square of speed. The opposing spring
  // bias sets the travel available between the model's two fuel stops.
  const omega = 0.3 + 0.7 * speed;
  const effort = omega ** 2;
  const bias = 0.31 + 0.86 * throttle;
  const demand = Math.max(0, Math.min(1, bias - 1.07 * effort));
  return { demand, omega, effort, bias };
}
export const gearAngle = (pumpAngle: number) => (-pumpAngle * 23) / 18; // mesh teeth only
export function governorPose(input: GovernorInput) {
  const { demand, omega } = balance(input);
  const ringShift = (demand - 1) * (highSetting - lowSetting) * stroke;
  const lever = Math.asin(ringShift / (pivotY - ballY));
  const c = Math.cos(lever),
    s = Math.sin(lever);
  // The upper shoe bears on the end of the sleeve. Its axial travel is
  // imposed by the same rigid link that carries the ball pin below the pivot.
  const slide = (contactX - ballX) * (c - 1) - (shaftY - pivotY) * s;
  // Solve heelX*cos(a)+heelDepth*sin(a)=heelX+slide at the washer.
  const tilt =
    Math.asin((heelX + slide) / Math.hypot(heelX, heelDepth)) -
    Math.atan2(heelX, heelDepth);
  const throttle = 0.32 - 0.78 * input.throttle;
  const start = new Vector3(
    shaftX + springZ * Math.sin(throttle),
    1.035,
    springZ * Math.cos(throttle),
  );
  const end = new Vector3(0.205 - ballX, 1.035 - pivotY, springZ)
    .applyAxisAngle(zAxis, lever)
    .add(pivot);
  return { omega, demand, ringShift, lever, slide, tilt, throttle, start, end };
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
const springRest = new Vector3(shaftX, 1.035, springZ);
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
      mesh.scale.x = delta.length() / (0.205 - shaftX);
      mesh.quaternion.setFromUnitVectors(xAxis, delta.normalize());
      mesh.position
        .copy(g.start)
        .sub(
          delta
            .copy(springRest)
            .multiply(mesh.scale)
            .applyQuaternion(mesh.quaternion),
        );
      break;
  }
}
