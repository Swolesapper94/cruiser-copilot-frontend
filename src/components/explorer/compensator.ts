import * as T from "three";
import { Vector3, type Mesh } from "three";
import {
  boostLimit,
  boostResponse,
  leverSeat,
  linkAngle,
  type GovernorInput,
} from "./governor";

// 1HD-T only. RM172E FU-30, 38–39, 65–67. Coordinates, follower contour,
// lever lengths and travel are drawing choices, not pump dimensions.
export const bx = 0.09,
  diaphragmY = 1.974,
  drop = 0.134,
  baseY = 1.643;
export const pivot = new Vector3(-0.14, 1.285, 0);
export const pinY = 1.438;
export const noseX = -0.156;
export const shoeX = 0.169;
export const pinLength = bx - 0.055 - (noseX + 0.032);
export const contactZ = -0.126;
const axis = new Vector3(0, 0, 1);
const offset = new Vector3();
export const inputExamples = [
  { name: "Off boost", boost: 0, loss: 0 },
  { name: "On boost", boost: 1, loss: 0 },
  { name: "Lost signal", boost: 1, loss: 1 },
] as const;
export function compensatorAt(travel: number) {
  const limit = boostLimit(travel);
  const seat = leverSeat(linkAngle(limit));
  const dx = seat.x - pivot.x,
    dy = seat.y - pivot.y;
  // The face of the lower lever is tangent to the governor contact at the
  // full-load stop. Below that request the pin is clear of the stop.
  const angle =
    Math.atan2(dy, dx) +
    Math.acos((shoeX + 0.036 - pivot.x) / Math.hypot(dx, dy));
  const x =
    pivot.x +
    (noseX - pivot.x) * Math.cos(angle) -
    (pinY - pivot.y) * Math.sin(angle);
  const pin = x + 0.032;
  const radius = bx - pin - pinLength;
  return { angle, pin, radius, limit, down: drop * travel };
}
export function boostPose(input: GovernorInput) {
  const r = boostResponse(input);
  return { ...r, ...compensatorAt(r.travel) };
}
export function poseBoost(
  mesh: Mesh,
  b: ReturnType<typeof boostPose>,
  gap: number,
) {
  const drive = mesh.userData.drive;
  switch (drive) {
    case "cap":
      mesh.position.y += 0.63 * gap;
      break;
    case "boostCup":
      mesh.position.x += 0.32 * gap;
      break;
    case "membrane":
      mesh.morphTargetInfluences![0] = b.travel;
      mesh.position.y += 0.36 * gap;
      break;
    case "boostRod":
      mesh.position.y += 0.36 * gap - b.down;
      break;
    case "boostSpring":
      mesh.morphTargetInfluences![0] = b.travel;
      mesh.position.y += 0.13 * gap;
      break;
    case "boostPin":
      mesh.position.x += b.pin - rest.pin - 0.2 * gap;
      break;
    case "boostLever":
      mesh.quaternion.setFromAxisAngle(axis, b.angle);
      mesh.position
        .copy(pivot)
        .sub(offset.copy(pivot).applyQuaternion(mesh.quaternion));
      mesh.position.x -= 0.44 * gap;
      break;
    case "boostPivot":
      mesh.position.x -= 0.44 * gap;
      mesh.position.z += 0.28 * gap;
      break;
    case "leverSpring":
      mesh.morphTargetInfluences![0] =
        (b.pin - rest.pin) / (full.pin - rest.pin);
      mesh.position.x -= 0.61 * gap;
      break;
    case "plug":
      mesh.position.x -= 0.61 * gap;
      break;
  }
}
const rest = compensatorAt(0),
  full = compensatorAt(1);

// A dead-ended pressure reference. The arrows show force on the web,
// not a continuous stream of air through the compensator.
export function boostIndicators(root: T.Group) {
  const group = new T.Group();
  root.add(group);
  const air = new T.MeshBasicMaterial({
    color: 0x59c6ff,
    transparent: true,
    depthWrite: false,
  });
  const signal = new T.MeshBasicMaterial({ color: 0x92dcff });
  const hose = new T.Mesh(
    new T.TubeGeometry(
      new T.CatmullRomCurve3([
        new Vector3(0.4, 2.331, 0),
        new Vector3(0.56, 2.331, 0),
        new Vector3(0.686, 2.38, 0),
        new Vector3(0.765, 2.45, -0.06),
      ]),
      20,
      0.032,
      16,
    ),
    new T.MeshStandardMaterial({ color: 0x225779, roughness: 0.55 }),
  );
  const chamber = new T.Mesh(new T.CylinderGeometry(0.292, 0.31, 1, 48), air);
  const arrows = new T.Group();
  const shaft = new T.CylinderGeometry(0.009, 0.009, 1, 12);
  const tip = new T.ConeGeometry(0.03, 0.056, 20);
  const stems = [-0.154, 0, 0.154].map((x) => {
    const head = new T.Mesh(tip, signal),
      stem = new T.Mesh(shaft, signal);
    head.rotation.x = Math.PI;
    head.position.set(x, 0.028, 0.046);
    stem.position.set(x, 0, 0.046);
    arrows.add(stem, head);
    return stem;
  });
  group.add(chamber, arrows, hose);
  return {
    update(b: ReturnType<typeof boostPose> | null, gap: number) {
      group.visible = !!b && !gap;
      if (!group.visible || !b) return;
      const y = diaphragmY - b.down;
      chamber.position.set(bx, (2.206 + y) / 2, -0.015);
      chamber.scale.y = 2.206 - y;
      air.opacity = 0.16 * b.pressure;
      arrows.visible = b.pressure > 0.002;
      arrows.position.set(bx, y + 0.066, 0);
      hose.material.emissive.setHex(0x007fbb).multiplyScalar(b.pressure);
      for (const stem of stems) {
        stem.scale.y = 0.03 + 0.132 * b.pressure;
        stem.position.y = 0.053 + stem.scale.y / 2;
      }
    },
    dispose() {
      root.remove(group);
      for (const resource of [
        hose.material,
        hose.geometry,
        air,
        signal,
        chamber.geometry,
        shaft,
        tip,
      ])
        resource.dispose();
    },
  };
}
