import * as T from "three";
import {
  advanceAt,
  timerX,
  timerY,
  type TimerPart,
  type TimerState,
} from "./advance";
import type { makePump } from "./pumpModel";
import type { contactShading } from "./occlusion";
import { hardware } from "./surfaces";
import type { DrivePose } from "./driveLink";
import { mechanism } from "./kinematics";
import type { Route } from "./motion";
import { period } from "./engineCycle";
import { lobes } from "./pumpDrive";

type Pump = ReturnType<typeof makePump>;
const V = T.Vector3;
const drives: Record<string, TimerPart> = {
  timerCover: "lid",
  timerPiston: "piston",
  timerJournal: "journal",
  timerSpring: "coil",
  timerAdjuster: "adjuster",
  slidePin: "slidePin",
  roller: "follower",
  spindle: "plungerLift",
  rotor: "vane",
  blade: "vane",
};
function member(track: Pump["tracks"][number]): TimerPart | undefined {
  const { mesh, id } = track;
  const d = mesh.userData.drive;
  if (drives[d]) return drives[d];
  if (id === "rollers") return "carrier";
  if (id === "cam") return "face";
  if (id === "shaft") return "shaft";
  if (id === "feed") return "vane";
}
const accents: Record<TimerPart, number> = {
  carrier: 0x37948b,
  slidePin: 0xff9c32,
  follower: 0xb89150,
  face: 0xc9772a,
  plungerLift: 0x25b994,
  piston: 0x3098cc,
  journal: 0xffb257,
  coil: 0xda8646,
  lid: 0x469aba,
  adjuster: 0x708dac,
  vane: 0x42bccc,
  shaft: 0x7997ba,
};
export function visibleIn(view: TimerState["view"], part: TimerPart) {
  if (view === "drive") return true;
  if (view === "piston")
    return [
      "slidePin",
      "piston",
      "journal",
      "coil",
      "adjuster",
      "lid",
    ].includes(part);
  if (view === "lift")
    return ["slidePin", "carrier", "follower", "face", "plungerLift"].includes(
      part,
    );
  return part !== "vane" && part !== "shaft";
}

// Gauge marks stay on the housing datum. Neither arc length nor colour
// claims a calibrated advance angle. Arrows represent a pressure force.
function indicators(root: T.Group) {
  const group = new T.Group();
  const chamberMat = new T.MeshBasicMaterial({
    color: 0x0086bb,
    opacity: 0.3,
    transparent: true,
    depthWrite: false,
  });
  const load = new T.MeshBasicMaterial({ color: 0x0779a5 });
  const pressure = new T.Mesh(
    new T.CylinderGeometry(0.144, 0.144, 1, 40).rotateX(Math.PI / 2),
    chamberMat,
  );
  const tip = new T.ConeGeometry(0.026, 0.052, 18).rotateX(-Math.PI / 2);
  const stem = new T.CylinderGeometry(0.009, 0.009, 1, 12).rotateX(Math.PI / 2);
  const arrows = [-0.072, 0, 0.072].map((offset) => {
    const point = new T.Mesh(tip, load),
      line = new T.Mesh(stem, load);
    point.rotation.y = Math.PI;
    point.position.set(timerX - 0.141, timerY + offset, 0);
    line.position.copy(point.position);
    group.add(point, line);
    return { point, line };
  });
  const gauge = new T.Group();
  const ink = new T.MeshBasicMaterial({ color: 0x49736e });
  const brass = new T.MeshBasicMaterial({ color: 0xd57218 });
  const mark = new T.BoxGeometry(0.029, 0.043, 0.013);
  for (let i = -3; i <= 8; i++) {
    const tick = new T.Mesh(mark, ink);
    tick.rotation.x = -i * 0.035;
    tick.scale.y = i === 0 ? 1.8 : 1;
    tick.position.set(timerX, 0.659, 0).applyEuler(tick.rotation);
    gauge.add(tick);
  }
  const index = new T.Mesh(new T.ConeGeometry(0.035, 0.076, 16), brass);
  gauge.add(index);
  group.add(gauge, pressure);
  root.add(group);
  return {
    update(
      s: TimerState,
      b: ReturnType<typeof advanceAt>,
      gap: number,
      cold = false,
    ) {
      group.visible = !gap;
      const show = visibleIn(s.view, "piston");
      gauge.visible = cold || s.view === "linkage" || s.view === "lift";
      index.rotation.x = b.ringAngle;
      index.position.set(timerX, 0.588, 0).applyEuler(index.rotation);
      pressure.visible = show;
      const end = -0.487 + b.travel;
      pressure.position.set(timerX, timerY, (-0.665 + end) / 2);
      pressure.scale.z = 0.665 + end;
      chamberMat.opacity = 0.15 + 0.42 * b.pressure;
      for (const { point, line } of arrows) {
        point.visible = line.visible = show;
        point.position.z = end - 0.038;
        line.scale.z = 0.04 + 0.18 * b.pressure;
        line.position.z = end - 0.061 - line.scale.z / 2;
      }
    },
    dispose() {
      for (const r of [
        tip,
        stem,
        load,
        chamberMat,
        pressure.geometry,
        mark,
        ink,
        index.geometry,
        brass,
      ])
        r.dispose();
    },
  };
}

export function timerAssembly(
  pump: Pump,
  route: Route,
  shading?: ReturnType<typeof contactShading>,
) {
  const root = new T.Group();
  const rigid = pump.tracks.flatMap((t) => {
    const part = member(t);
    if (!part) return [];
    const mesh = new T.Mesh(t.mesh.geometry, hardware(true));
    mesh.userData = { ...t.mesh.userData, timerPart: part };
    mesh.name = t.id;
    mesh.castShadow = mesh.receiveShadow = true;
    shading?.include(mesh);
    root.add(mesh);
    return [{ mesh, part }];
  });
  const motion = mechanism(
    route,
    rigid.map((t) => t.mesh),
  );
  const aides = indicators(root);
  const get = (key: TimerPart) => rigid.find((t) => t.part === key)!.mesh;
  const pin = get("slidePin"),
    journal = get("journal"),
    piston = get("piston"),
    spring = get("coil"),
    cam = get("face"),
    plunger = get("plungerLift");
  let travel = 0;
  function set(p: DrivePose, solved?: ReturnType<typeof advanceAt>) {
    const state = p.timer!;
    const b = solved ?? advanceAt(state);
    travel = b.travel;
    motion.set(
      period * ((p.revolutions ?? 0) + p.turn + 0.5 / lobes),
      1,
      undefined,
      b.ringAngle,
    );
    aides.update(state, b, p.gap, p.run?.view === "cold");
    for (const { mesh, part } of rigid) {
      mesh.visible = visibleIn(state.view, part);
      const color = accents[part];
      const mat = mesh.material;
      mat.emissive.setHex(color);
      mat.emissiveIntensity = part === state.focus ? 0.2 : 0;
      mat.color
        .setHex(0xffffff)
        .lerp(
          mat.emissive,
          part === state.focus ? 0.4 : part === "carrier" ? 0.16 : 0,
        );
      const g = p.gap;
      if (part === "piston" || part === "journal") mesh.position.z += travel;
      if (part === "journal") {
        mesh.rotation.x = b.ringAngle;
        mesh.position.y += timerY * (1 - Math.cos(b.ringAngle));
        mesh.position.z -= timerY * Math.sin(b.ringAngle);
        mesh.position.x -= 0.43 * g;
        // Stagger the withdrawn journal so the open bore remains visible
        // in the orthographic inspection view.
        mesh.position.y -= 0.3 * g;
      }
      if (part === "coil") {
        mesh.morphTargetInfluences![0] = b.fraction;
        mesh.position.z += 0.27 * g;
      }
      if (part === "adjuster") mesh.position.z += 0.53 * g;
      if (part === "lid") mesh.position.z -= 0.34 * g;
      if (part === "slidePin")
        mesh.position.y += g * (state.view === "piston" ? 0.18 : -0.13);
      if (["lid", "adjuster", "piston", "journal", "coil"].includes(part))
        mesh.position.y -= g * (state.view === "piston" ? 0.09 : 0.46);
      if (part === "face") mesh.position.x += 0.34 * g;
      if (part === "plungerLift") mesh.position.x += 0.66 * g;
      if (part === "vane") mesh.position.x -= 0.33 * g;
      if (part === "shaft") mesh.position.x -= 0.66 * g;
    }
    root.updateMatrixWorld(true);
  }
  function anchor(key: string) {
    const part = key as TimerPart;
    const point: Record<TimerPart, number[]> = {
      slidePin: [timerX, -0.635, 0],
      journal: [timerX - 0.139, timerY, 0],
      coil: [timerX - 0.07, timerY, 0.42 + travel / 2],
      piston: [timerX - 0.135, timerY, -0.266],
      adjuster: [timerX, timerY, 0.86],
      lid: [timerX, timerY, -0.7],
      carrier: [timerX - 0.064, 0.37, -0.36],
      follower: [-0.315, 0.427, 0],
      face: [-0.108, 0.38, 0.38],
      plungerLift: [1.18, 0, 0],
      vane: [-1.1, 0.455, 0],
      shaft: [-1.85, 0, 0],
    };
    return new V().fromArray(point[part]).applyMatrix4(get(part).matrixWorld);
  }
  return {
    root,
    rigid,
    set,
    anchor,
    pin,
    journal,
    piston,
    spring,
    cam,
    plunger,
    dispose() {
      aides.dispose();
      for (const { mesh } of rigid) mesh.material.dispose();
      root.clear();
    },
  };
}
