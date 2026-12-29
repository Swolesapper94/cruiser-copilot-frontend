import { vaneRadius } from "./pumpParts";
import {
  crankAngle,
  camAngle,
  camHeight,
  valveLift,
  pumpAngle,
  turboAt,
  type EngineFrame,
  combustion,
  injection,
  beltPoint,
  centres,
} from "./engineCycle";
import { Vector3, type Mesh, type MeshStandardMaterial } from "three";
import type { Route } from "./motion";
import { hydraulicState, selectorTravel } from "./hydraulics";
import { reverseTrain as rev, pairs, spacing } from "./manualDrive";
import { gearAngle, shaftY } from "./governor";
import {
  pumpLift,
  roller as follower,
  stroke as pumpStroke,
} from "./pumpDrive";
import { crankStation } from "./crankGeometry";

import { runningPose } from "./runningGear";

const turn = Math.PI * 2;
const shaftAxis = new Vector3(1, 0, 0);
const covers: Record<string, string[]> = {
  frontAxle: ["beam", "carrier", "case", "caps", "actuator"],
  rearDiff: ["housing","case","caps"],
  knuckle: ["ball","body","retainer","shield","spindle","wiper","felt"],
  hub: ["cap","seal"], frontRide:["arm","bar","links"], rearRide:["bar","links"],
  steerBox:["housing","cover","relay","tie","joints","retainers","clamps","damper","hinge"],
  steerPump:["front","rear","plate","tank"], vacuum:["case","cover"],
  frontBrake:["body","seal","boots"], rearDisc:["bracket","shims"], rearDrum:["back"],
  damper:["reservoir"],
  bottom: [
    "block",
    "bridge",
    "bolts",
    "upper",
    "lower",
    "thrust",
    "rear",
    "seal",
  ],
  valvetrain: [
    "casting",
    "caps",
    "gasket",
    "bolts",
    "inlet",
    "camSeal",
    "thrust",
    "bearings",
    "guides",
    "seals",
  ],
  timing: [
    "case",
    "cover",
    "shield",
    "frontSeal",
    "pumpSeal",
    "damper",
    "pumpDrive",
    "oilGear",
  ],
  turbo: [
    "oil",
    "water",
    "shield",
    "stay",
    "drain",
    "manifold",
    "elbow",
    "intake",
    "signal",
  ],
  injectors: ["clamp", "bolt", "washer"],
  manual: ["case", "plate", "detent", "front", "rear", "lays", "pump"],
  transfer: [
    "case",
    "bearings",
    "tapers",
    "seals",
    "relief",
    "strainer",
    "pump",
  ],
  starter: ["field", "nose", "switch", "cap", "bolts"],
  alternator: [
    "frame",
    "end",
    "cover",
    "shield",
    "seal",
    "retainer",
    "insulators",
  ],
  pump: ["body", "boost", "timer", "solenoid", "head", "delivery"],
};
export function exposedPart(route: Route, id: string) {
  // In current and metering views keep the surrounding field and hydraulic
  // body available for the secondary overlay and for inspection.
  if (route.paths.some((path) => path.includes(route.assembly + "." + id)))
    return true;
  if (route.domain === "hydraulic")
    return [
      "pump",
      "converter",
      "strainer",
      "valve",
      "frontBody",
      "rearBody",
      "lowerBody",
      "manualValve",
      "spools",
      "separator",
      "c0",
      "c1",
      "c2",
      "b0",
      "b2",
      "b3",
      "f0",
      "f2",
    ].includes(id);
  if (route.assembly === "automatic")
    return [
      "converter",
      "turbine",
      "stator",
      "lockup",
      "pump",
      "input",
    ].includes(id);
  return !covers[route.assembly]?.includes(id);
}
function smooth(a: number, b: number, t: number) {
  const x = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
}

// The ratios here match the teeth on the illustrative meshes. They are not
// transmission specifications and must never enter the vehicle's fitment data.
const ratios: Record<string, number> = {
  first: pairs.first[1] / pairs.first[0],
  second: pairs.second[1] / pairs.second[0],
  third: pairs.third[1] / pairs.third[0],
  fifth: pairs.fifth[1] / pairs.fifth[0],
};
function offset(hub: string, id: string) {
  if (hub === "hub1")
    return id === "first" ? 0.18 : id === "second" ? -0.16 : 0;
  if (hub === "hub2")
    return id === "third" ? 0.135 : id === "direct" ? -0.13 : 0;
  if (hub === "hub4" && id === "reverse-manual") return -0.103;
  return hub === "hub3" && id === "fifth" ? -0.11 : 0;
}

// All hardware is authored in assembly coordinates. Rotate around its actual
// shaft before adding the independent exploded-view translation. Always solve
// from the rest pose so seeking, orbiting and changing separation never drift.
export function mechanism(route: Route, meshes: Mesh[]) {
  const range = hydraulicState(route);
  const poses = meshes.map((mesh) => {
    const { name, userData } = mesh;
    const { drive, station } = userData;
    const running = runningPose(route, mesh);
    const roller =
      drive === "roller"
        ? new Vector3(0, Math.cos(userData.azimuth), Math.sin(userData.azimuth))
        : undefined;
    const base = mesh.position.clone();
    const rest = mesh.quaternion.clone();
    const size = mesh.scale.clone();
    const { assembly, id } = route;
    const hot =
      assembly === "bottom" && name === "piston" + station
        ? route.paths.findIndex((path) => path[0] === "bottom." + name)
        : -1;
    const applied = range?.apply.includes(name);
    const reaction = range?.mechanical.includes(name);
    const light =
      hot >= 0 || applied || reaction || (range && name === "manualValve")
        ? (mesh.material as MeshStandardMaterial).emissive
        : undefined;
    const tint = light?.clone();
    const start =
      assembly === "bottom" && station ? crankStation(station, 0) : undefined;
    function reset() {
      mesh.position.copy(base);
      mesh.quaternion.copy(rest);
      mesh.scale.copy(size);
      if (assembly === "pump" && drive === "springs")
        mesh.morphTargetInfluences![0] = 0;
      if (light && tint) light.copy(tint);
    }
    function spin(angle: number, y = 0, z = 0) {
      mesh.rotation.x = angle;
      if (y || z) {
        const c = 1 - Math.cos(angle),
          s = Math.sin(angle);
        mesh.position.y += y * c + z * s;
        mesh.position.z += z * c - y * s;
      }
    }
    function compress(anchor: number, stroke: number, length: number) {
      mesh.scale.x = 1 - stroke / length;
      mesh.position.x += anchor * (1 - mesh.scale.x);
    }
    function spinZ(a: number, x: number, y: number) {
      mesh.rotation.z = a;
      const c = 1 - Math.cos(a),
        s = Math.sin(a);
      mesh.position.x += x * c + y * s;
      mesh.position.y += y * c - x * s;
    }
    function pose(
      t: number,
      lifts: number[],
      nozzle: number,
      frame: EngineFrame,
      ringAngle: number,
    ) {
      reset();
      if (running) return running(t);
      const angle = t * turn * 0.56;
      const p = mesh.position;
      switch (assembly) {
        case "bottom": {
          const crank = crankAngle(t);
          if (!start) {
            if (["crank", "flywheel", "plate"].includes(name)) spin(crank);
            break;
          }
          const next = crankStation(station, crank);
          if (["rod", "cap", "bearing", "rodBolts"].includes(name)) {
            spin(next.tilt - start.tilt, start.y, start.z);
            p.y += next.y - start.y;
            p.z += next.z - start.z;
          } else {
            p.y += next.p - start.p;
            if (light && tint) {
              const heat = combustion(t, station, frame.miss, frame.pump);
              light.r += 0.72 * heat;
              light.g += 0.128 * heat;
            }
          }
          break;
        }
        case "alternator": {
          if (["pulley", "nut", "rotor", "field", "rings"].includes(name))
            spin(angle);
          if (drive === "belt") {
            const r = 0.352,
              leg = 1.127,
              arc = Math.PI * r,
              length = 2 * leg + arc;
            const d = ((angle * r + userData.spacing * length) % length) - leg;
            spin(Math.min(Math.PI, Math.max(0, d / r)) - Math.PI / 2);
            p.y -= Math.max(0, -d, d - arc);
          }
          break;
        }
        case "starter": {
          // Close the bridge before turning the motor. Retain the accumulated
          // shaft angle across starts so the reduction gears never jump.
          const cycle = t / route.paths[0].length;
          const u = (cycle % 1) * 4,
            stroke = 0.09 * (smooth(0, 0.45, u) - smooth(3.45, 3.96, u));
          const motor = 3 * turn * (Math.floor(cycle) + smooth(0.45, 3.45, u));
          if (["armature", "windings", "commutator"].includes(name))
            spin(motor, 0.685);
          if (name === "idler") spin((-motor * 12) / 20, 0.261);
          if (
            [
              "shaft",
              "clutch",
              "pinion",
              "buffer",
              "retainer",
              "collar",
            ].includes(name)
          )
            spin((motor * 12) / 36, -0.49);
          if (
            [
              "plunger",
              "ball",
              "shaft",
              "pinion",
              "retainer",
              "buffer",
              "collar",
            ].includes(name) ||
            drive === "bridge"
          )
            p.x += stroke;
          if (name === "return") compress(-0.024, stroke, 0.406);
          break;
        }
        case "valvetrain": {
          if (name === "cam") spin(camAngle(t), camHeight);
          if (!userData.valve) break;
          const drop =
            lifts[2 * (station - 1) + (userData.valve === "intake" ? 0 : 1)];
          if (name === "springs") {
            mesh.scale.y = 1 - drop / 0.359;
            p.y += 0.741 * (1 - mesh.scale.y);
          } else if (!["seats", "seals", "guides"].includes(name)) p.y -= drop;
          break;
        }
        case "injectors": {
          const pulse = injection(
            t,
            userData.cylinder || nozzle,
            frame.blocked,
            frame.pump,
          );
          if (name === "needle" || name === "pin") p.x += pulse.lift;
          if (name === "spring") compress(-0.039, pulse.lift, 0.546);
          if (drive === "pressurePin") p.x += pulse.second;
          if (drive === "secondSpring") compress(0.422, pulse.second, 0.351);
          break;
        }
        case "turbo": {
          const turbo = frame;
          if (name === "rotor") spin(turbo.angle, 0.99, -0.527);
          if (name === "gate") spinZ(turbo.gate, -1.199, 0.963);
          if (drive === "pushrod") {
            // Keep the clevis on the lever pin and the inner end in the
            // diaphragm guide throughout the arc.
            const dx = 0.102 * Math.sin(turbo.gate),
              dy = 0.102 * (1 - Math.cos(turbo.gate));
            spinZ(Math.atan2(dy, 0.224 + dx), -1.199, 0.861);
            p.x += dx;
            p.y += dy;
          }
          break;
        }
        case "timing": {
          // Model faces forward. Its local Z axis points out of the engine.
          if (name === "crankGear" || name === "key")
            spinZ(-crankAngle(t), ...centres.crankGear);
          if (name === "idler")
            spinZ((crankAngle(t) * 22) / 39, ...centres.idler);
          if (name === "pumpGear" || name === "lower")
            spinZ(-pumpAngle(t), ...centres.lower);
          if (name === "upper") spinZ(-camAngle(t), ...centres.upper);
          if (userData.beltMark !== undefined) {
            const b = beltPoint(0, userData.beltMark),
              c = beltPoint(t, userData.beltMark);
            spinZ(c.angle - b.angle, b.x, b.y);
            p.x += c.x - b.x;
            p.y += c.y - b.y;
          }
          break;
        }
        case "pump": {
          const a = pumpAngle(t),
            // The drive phase is unchanged. The cam sees the difference
            // between shaft and ring angles, including roller rolling speed.
            lift = pumpLift(a - ringAngle);
          if (
            name === "shaft" ||
            name === "cam" ||
            drive === "spindle" ||
            drive === "rotor"
          )
            spin(a);
          if (
            (name === "cam" && drive !== "coupling") ||
            drive === "spindle" ||
            drive === "seat"
          )
            p.x += lift;
          if (drive === "springs")
            mesh.morphTargetInfluences![0] = lift / pumpStroke;
          if (roller) {
            const theta =
              (-(a - ringAngle) * follower.station) / follower.radius;
            mesh.quaternion.setFromAxisAngle(roller, theta);
            p.x += -follower.center * (Math.cos(theta) - 1);
            p.y += -follower.center * roller.z * Math.sin(theta);
            p.z -= -follower.center * roller.y * Math.sin(theta);
          }
          if (name === "rollers" && ringAngle) {
            mesh.rotateOnWorldAxis(shaftAxis, ringAngle);
            p.applyAxisAngle(shaftAxis, ringAngle);
          }
          if (drive === "weights" || drive === "flyweight")
            spin(gearAngle(a), shaftY);
          if (drive === "blade") {
            spin(a);
            const b = userData.azimuth + a,
              d = vaneRadius(b) - vaneRadius(userData.azimuth);
            p.y += d * Math.cos(b);
            p.z += d * Math.sin(b);
          }
          break;
        }
        case "manual": {
          const counter = (-angle * pairs.input[0]) / pairs.input[1];
          const output =
            id === "direct"
              ? angle
              : id === "reverse-manual"
                ? (counter * rev.lower) / rev.output
                : -counter * ratios[id];
          if (name === "idler" && !userData.fixed)
            spin((-output * rev.output) / rev.idler, rev.y, rev.z);
          if (name === "reverse")
            spin((output * rev.output) / rev.lower, -spacing);
          if (name === "input") spin(angle);
          if (name === "counter" || name === "hub4") spin(counter, -0.88);
          if (name in ratios) spin(-counter * ratios[name]);
          if (name === "needles")
            spin((output - counter * ratios[userData.gear]) / 2);
          if (
            [
              "output",
              "hub1",
              "hub2",
              "hub3",
              "keys",
              "sleeve1",
              "fourth",
              "ring1",
              "ring2",
              "ring3",
              "ring5",
            ].includes(name)
          )
            spin(output);
          const hub =
            drive === "sleeve" ? (name === "sleeve1" ? "hub1" : name) : drive;
          if (hub) p.x += offset(hub, id) * smooth(0, 0.38, t);
          break;
        }
        case "transfer": {
          const intermediate = (-angle * 27) / 34;
          const high = (-intermediate * 34) / 28,
            low = (-intermediate * 21) / 42;
          const output =
            id === "low-full"
              ? (-intermediate * 20) / 42
              : id === "low-part"
                ? low
                : high;
          const shift = smooth(0, 0.38, t);
          if (["input", "inputGear", "pto"].includes(name)) spin(angle, 0.897);
          if (["idler", "lowSleeve"].includes(name)) spin(intermediate);
          if (name === "idlerLow") spin((-output * 42) / 20);
          if (name === "high") spin(high, -0.922);
          if (name === "low") spin(low, -0.922);
          if (
            [
              "hub",
              "range",
              "sync",
              "solid",
              "carrier",
              "spider",
              "frontSide",
              "rearSide",
              "rear",
              "speed",
              "centre",
              "dog",
            ].includes(name) ||
            (id !== "two" && ["front", "driveHub"].includes(name))
          )
            spin(output, -0.922);
          if (name === "lowSleeve" && id === "low-full") p.x += 0.1 * shift;
          if (["range", "rangeFork"].includes(name))
            p.x +=
              (id === "low-full" ? 0 : id === "low-part" ? 0.14 : -0.14) *
              shift;
          if (
            ["dog", "selector"].includes(name) &&
            (id === "four" || id === "low-part")
          )
            p.x -= 0.116 * shift;
          break;
        }
        case "automatic": {
          if (name === "converter" || drive === "impellerDrive") spin(angle);
          if (range) {
            // No inferred ratio or timed engagement. Keep the selected
            // steady state through every pass of the tracing overlay.
            if (name === "manualValve") p.x += selectorTravel(range.selector);
            if (light)
              light.setHex(applied ? 0x993607 : reaction ? 0x075670 : 0x14634b);
            break;
          }
          // Example turbine lag under fluid coupling. Only the converter and
          // pump are modelled here, without inferring a downstream gear state.
          if (["input", "turbine", "lockup"].includes(name))
            spin(angle * (id === "locked" ? 1 : id === "fluid" ? 0.63 : 0));
          if (name === "lockup" && id === "locked")
            p.x -= 0.043 * smooth(0, 0.38, t);
          break;
        }
      }
    }
    return { pose, reset };
  });
  const lifts: number[] = [];
  return {
    set(t: number, nozzle = 1, frame = turboAt(t), ringAngle = 0) {
      if (route.assembly === "valvetrain")
        for (let i = 0; i < 12; i++)
          lifts[i] = valveLift(t, 1 + Math.floor(i / 2), i % 2 === 0);
      for (const p of poses) p.pose(t, lifts, nozzle, frame, ringAngle);
    },
    reset() {
      for (const p of poses) p.reset();
    },
  };
}
