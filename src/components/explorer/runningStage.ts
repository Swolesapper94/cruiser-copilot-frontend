import * as T from "three";
import {
  coldAt,
  idlePivot,
  waxPivot,
  rodRest,
  coldArm,
  upperArm,
  stopZ,
} from "./coldStart";
import { runningAt, coldTargets, type ColdPart } from "./runningPump";
import { timerAssembly } from "./timerStage";
import { meteringAssembly } from "./meteringStage";
import { hardware } from "./surfaces";
import type { DrivePose } from "./driveLink";
import type { makePump } from "./pumpModel";
import type { contactShading } from "./occlusion";
import type { Route } from "./motion";

const V = T.Vector3;
const rest = coldAt(1);
export function runningAssembly(
  pump: ReturnType<typeof makePump>,
  route: Route,
  shading?: ReturnType<typeof contactShading>,
) {
  const root = new T.Group();
  const timer = timerAssembly(pump, route, shading);
  const meter = meteringAssembly(pump, route, shading);
  root.add(timer.root, meter.root);
  const cold = pump.tracks
    .filter((t) => t.id === "acsd")
    .map((t) => {
      const part = t.mesh.userData.drive as ColdPart;
      const mesh = new T.Mesh(t.mesh.geometry, hardware(true));
      mesh.name = t.id;
      mesh.userData = { ...t.mesh.userData, coldPart: part };
      mesh.castShadow = mesh.receiveShadow = true;
      shading?.include(mesh);
      root.add(mesh);
      return { part, mesh };
    });
  // Timer and metering studies share certain original meshes. Render the
  // shaft and roller ring once, and let the metering study own the spindle.
  const common = new Set(meter.rigid.map((t) => t.mesh.geometry));
  const lower = timer.rigid.filter((t) => !common.has(t.mesh.geometry));
  const rigid = [...lower, ...meter.rigid, ...cold];
  const coldMesh = (k: string) => cold.find((t) => t.part === k)!.mesh;
  function set(p: DrivePose) {
    const run = p.run!;
    const f = runningAt(run, p.turn);
    const { view, focus } = run;
    const joined = view === "whole",
      close = view === "cold",
      control = view === "control";
    const g = p.gap;
    timer.set({ ...p, timer: f.timer }, f.timing);
    meter.set({ ...p, meter: f.meter }, f);
    timer.root.visible = joined || close;
    for (const t of timer.rigid) {
      const { mesh, part } = t;
      mesh.visible =
        timer.root.visible &&
        !common.has(mesh.geometry) &&
        (!close || !(part === "shaft" || part === "vane"));
    }
    for (const { mesh, part, travel } of meter.rigid) {
      const drive = mesh.userData.drive;
      if (close)
        mesh.visible =
          part === "throttle" ||
          part === "spring" ||
          part === "link" ||
          part === "cam";
      if (control) mesh.visible = !["head", "valve"].includes(part);
      if (view === "delivery")
        mesh.visible = ["plunger", "ring", "head", "valve", "cam"].includes(
          part,
        );
      if (g) {
        if (part === "head" || part === "valve")
          mesh.position.x += (travel.x - 1.3) * g;
        if (part === "cam") mesh.position.x += 0.34 * g;
        if (part === "plunger" || part === "ring") mesh.position.x += 0.66 * g;
        if (mesh.name === "governor") mesh.position.y += 0.34 * g;
        if (drive === "governorDrive") mesh.position.x -= 0.66 * g;
        if (mesh.name === "boost") mesh.position.y += 0.54 * g;
      }
    }
    for (const { mesh, part } of cold) {
      mesh.visible = run.fit !== "absent" && (joined || close);
      const pivot = part === "idleLever" ? idlePivot : waxPivot;
      const a =
        part === "idleLever"
          ? f.wax.idleAngle - rest.idleAngle
          : part === "coldLever"
            ? f.wax.leverAngle - rest.leverAngle
            : 0;
      mesh.rotation.set(0, 0, a);
      mesh.position.set(
        pivot.x * (1 - Math.cos(a)) + pivot.y * Math.sin(a),
        pivot.y * (1 - Math.cos(a)) - pivot.x * Math.sin(a),
        0,
      );
      if (part === "waxRod") mesh.position.x += f.wax.rodX - rodRest;
      if (g) {
        mesh.position.z +=
          g * (part === "idleLever" ? 0.86 : part === "coldLever" ? 0.69 : 0.3);
        mesh.position.x +=
          g * (part === "waxBody" ? 0.5 : part === "waxRod" ? 0.15 : -0.32);
      }
      mesh.material.emissive.setHex(0xe48328);
      mesh.material.emissiveIntensity = focus === part ? 0.24 : 0;
    }
    root.updateMatrixWorld(true);
  }
  function anchor(key: string) {
    if (key in coldTargets) {
      const m = coldMesh(key);
      const p =
        key === "waxBody"
          ? new V(0.075, waxPivot.y + coldArm, 1.152)
          : key === "waxRod"
            ? new V(rodRest + 0.056, waxPivot.y + coldArm, 1.05)
            : key === "idleLever"
              ? new V(
                  rest.stopX,
                  idlePivot.y + upperArm * Math.cos(rest.idleAngle),
                  stopZ + 0.31,
                )
              : key === "idleBracket"
                ? new V(idlePivot.x, idlePivot.y, 0.68)
                : new V(waxPivot.x, waxPivot.y, 1.05);
      return p.applyMatrix4(m.matrixWorld);
    }
    if (lower.some((t) => t.part === key)) return timer.anchor(key);
    if (key === "valve") {
      const valve = meter.rigid.find((t) => t.part === "valve")!.mesh;
      return new V(1.88, 0.394, 0.228).applyMatrix4(valve.matrixWorld);
    }
    if (key === "cam")
      return new V(-0.112, 0.367, 0).applyMatrix4(
        meter.rigid.find((t) => t.part === "cam")!.mesh.matrixWorld,
      );
    return meter.anchor(key);
  }
  return {
    root,
    rigid,
    timer,
    meter,
    cold,
    anchor,
    set,
    dispose() {
      timer.dispose();
      meter.dispose();
      for (const t of cold) t.mesh.material.dispose();
      root.clear();
    },
  };
}
