import * as T from "three";
import { runningAssembly } from "./runningStage";
import type { ColdPart } from "./runningPump";
import { timerAssembly } from "./timerStage";
import { timerX, type TimerPart } from "./advance";
import { meteringAssembly } from "./meteringStage";
import { boostView, governorView, type MeterPart } from "./metering";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { makePump } from "./pumpModel";
import type { contactShading } from "./occlusion";
import { mechanism } from "./kinematics";
import { hardware } from "./surfaces";
import { period } from "./engineCycle";
import { lobes } from "./pumpDrive";
import type { Route } from "./motion";
import { driveKey, type DriveKey, type DrivePose } from "./driveLink";

type Pump = ReturnType<typeof makePump>;
type Shading = ReturnType<typeof contactShading>;

// The explorer can already be in motion, exploded or in a repair pose.
// Borrow only its original buffers. All transforms and materials are local.
export function driveAssembly(pump: Pump, route: Route, shading?: Shading) {
  const root = new T.Group();
  const ghost = new T.MeshBasicMaterial({
    color: 0x405f64,
    transparent: true,
    opacity: 0.053,
    depthWrite: false,
  });
  const tracks = pump.tracks.map(({ mesh: source, id, travel }) => {
    const key = "pump." + id;
    const solid = driveKey(key);
    const mat = solid ? hardware(true) : ghost;
    const mesh = new T.Mesh(source.geometry, mat);
    mesh.name = id;
    mesh.userData = { ...source.userData };
    mesh.castShadow = mesh.receiveShadow = solid;
    if (mat instanceof T.MeshStandardMaterial)
      shading?.include(
        mesh as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>,
      );
    root.add(mesh);
    return { mesh, key, travel, solid };
  });
  const rigid = tracks.filter((t) => t.solid);
  const motion = mechanism(
    route,
    rigid.map((t) => t.mesh),
  );
  const cam = rigid.find(
    (t) => t.key === "pump.cam" && !t.mesh.userData.drive,
  )!.mesh;
  const plunger = rigid.find((t) => t.mesh.userData.drive === "spindle")!.mesh;
  function set(p: DrivePose) {
    // The rollers do not make an integer number of turns per pump cycle.
    motion.set(period * ((p.revolutions ?? 0) + p.turn + 0.5 / lobes));
    for (const { mesh, key, travel, solid } of tracks) {
      if (!solid) {
        mesh.visible = p.context === "pump";
        mesh.position.copy(travel).multiplyScalar(p.gap);
        continue;
      }
      mesh.visible =
        p.context !== "pair" ||
        (key !== "pump.rollers" && mesh.userData.drive !== "coupling");
      mesh.position.addScaledVector(travel, p.gap);
      const mat = mesh.material as T.MeshStandardMaterial;
      const active = key === p.selected;
      const accent =
        key === "pump.cam"
          ? 0xfd9b47
          : key === "pump.plunger"
            ? 0x47ceb5
            : 0x84b4ef;
      mat.emissive.setHex(accent);
      mat.emissiveIntensity = active ? 0.16 : 0;
      mat.color.setHex(0xffffff).lerp(mat.emissive, active ? 0.24 : 0);
    }
    root.updateMatrixWorld(true);
  }
  return {
    root,
    rigid,
    cam,
    plunger,
    set,
    dispose() {
      for (const { mesh } of rigid) mesh.material.dispose();
      ghost.dispose();
      root.clear();
    },
  };
}

export function driveStage(
  field: HTMLElement,
  renderer: T.WebGLRenderer,
  environment: T.Texture,
  pump: Pump,
  route: Route,
  shading: Shading,
  software: boolean,
  select: (key: DriveKey | MeterPart | TimerPart | ColdPart) => void,
  metering: boolean | "timer" | "running" = false,
) {
  const world = new T.Scene();
  world.environment = environment;
  world.environmentIntensity = 0.79;
  const rig =
    metering === "running"
      ? runningAssembly(pump, route, shading)
      : metering === "timer"
        ? timerAssembly(pump, route, shading)
        : metering
          ? meteringAssembly(pump, route, shading)
          : driveAssembly(pump, route, shading);
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 64);
  const canvas = renderer.domElement;
  field.append(canvas);
  canvas.style.pointerEvents = "none";
  canvas.style.cursor = "";
  const control = new OrbitControls(camera, field);
  control.enablePan = false;
  control.minZoom = 0.65;
  control.maxZoom = 4;
  control.rotateSpeed = 0.65;
  const key = new T.DirectionalLight(0xfff4df, 2.2);
  key.position.set(-3, 5, 4);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(software ? 512 : 1024);
  Object.assign(key.shadow.camera, {
    left: -2.9,
    right: 2.9,
    bottom: -2.9,
    top: 2.9,
    near: 0.1,
    far: 14,
  });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.normalBias = 0.004;
  key.shadow.bias = -0.00021;
  const edge = new T.DirectionalLight(0xdceeff, 1.7);
  edge.position.set(3, 1, -4);
  world.add(
    rig.root,
    key,
    key.target,
    edge,
    new T.HemisphereLight(0xf2fbff, 0xa09a8a, 0.54),
  );
  const axis = new T.Line(
    new T.BufferGeometry().setFromPoints([
      new T.Vector3(metering ? -0.18 : -1.7, 0, 0),
      new T.Vector3(metering ? 4.3 : 3, 0, 0),
    ]),
    new T.LineDashedMaterial({
      color: 0x466d6c,
      dashSize: 0.05,
      gapSize: 0.04,
      transparent: true,
      opacity: 0.55,
    }),
  );
  axis.computeLineDistances();
  world.add(axis);
  const ray = new T.Raycaster();
  let pose: DrivePose | undefined;
  let frame = 0,
    disposed = false,
    running = false,
    dragging = false;
  let anchors: SVGGElement[] = [];
  function paint() {
    frame = 0;
    if (!pose || disposed) return;
    const w = field.clientWidth,
      h = field.clientHeight;
    if (!w || !h) return;
    const fast = running || dragging;
    const density = Math.min(
      software ? (fast ? 0.92 : 1.45) : fast ? 1.65 : 2.4,
      Math.max(devicePixelRatio, 1.4),
      Math.sqrt(2500000 / (w * h)),
    );
    if (
      canvas.width !== Math.floor(w * density) ||
      canvas.height !== Math.floor(h * density)
    )
      renderer.setDrawingBufferSize(w, h, density);
    const context = pose.context === "pump";
    const face = pose.meter?.view === "outlets" && !pose.gap;
    const close = pose.meter?.view === "port";
    const governor = governorView(pose.meter?.view);
    const weights = pose.meter?.view === "weights";
    const boost = boostView(pose.meter?.view),
      zoom = pose.meter?.view === "diaphragm";
    const timer = pose.timer?.view;
    const view = pose.run?.view;
    const dimensions = view
      ? {
          whole: [5.32, 4.17],
          cold: [3.2, 3.4],
          control: [3.45, 3.63],
          delivery: [3.4, 2.29],
        }[view]
      : undefined;
    const width = dimensions
      ? dimensions[0] + pose.gap * 3.05
      : timer
        ? (timer === "drive"
            ? 4.75
            : timer === "lift"
              ? 3.2
              : timer === "piston"
                ? 2.63
                : 2.98) +
          pose.gap * 1.04
        : boost
          ? zoom
            ? 1.8 + pose.gap
            : 3.02 + pose.gap * 0.65
          : governor
            ? (weights ? 1.69 : 2.93) + pose.gap * 0.59
            : close
              ? 0.73
              : pose.meter
                ? face
                  ? 2.1
                  : 2.63 + pose.gap * 2.12
                : context
                  ? 5.4 + pose.gap * 11
                  : pose.context === "pair"
                    ? 2.25 + 0.92 * pose.gap
                    : 2.67 + 1.95 * pose.gap;
    const height = dimensions
      ? dimensions[1] + pose.gap * 1.39
      : timer
        ? (timer === "drive"
            ? 2.82
            : timer === "lift"
              ? 2.28
              : timer === "piston"
                ? 1.35
                : 2.46) +
          pose.gap * 0.73
        : boost
          ? zoom
            ? 1.81 + pose.gap * 0.65
            : 3.37 + pose.gap * 0.94
          : governor
            ? weights
              ? 1.35
              : 2.73 + pose.gap * 0.72
            : close
              ? 0.6
              : pose.meter
                ? 2.02
                : context
                  ? 4.48 + pose.gap * 2.6
                  : pose.context === "pair"
                    ? 1.46
                    : 1.78;
    const aspect = w / h;
    const size = Math.max(height, width / aspect);
    camera.top = size / 2;
    camera.bottom = -camera.top;
    camera.right = camera.top * aspect;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    rig.set(pose);
    axis.visible = !view && !timer && !governor && pose.gap > 0.02;
    camera.updateMatrixWorld();
    // Leader endpoints use the solved position of the moving hardware.
    for (const node of anchors) {
      const isCam = node.dataset.anchor === "cam";
      const pt = (
        "anchor" in rig
          ? rig.anchor(node.dataset.anchor!)
          : new T.Vector3(
              isCam ? -0.1 : 1.065,
              isCam ? 0.43 : 0,
              0,
            ).applyMatrix4((isCam ? rig.cam : rig.plunger).matrixWorld)
      ).project(camera);
      const x = (1 + pt.x) * 50,
        y = (1 - pt.y) * 50;
      node.style.visibility =
        x < 0 || x > 100 || y < 0 || y > 100 ? "hidden" : "visible";
      const line = node.querySelector("line")!,
        dot = node.querySelector("circle")!;
      line.setAttribute("x2", x + "%");
      line.setAttribute("y2", y + "%");
      dot.setAttribute("cx", x + "%");
      dot.setAttribute("cy", y + "%");
    }
    renderer.shadowMap.needsUpdate = true;
    shading.prepare(camera, fast, world);
    renderer.render(world, camera);
  }
  function request() {
    if (!disposed && !frame) frame = requestAnimationFrame(paint);
  }
  function frameModel() {
    if (!pose) return;
    const target = new T.Vector3(
      pose.meter?.view === "port"
        ? 0.541
        : pose.meter
          ? 1.06 + pose.gap * 1.03
          : pose.context === "pump"
            ? 0
            : pose.context === "pair"
              ? 0.55 + 0.86 * pose.gap
              : 0.38 + 0.35 * pose.gap,
      !pose.meter && pose.context === "pump" ? 0.5 + 0.91 * pose.gap : 0,
      0,
    );
    if (pose.meter?.view === "boost")
      target.set(0.08 - 0.1 * pose.gap, 0.938 + 0.15 * pose.gap, 0);
    if (pose.meter?.view === "diaphragm")
      target.set(0.012 - 0.24 * pose.gap, 1.665 + 0.31 * pose.gap, 0);
    if (pose.meter?.view === "governor")
      target.set(0.08 - 0.25 * pose.gap, 0.59, 0);
    if (pose.meter?.view === "weights")
      target.set(-0.43 - 0.34 * pose.gap, 0.753, 0);
    if (pose.timer) {
      switch (pose.timer.view) {
        case "linkage":
          target.set(-0.35, -0.193 - 0.2 * pose.gap, 0);
          break;
        case "piston":
          target.set(timerX, -0.774, 0.055 + 0.1 * pose.gap);
          break;
        case "drive":
          target.set(-0.42, -0.171 - 0.19 * pose.gap, 0);
          break;
        case "lift":
          target.set(0.36 + 0.32 * pose.gap, 0, 0);
          break;
      }
    }
    if (pose.run) {
      const g = pose.gap;
      switch (pose.run.view) {
        case "whole":
          target.set(0.02 + 0.74 * g, 0.66 + 0.28 * g, 0.12);
          break;
        case "cold":
          target.set(-0.24, 0.35, 0.41);
          break;
        case "control":
          target.set(-0.04 + 0.2 * g, 1.02 + 0.6 * g, 0);
          break;
        case "delivery":
          target.set(0.88 + 1.43 * g, 0, 0);
          break;
      }
    }
    camera.position.add(target).sub(control.target);
    control.target.copy(target);
    control.update();
  }
  function reset(side = false) {
    camera.zoom = 1;
    if (pose?.run) {
      const view = pose.run.view;
      if (side) camera.position.set(0, 0, 8);
      else if (view === "whole") camera.position.set(2.9, 2.8, 8);
      else if (view === "cold") camera.position.set(-5.1, 2.6, 8);
      else if (view === "control") camera.position.set(2.1, 1.8, 8);
      else camera.position.set(3, 4.8, 8);
      camera.position.add(control.target);
    } else if (pose?.timer) {
      const view = pose.timer.view;
      if (view === "piston")
        camera.position.set(-8, side ? 0 : 1.8, side ? 0 : 1.05);
      else if (view === "linkage")
        camera.position.set(-8, side ? 0 : 1.65, side ? 0 : 2.4);
      else if (view === "drive")
        camera.position.set(side ? 0 : 3.3, side ? 0 : 3.4, 8);
      else camera.position.set(side ? 0 : -3.4, side ? 0 : 2.05, 8);
      camera.position.add(control.target);
    } else if (pose?.meter) {
      const face = pose.meter.view === "outlets" && !pose.gap;
      if (boostView(pose.meter.view))
        camera.position
          .set(side ? 0 : 1.45, side ? 0 : 1.35, 7.2)
          .add(control.target);
      else if (governorView(pose.meter.view))
        camera.position
          .set(
            side ? 0 : pose.meter.view === "weights" ? 3.45 : 1.64,
            side ? 0 : 2.02,
            6.7,
          )
          .add(control.target);
      else if (pose.meter.view === "port")
        camera.position
          .set(side ? 0 : 0.6, 6, side ? 0.01 : 2.12)
          .add(control.target);
      else
        camera.position
          .set(face ? 7 : side ? 0 : 2.8, face ? 0.12 : 4.8, face ? 0.04 : 4.9)
          .add(control.target);
    } else
      camera.position
        .set(side ? 0 : 2.65, side ? 5.2 : 3.65, side ? 3 : 6.7)
        .add(control.target);
    control.update();
    request();
  }
  function zoom(factor: number) {
    camera.zoom = T.MathUtils.clamp(
      camera.zoom * factor,
      control.minZoom,
      control.maxZoom,
    );
    request();
  }
  const observer = new ResizeObserver(request);
  observer.observe(field);
  control.addEventListener("change", request);
  control.addEventListener("start", () => {
    dragging = true;
  });
  control.addEventListener("end", () => {
    dragging = false;
    request();
  });
  let tap: PointerEvent | undefined;
  function down(e: PointerEvent) {
    tap = e.isPrimary && e.button === 0 ? e : undefined;
  }
  function up(e: PointerEvent) {
    if (
      !tap ||
      e.pointerId !== tap.pointerId ||
      Math.hypot(tap.clientX - e.clientX, tap.clientY - e.clientY) > 5
    )
      return;
    tap = undefined;
    const box = field.getBoundingClientRect();
    ray.setFromCamera(
      new T.Vector2(
        ((e.clientX - box.left) * 2) / box.width - 1,
        1 - ((e.clientY - box.top) * 2) / box.height,
      ),
      camera,
    );
    const hits = ray.intersectObjects(
      rig.rigid.map((t) => t.mesh).filter((m) => m.visible),
      false,
    );
    // A transparent section must also be open to picking.
    const hit = hits.find(({ object, point }) => {
      if (
        (pose?.run || boostView(pose?.meter?.view)) &&
        (!pose?.gap || object.userData.drive === "boostCup") &&
        object.userData.meterPart === "cap"
      )
        return point.z <= -0.031 || point.y >= 2.25;
      if (
        (!pose?.run && pose?.meter?.view !== "section") ||
        pose.gap ||
        object.userData.meterPart !== "head" ||
        object.userData.drive
      )
        return true;
      return point.x >= 1.525 || point.y * 0.82 + point.z * 0.57 <= -0.108;
    });
    if (hit?.object.userData.coldPart) {
      select(hit.object.userData.coldPart);
      return;
    }
    if (hit?.object.userData.timerPart) {
      select(hit.object.userData.timerPart);
      return;
    }
    if (hit?.object.userData.meterPart) {
      select(hit.object.userData.meterPart);
      return;
    }
    const part = hit && "pump." + hit.object.name;
    if (part && driveKey(part)) select(part);
  }
  field.addEventListener("pointerdown", down);
  field.addEventListener("pointerup", up);
  reset();
  return {
    reset,
    zoom,
    update(next: DrivePose, playing: boolean) {
      const fit =
        !pose || pose.context !== next.context || pose.gap !== next.gap;
      const reorient = next.run
        ? next.run.view !== pose?.run?.view
        : next.timer
          ? next.timer.view !== pose?.timer?.view
          : next.meter &&
            (pose?.meter?.view !== next.meter.view ||
              (next.meter.view === "outlets" && fit));
      pose = next;
      running = playing;
      if (fit || reorient) {
        anchors = Array.from(
          field.parentElement!.querySelectorAll<SVGGElement>("[data-anchor]"),
        );
        frameModel();
      }
      if (reorient) reset(!!next.side);
      request();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      field.removeEventListener("pointerdown", down);
      field.removeEventListener("pointerup", up);
      control.dispose();
      rig.dispose();
      key.shadow.dispose();
      axis.material.dispose();
      axis.geometry.dispose();
      world.clear();
      canvas.style.pointerEvents = "";
    },
  };
}
