import * as T from "three";
import type { RunFrame } from "./runningPump";
import type { makePump } from "./pumpModel";
import type { contactShading } from "./occlusion";
import { mechanism } from "./kinematics";
import { hardware } from "./surfaces";
import { period } from "./engineCycle";
import { lobes, low, stroke } from "./pumpDrive";
import type { Route } from "./motion";
import type { DrivePose } from "./driveLink";
import {
  boostPose,
  poseBoost,
  bx,
  diaphragmY,
  boostIndicators,
} from "./compensator";
import {
  springZ,
  springY,
  speedSpan,
  gearAngle,
  governorPose,
  poseGovernor,
  shaftY,
} from "./governor";
import {
  deliveryAt,
  governorView,
  boostView,
  boostTargets,
  governorTargets,
  type GovernorPart,
  ringEdge,
  type MeterPart,
} from "./metering";

const V = T.Vector3;
const governorDrives: Partial<Record<string, GovernorPart>> = {
  cap: "cap",
  boostCup: "cap",
  membrane: "diaphragm",
  boostRod: "rod",
  boostSpring: "returnCoil",
  bushing: "guide",
  boostLever: "rocker",
  boostPivot: "rocker",
  boostPin: "pin",
  leverSpring: "followerSpring",
  plug: "followerSpring",
  governorDrive: "gear",
  linkPivot: "link",
  weights: "weights",
  flyweight: "weights",
  governorSleeve: "sleeve",
  governorAxis: "sleeve",
  governorLink: "link",
  adjustingLever: "throttle",
  speedSpring: "spring",
};
const colors = {
  diaphragm: 0x44e4c7,
  rod: 0x7de4fa,
  pin: 0xffb653,
  rocker: 0xf0ad58,
  cap: 0x78b6fc,
  returnCoil: 0xffb653,
  guide: 0xffbf5c,
  followerSpring: 0x83dfdc,
  gear: 0x82adde,
  cam: 0xffaa60,
  weights: 0x46ceba,
  sleeve: 0xffb552,
  link: 0x77a3ff,
  throttle: 0x5fa9ef,
  spring: 0xef8439,
  head: 0x6fafff,
  ring: 0xffaf36,
  plunger: 0x36c4ad,
  valve: 0xff8034,
};
const fluids = {
  deliver: 0xef690f,
  spill: 0xb242bd,
  fill: 0x008dc5,
  close: 0x478aa8,
  return: 0x729797,
};
// Open the head or the compensator housing for the active study. The marker locates the real cross port even while covered.
// The cut is in assembly space so the far side remains intact when orbiting.
function windowed(mat: T.MeshStandardMaterial, boost = false) {
  const original = mat.onBeforeCompile;
  const key = mat.customProgramCacheKey();
  const section = { value: 0 };
  mat.side = T.DoubleSide;
  mat.customProgramCacheKey = () =>
    key + (boost ? "-compensator" : "-meter-head");
  mat.onBeforeCompile = (program, renderer) => {
    original.call(mat, program, renderer);
    program.uniforms.meterCut = section;
    // The workshop shader's grain coordinates carry a texture scale. Keep
    // the clipping plane in unscaled coordinates shared with ray picking.
    const varying = "varying vec3 meterPosition;\n";
    program.vertexShader =
      varying +
      program.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nmeterPosition=position;",
      );
    program.fragmentShader =
      varying +
      "uniform float meterCut;\n" +
      program.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
       if (meterCut > .5 && ( ${boost ? "meterPosition.z > -.031 && meterPosition.y < 2.25" : "meterPosition.x < 1.525 && dot(meterPosition.yz,vec2(.82,.57)) > -.108"} )) discard;
       if (meterCut > .5 && !gl_FrontFacing) outgoingLight *= vec3(.62,.74,.76);
       #include <opaque_fragment>
    `,
      );
  };
  return section;
}

// Schematic paths over the metal, not a claim about hidden drilling dimensions.
// A path is made once and repositioned without allocating geometry per frame.
function stream(root: T.Group) {
  const line = new T.MeshBasicMaterial({
    transparent: true,
    opacity: 0.88,
    depthTest: false,
    depthWrite: false,
  });
  const dots = new T.MeshBasicMaterial({
    color: 0xfff8db,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const tube = new T.CylinderGeometry(0.016, 0.016, 1, 16);
  const ball = new T.SphereGeometry(0.019, 14, 10);
  const segments = Array.from({ length: 5 }, () => new T.Mesh(tube, line));
  const pulses = Array.from({ length: 8 }, () => new T.Mesh(ball, dots));
  const group = new T.Group();
  group.add(...segments, ...pulses);
  root.add(group);
  segments.forEach((m) => (m.renderOrder = 6));
  pulses.forEach((m) => (m.renderOrder = 7));
  const direction = new V(),
    up = new V(0, 1, 0);
  function draw(
    points: T.Vector3[],
    time: number,
    color: number,
    close: boolean,
  ) {
    group.visible = points.length > 1;
    if (!group.visible) return;
    line.color.setHex(color);
    let length = 0;
    for (const [i, m] of segments.entries()) {
      const a = points[i],
        b = points[i + 1];
      m.visible = !!b;
      if (!b) continue;
      m.scale.x = m.scale.z = close ? 0.45 : 1;
      direction.subVectors(b, a);
      m.scale.y = direction.length();
      length += m.scale.y;
      m.position.lerpVectors(a, b, 0.5);
      m.quaternion.setFromUnitVectors(up, direction.normalize());
    }
    for (const [i, m] of pulses.entries()) {
      m.scale.setScalar(close ? 0.57 : 1);
      m.visible = i * 0.145 < length;
      if (!m.visible) continue;
      let x = (time * 2 + i * 0.145) % length;
      for (const [j, seg] of segments.entries()) {
        if (x <= seg.scale.y) {
          m.position.lerpVectors(points[j], points[j + 1], x / seg.scale.y);
          break;
        }
        x -= seg.scale.y;
      }
    }
  }
  return {
    draw,
    dispose() {
      for (const r of [line, dots, tube, ball]) r.dispose();
    },
  };
}

export function meteringAssembly(
  pump: ReturnType<typeof makePump>,
  route: Route,
  shading?: ReturnType<typeof contactShading>,
) {
  const root = new T.Group();
  const rigid = pump.tracks
    .filter(
      (t) =>
        ["plunger", "head", "delivery", "governor", "cam"].includes(t.id) ||
        t.mesh.userData.drive === "governorDrive" ||
        (t.id === "boost" && !!governorDrives[t.mesh.userData.drive]),
    )
    .map(({ mesh: src, id, travel }) => {
      const part: MeterPart =
        governorDrives[src.userData.drive] ??
        (id === "cam"
          ? "cam"
          : id === "delivery"
            ? "valve"
            : id === "head"
              ? "head"
              : src.userData.drive === "spillRing"
                ? "ring"
                : "plunger");
      const mat = hardware(true),
        mesh = new T.Mesh(src.geometry, mat);
      mesh.name = id;
      mesh.userData = { ...src.userData, meterPart: part };
      const cut =
        part === "cap"
          ? windowed(mat, true)
          : part === "head" && !src.userData.drive
            ? windowed(mat)
            : null;
      if (!cut) shading?.include(mesh);
      mesh.receiveShadow = true;
      mesh.castShadow = !cut;
      root.add(mesh);
      return { mesh, part, cut, travel };
    });
  const motion = mechanism(
    route,
    rigid.map((t) => t.mesh),
  );
  const head = rigid.find((t) => t.part === "head")!.mesh;
  const ring = rigid.find((t) => t.part === "ring")!.mesh;
  const spindle = rigid.find((t) => t.mesh.userData.drive === "spindle")!.mesh;
  const get = (drive: string) =>
    rigid.find((t) => t.mesh.userData.drive === drive)!.mesh;
  // Follow the lower shoe in the default comparison pose, clear of the spring.
  const weight = rigid.find(
      (t) =>
        t.mesh.userData.drive === "flyweight" &&
        t.mesh.userData.azimuth === Math.PI,
    )!.mesh,
    slider = get("governorSleeve"),
    arm = get("governorLink"),
    pedal = get("adjustingLever"),
    spring = get("speedSpring"),
    gear = get("governorDrive");
  const flow = stream(root);
  const pressure = boostIndicators(root);
  const membrane = get("membrane"),
    cone = get("boostRod"),
    bump = get("boostPin"),
    rocker = get("boostLever"),
    coil = get("boostSpring");
  let lift = 0,
    springExtension = 0;

  const chamber = new T.Mesh(
    new T.CylinderGeometry(0.084, 0.084, 1, 40).rotateZ(-Math.PI / 2),
    new T.MeshStandardMaterial({ metalness: 0.28, roughness: 0.24 }),
  );
  const outlet = new T.Mesh(
    new T.TorusGeometry(0.098, 0.018, 12, 44).rotateY(Math.PI / 2),
    new T.MeshBasicMaterial({ color: 0xff8c31 }),
  );
  const spill = new T.Mesh(
    new T.TorusGeometry(0.092, 0.009, 12, 46).rotateY(Math.PI / 2),
    new T.MeshBasicMaterial({ color: fluids.spill }),
  );
  const marker = new T.Mesh(
    new T.SphereGeometry(0.028, 18, 12),
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.97,
      depthTest: false,
      depthWrite: false,
    }),
  );
  marker.renderOrder = 8;
  const highlights = [chamber, outlet, spill, marker];
  root.add(...highlights);
  function set(p: DrivePose, sync?: RunFrame) {
    const state = p.meter!;
    const r = sync?.delivery ?? deliveryAt(p.turn, state);
    const regulating = governorView(state.view);
    const detail = state.view === "weights";
    const governor =
      sync?.governor ??
      (regulating && state.governor ? governorPose(state.governor) : undefined);
    const compensator =
      (sync || boostView(state.view)) && state.governor
        ? boostPose(state.governor)
        : null;
    const zoom = state.view === "diaphragm";
    lift = compensator?.down ?? 0;
    springExtension = governor
      ? governor.end.distanceTo(governor.start) - speedSpan
      : 0;
    const hiddenFlow = p.run?.view === "cold" || p.run?.view === "control";
    pressure.update(
      p.run && p.run.view !== "whole" && p.run.view !== "control"
        ? null
        : compensator,
      p.gap,
    );
    const close = state.view === "port";
    const section = state.view === "section" || close;
    const partial = section && !p.gap && !hiddenFlow;
    const angle = p.turn + (p.revolutions ?? 0) + 0.5 / lobes;
    motion.set(period * angle, 1, undefined, sync?.timing.ringAngle);
    for (const { mesh, part, cut, travel } of rigid) {
      const drive = mesh.userData.drive;
      const governorPart = part in governorTargets;
      if (part in boostTargets) {
        mesh.visible = !!compensator;
        if (compensator) poseBoost(mesh, compensator, p.gap);
      } else if (governor) {
        poseGovernor(mesh, gearAngle(angle * Math.PI * 2), governor);
        mesh.visible = sync
          ? true
          : detail
            ? part === "weights" || part === "sleeve"
            : governorPart ||
              part === "ring" ||
              drive === "spindle" ||
              drive === "seat";
        if (zoom) mesh.visible = false;
        // The joined view positions exploded groups together.
        if (!sync && p.gap && compensator) {
          mesh.position.y -= 0.32;
        } else if (!sync && p.gap) {
          if (part === "gear" || part === "cam") mesh.position.y -= 0.28;
          if (part === "cam") mesh.position.x -= 0.2;
          if (part === "weights" || part === "gear" || drive === "governorAxis")
            mesh.position.x -= 0.52;
          if (part === "sleeve" && drive !== "governorAxis")
            mesh.position.x -= 0.19;
          if (part === "throttle" || part === "spring") mesh.position.y += 0.24;
          if (part === "ring" || part === "plunger") mesh.position.y -= 0.28;
        }
      } else {
        mesh.visible =
          !governorPart && (!close || part === "ring" || drive === "spindle");
        mesh.position.x += (travel.x - 1.3) * p.gap;
      }
      if (part === "ring") mesh.position.x += r.ringShift;
      if (cut)
        cut.value =
          part === "cap"
            ? compensator && (!p.gap || drive === "boostCup")
              ? 1
              : 0
            : partial
              ? 1
              : 0;
      const mat = mesh.material;
      const tint = colors[part];
      mat.emissive.setHex(tint);
      const highlight =
        state.focus === part && drive !== "weights" && drive !== "governorAxis";
      mat.emissiveIntensity = highlight ? 0.14 : 0;
      mat.color.setHex(0xffffff).lerp(mat.emissive, highlight ? 0.21 : 0);
    }
    const tip = 1.3215 + low + stroke * r.height;
    chamber.visible = partial && !close;
    chamber.position.x = (tip + 1.49) / 2;
    chamber.scale.x = 1.49 - tip;
    chamber.material.color.setHex(fluids[r.stage]);
    chamber.material.emissive.setHex(fluids[r.stage]).multiplyScalar(0.45);
    const { y, z } = r.outlet;
    outlet.position.set(2.112, y, z);
    outlet.visible =
      !hiddenFlow && !regulating && !close && !p.gap && r.stage === "deliver";
    spill.visible = partial && r.stage === "spill";
    spill.position.x = r.portX;
    const a = angle * Math.PI * 2;
    const radial = (distance: number) =>
      new V(r.portX, Math.cos(a) * distance, Math.sin(a) * distance);
    marker.position.copy(radial(0.087));
    marker.visible = partial || (regulating && !zoom && !detail && !p.gap);
    marker.scale.setScalar(close ? 0.44 : 0.75);
    marker.material.color.setHex(r.open ? fluids.spill : 0x28464a);
    const paths: T.Vector3[] = [];
    const cavity = new V(chamber.position.x, 0, 0);
    if (regulating && !zoom && !detail && !p.gap && r.stage === "spill") {
      spill.visible = true;
      paths.push(
        new V(tip, 0, 0),
        new V(r.portX, 0, 0),
        radial(0.128),
        radial(0.24),
      );
    } else if (
      regulating &&
      !zoom &&
      !detail &&
      !p.gap &&
      r.stage === "deliver"
    ) {
      paths.push(
        new V(tip, 0, 0),
        new V(1.07 + spindle.position.x, 0, 0),
        new V(1.07 + spindle.position.x, y * 0.4, z * 0.4),
      );
    } else if (partial) {
      if (r.stage === "deliver") {
        const groove = 1.07 + spindle.position.x;
        paths.push(
          cavity,
          new V(groove, 0, 0),
          new V(groove, y * 0.35, z * 0.35),
          new V(1.28, y, z),
          new V(2.125, y, z),
        );
      } else if (r.stage === "spill") {
        paths.push(
          cavity,
          new V(r.portX, 0, 0),
          radial(0.128),
          radial(0.24).add(new V(0.045, 0, 0)),
        );
      } else if (r.stage === "fill") {
        paths.push(new V(1.222, 0.7, 0), new V(1.222, 0.21, 0), cavity);
      }
    }
    if (close && r.stage !== "spill") paths.length = 0;
    flow.draw(paths, r.phase, fluids[r.stage], close);
    root.updateMatrixWorld(true);
  }
  function anchor(key: string) {
    if (key === "diaphragm")
      return new V(bx - 0.19, diaphragmY - lift, 0.06).applyMatrix4(
        membrane.matrixWorld,
      );
    if (key === "returnCoil")
      return new V(bx + 0.153, 1.78 - lift / 2, 0).applyMatrix4(
        coil.matrixWorld,
      );
    if (key === "pin")
      return new V(-0.052, 1.438, 0).applyMatrix4(bump.matrixWorld);
    if (key === "rocker")
      return new V(-0.14, 1.285, 0.126).applyMatrix4(rocker.matrixWorld);
    if (key === "cap")
      return new V(0.35, 2.331, 0).applyMatrix4(get("cap").matrixWorld);
    if (key === "rod")
      return new V(bx, 1.393, 0).applyMatrix4(cone.matrixWorld);
    if (key === "cam") return new V(-0.112, 0.367, 0);
    if (key === "weights")
      return new V(-0.358, shaftY - 0.23, 0).applyMatrix4(weight.matrixWorld);
    if (key === "sleeve")
      return new V(-0.115, shaftY, 0.087).applyMatrix4(slider.matrixWorld);
    if (key === "link")
      return new V(0.446, 0.447, 0.19).applyMatrix4(arm.matrixWorld);
    if (key === "throttle")
      return new V(-0.729, 1.557, 0.519).applyMatrix4(pedal.matrixWorld);
    if (key === "spring")
      return new V(
        -0.24 + springExtension * 0.65,
        springY,
        springZ,
      ).applyMatrix4(spring.matrixWorld);
    if (key === "gear")
      return new V(-0.806, 0, 0).applyMatrix4(gear.matrixWorld);
    if (key === "port") return marker.position.clone();
    if (key === "ring")
      return new V(ringEdge - 0.123, 0.088, 0.08).applyMatrix4(
        ring.matrixWorld,
      );
    if (key === "head") return new V(1.49 + head.position.x, 0.42, 0);
    return new V(0.75 + spindle.position.x, 0, 0);
  }
  return {
    root,
    head,
    rigid,
    membrane,
    cone,
    bump,
    rocker,
    coil,
    weight,
    slider,
    arm,
    pedal,
    spring,
    ring,
    spindle,
    marker,
    outlet,
    chamber,
    anchor,
    set,
    dispose() {
      for (const t of rigid) t.mesh.material.dispose();
      flow.dispose();
      pressure.dispose();
      for (const m of highlights) {
        m.geometry.dispose();
        m.material.dispose();
      }
      root.clear();
    },
  };
}
