import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import rig from "./deliveryRig.json";
import { injectorInlet } from "./injectorModel";
import { deliverySeat, outlets } from "./pumpParts";

// Keep straight sections at the unions and round only the formed bends.
function formedPipe(points: T.Vector3[]) {
  const path = new T.CurvePath<T.Vector3>();
  let last = points[0];
  for (let i = 1; i < points.length - 1; i++) {
    const corner = points[i];
    const before = points[i - 1].distanceTo(corner);
    const after = points[i + 1].distanceTo(corner);
    const radius = Math.min(rig.pipe.bendRadius, before * 0.46, after * 0.46);
    const a = corner.clone().lerp(points[i - 1], radius / before);
    const b = corner.clone().lerp(points[i + 1], radius / after);
    path.add(new T.LineCurve3(last, a));
    path.add(new T.QuadraticBezierCurve3(a, corner, b));
    last = b;
  }
  path.add(new T.LineCurve3(last, points.at(-1)!));
  return path;
}

// A chamfered hex nut over the male thread and a round neck around the pipe.
// Both profiles are hollow and the local +Y axis points away from the seat.
function union(seat: T.Vector3, axis: T.Vector3, scale: number) {
  const profile = (points: number[][], sides: number) =>
    new T.LatheGeometry(points.map(([r, h]) => new T.Vector2(r, h)), sides)
      .scale(scale, scale, scale)
      .applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), axis))
      .translate(seat.x, seat.y, seat.z);
  return [
    profile([
      [0.026, -0.068], [0.074, -0.068], [0.087, -0.056],
      [0.087, 0.038], [0.073, 0.052], [0.026, 0.052], [0.026, -0.068],
    ], 6),
    profile([
      [0.052, 0.05], [0.052, 0.065], [0.041, 0.076],
      [0.041, 0.094], [0.036, 0.099], [0.021, 0.099], [0.021, 0.05],
    ], 24),
  ];
}

// RM172E FU-3, FU-16, FU-41. Each pipe seats on its own delivery holder.
// Use the same schematic event sequence as deliveryAt. The bend offsets and
// starting socket are illustrative, never an installation map for the A–F marks.
export function injectionPipe(cylinder: number, pump: T.Group, holder: T.Object3D) {
  const binding = rig.stations[cylinder - 1];
  if (!binding || binding.station !== cylinder) throw Error("Unknown delivery station");
  const { y, z } = outlets[binding.phase];
  const start = pump.localToWorld(new T.Vector3(deliverySeat, y, z));
  const out = new T.Vector3().fromArray(rig.outlet.axis).transformDirection(pump.matrixWorld);
  const { x, angle, seat } = injectorInlet;
  const inlet = new T.Vector3(-Math.sin(angle), Math.cos(angle), 0);
  const end = holder.localToWorld(new T.Vector3(x, 0, 0).addScaledVector(inlet, seat));
  inlet.transformDirection(holder.matrixWorld);
  const [length, offset, rise] = rig.pipe.bends[cylinder - 1];
  const bend = start.clone().addScaledVector(out, length);
  const approach = end.clone().addScaledVector(inlet, rig.pipe.approach);
  const height = end.y + rise;
  const path = formedPipe([
    start,
    bend,
    new T.Vector3(bend.x, height, bend.z + offset),
    new T.Vector3(approach.x, height, bend.z + offset),
    approach,
    end,
  ]);
  const pieces = [...union(start, out, 1), ...union(end, inlet, 0.82)];
  const unions = mergeGeometries(pieces);
  pieces.forEach((g) => g.dispose());
  return { path, unions };
}
