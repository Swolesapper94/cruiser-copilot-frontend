import rig from "./deliveryRig.json";
import * as T from "three";
import {
  camHeight,
  centres,
  injection,
  linePulse,
  pumpClock,
  turboAt,
  type EngineFrame,
  exhaustPulse,
} from "./engineCycle";
import { exposedPart, mechanism } from "./kinematics";
import { routes } from "./motion";

import { injectionPipe } from "./injectionPipe";
import { runningAssembly } from "./runningStage";
import type { makePump } from "./pumpModel";
import { intakeJoint } from "./crossover";
import { turboSection } from "./turboSection";
import type { Part } from "./parts";
import { linkedEquipment, type Profile } from "./fuelBook";

type Drive = ReturnType<typeof mechanism>;
type Piece = { mesh: T.Mesh; travel: T.Vector3 };
type Source = (a: Part) => Piece[];
type Dust = ReturnType<typeof cloud>;

// These cues are local to the moving hardware. No particle is a pick target.
function cloud(parent: T.Object3D, count: number, color: number, size: number) {
  const g = new T.BufferGeometry();
  const pos = new T.BufferAttribute(new Float32Array(count * 3), 3);
  g.setAttribute("position", pos);
  const material = new T.PointsMaterial({
    color,
    size,
    transparent: true,
    opacity: 0.83,
    depthWrite: false,
    sizeAttenuation: false,
  });
  const points = new T.Points(g, material);
  points.frustumCulled = false;
  parent.add(points);
  return {
    points,
    pos,
    count,
    dispose() {
      points.removeFromParent();
      g.dispose();
      material.dispose();
    },
  };
}
function mist(d: Dust, at: number, n: number, frame: EngineFrame) {
  const { spray } = injection(at, n, frame.blocked, frame.pump);
  d.points.visible = spray > 0.001;
  if (!d.points.visible) return;
  for (let i = 0; i < d.count; i++) {
    const f = (i * 0.75487766 + at * 4.7) % 1;
    const a = i * 2.399963 + at * 1.3,
      r = f * (0.04 + 0.21 * ((i * 0.137) % 1)) * spray;
    d.pos.setXYZ(i, -f * 0.355 * spray, r * Math.cos(a), r * Math.sin(a));
  }
  d.pos.needsUpdate = true;
}

// A single world clock drives the close-up and assembled drawings.
export function cues(
  root: T.Object3D,
  part: Part,
  meshes: T.Mesh[],
  small = false,
) {
  const clouds: Dust[] = [];
  const animate: ((t: number, n: number, frame: EngineFrame) => void)[] = [];
  if (part === "injectors") {
    const nozzle = meshes.find((m) => m.name === "nozzle");
    if (nozzle) {
      const d = cloud(root, small ? 48 : 310, 0x1286a4, small ? 1.95 : 2.25);
      d.points.position.copy(nozzle.position);
      d.points.position.x -= 1.623;
      clouds.push(d);
      animate.push((t, n, frame) => mist(d, t, n, frame));
    }
  }
  if (part === "turbo") {
    // Follow each volute in its own coordinates. Exhaust enters at the
    // periphery then leaves axially. Air takes the reverse route on the
    // compressor side. Neither stream passes through the centre housing.
    const offset = (name: string) =>
      meshes.find((m) => m.name === name)?.position.x ?? 0;
    const cold = -1.513 + offset("compressor"),
      hot = -1.207 + offset("turbine");
    type Point = [number, number, number];
    function stream(name: string, color: number, points: Point[]) {
      const bypass = name === "bypass",
        air = name === "air";
      const d = cloud(root, small ? 50 : 164, color, small ? 2.1 : 3.1);
      d.points.name = name;
      clouds.push(d);
      const path = new T.CatmullRomCurve3(
        points.map(([x, y, z]) => new T.Vector3(x, 0.99 + y, -0.527 + z)),
      );
      const center = new T.Vector3();
      animate.push((t, _, frame) => {
        const strength = air
          ? 0.26 + frame.speed
          : frame.flow * (bypass ? frame.bypass : 1 - 0.74 * frame.bypass);
        d.points.visible = strength > 0.008;
        if (!d.points.visible) return;
        d.points.material.opacity = Math.min(0.93, 0.26 + strength * 0.97);
        const count = Math.min(d.count, Math.ceil(d.count * (0.26 + strength)));
        d.points.geometry.setDrawRange(0, count);
        for (let i = 0; i < count; i++) {
          const f = (i * 0.75487766 + t * (air ? 0.82 : 1.15)) % 1;
          path.getPointAt(f, center);
          const a = i * 2.399963 + f * 4,
            r = 0.009 + 0.019 * ((i * 0.73) % 1);
          d.pos.setXYZ(
            i,
            center.x + 0.48 * r * Math.sin(a * 3),
            center.y + r * Math.sin(a),
            center.z + r * Math.cos(a),
          );
        }
        d.pos.needsUpdate = true;
      });
    }
    stream("air", 0x009fb7, [
      [cold - 0.28, 0, 0.035],
      [cold - 0.144, 0, 0.035],
      [-1.57, -0.022, 0.055],
      [-1.54, -0.07, 0.044],
      [cold, -0.117, -0.053],
      [cold, -0.012, -0.14],
      [cold, 0.12, -0.086],
      [cold, 0.147, 0.012],
      [cold, 0.147, intakeJoint.outlet + 0.527 + 0.03],
    ]);
    stream("exhaust", 0xe9691a, [
      [hot, 0.19, 0.145],
      [hot, 0.022, 0.145],
      [hot, -0.104, 0.1],
      [hot, -0.136, -0.03],
      [-1.18, -0.077, -0.057],
      [-1.123, -0.038, 0.009],
      [hot + 0.167, -0.021, 0.03],
      [hot + 0.263, -0.022, 0.029],
    ]);
    stream("bypass", 0xfaae27, [
      [hot, 0.19, 0.145],
      [hot, 0.09, 0.145],
      [hot + 0.078, 0.038, 0.12],
      [hot + 0.13, -0.049, 0.108],
      [hot + 0.179, -0.04, 0.067],
      [hot + 0.26, -0.011, 0.02],
    ]);
  }
  return {
    set(t: number, n: number, frame = turboAt(t)) {
      for (const f of animate) f(t, n, frame);
    },
    dispose() {
      for (const d of clouds) d.dispose();
    },
  };
}

// Both the engine installation and the pump detail use the same moving
// hardware as the pump study. Only the source of the shaft angle changes.
export function installedPump(
  full: ReturnType<typeof makePump>,
  open: boolean,
  gap = 0,
  active?: string | null,
) {
  const route = routes.find((r) => r.id === "cam")!;
  const rig = runningAssembly(full, route);
  const meshes = rig.rigid.map((t) => t.mesh);
  const housing = full.tracks.filter(
    (t) => t.id === "solenoid" || (t.id === "body" && !open),
  );
  for (const t of housing) {
    const m = new T.Mesh(t.mesh.geometry, t.mesh.material);
    m.name = t.id;
    m.position.copy(t.travel).multiplyScalar(gap);
    rig.root.add(m);
    meshes.push(m);
  }
  for (const mesh of meshes) mesh.userData.assembly = "pump";
  function set(t: number, frame: EngineFrame) {
    const clock = pumpClock(t);
    rig.set({
      ...clock,
      run: frame.pump.state,
      gap,
      context: "pump",
      selected: "pump.cam",
    });
    for (const { mesh } of rig.rigid) {
      if (active && mesh.name === active) {
        mesh.material.emissive.setHex(0xdb590e);
        mesh.material.emissiveIntensity = 0.48;
      }
    }
    rig.root.updateMatrixWorld(true);
  }
  set(0, turboAt(0));
  return {
    root: rig.root,
    meshes,
    set,
    dispose() {
      rig.root.removeFromParent();
      rig.dispose();
    },
  };
}

// Small installation groups borrow the original exploded-view geometry and
// materials. Only their local transforms are independent. Never reparent the
// explorer meshes because the ontology and detail views still own them.
export function engineStage(
  source: Source,
  profile: Profile,
  amount: number,
  open: boolean,
  full: ReturnType<typeof makePump>,
) {
  const root = new T.Group(),
    meshes: T.Mesh[] = [],
    drives: Drive[] = [],
    effects: { cue: ReturnType<typeof cues>; n: number }[] = [];
  const owned: T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>[] = [];
  let restoreSection: (() => void) | undefined;
  function unit(
    part: Part,
    include: (name: string) => boolean,
    explode: number,
    n = 0,
  ) {
    const group = new T.Group();
    root.add(group);
    const members: T.Mesh[] = [];
    for (const { mesh: m, travel } of source(part)) {
      if (!include(m.name) || !linkedEquipment(profile, part + "." + m.name))
        continue;
      const child = new T.Mesh(m.geometry, m.material);
      if (m.material instanceof T.MeshStandardMaterial)
        m.material.emissive.setHex(0);
      child.userData = {
        ...m.userData,
        assembly: part,
        cylinder: n || m.userData.station,
      };
      child.name = m.name;
      if (part === "injectors" && n) {
        const row = rig.stations[n-1];
        if (m.name === "holder" || m.name === "needle" || m.name === "nozzle")
          child.userData.visualSlot = row[m.name];
      }
      child.layers.mask = m.layers.mask;
      child.position.copy(travel).multiplyScalar(explode);
      child.castShadow = child.receiveShadow = true;
      group.add(child);
      members.push(child);
      meshes.push(child);
    }
    const route = routes.find((r) => r.assembly === part)!;
    if (part === "turbo") restoreSection = turboSection(members, open);
    drives.push(mechanism(route, members));
    if (part === "turbo" || part === "injectors")
      effects.push({ cue: cues(group, part, members, true), n });
    return group;
  }
  const visible = (part: Part) => (name: string) =>
    !open ||
    exposedPart(
      routes.find((r) => r.assembly === part)!,
      name,
    );
  const deck = 2.06;
  const head = unit("valvetrain", visible("valvetrain"), amount * 0.3);
  head.position.y = deck + amount * 3.8;
  // Align both end centres of the original timing drawing to the crank
  // nose and cam nose. The idler and pump centre inherit that same frame.
  const timing = unit("timing", visible("timing"), amount * 0.12);
  const [x, y] = centres.crankGear;
  const dx = centres.upper[0] - x,
    dy = centres.upper[1] - y;
  timing.scale.setScalar((deck + camHeight) / Math.hypot(dx, dy));
  timing.rotation.y = -Math.PI / 2;
  timing.rotateZ(Math.atan2(dx, dy));
  const local = (a: number, b: number) =>
    new T.Vector3(a, b, 0)
      .multiply(timing.scale)
      .applyQuaternion(timing.quaternion);
  timing.position.set(-3.79 - amount * 2, 0, 0).sub(local(x, y));
  const hub = local(...centres.lower).add(timing.position);
  const installed = installedPump(full, open);
  const pump = installed.root;
  root.add(pump);
  meshes.push(...installed.meshes);
  pump.scale.setScalar(0.61);
  pump.position
    .copy(hub)
    .add(new T.Vector3(1.45 + amount * 1.3, -amount, amount * 1.5));
  const turbo = unit(
    "turbo",
    (name) =>
      ["rotor", "centre", "turbine", "compressor", "gate", "actuator"].includes(
        name,
      ) ||
      name === "signal" ||
      (!open && name === "shield"),
    amount * 0.58,
  );
  turbo.scale.setScalar(3.35);
  const shaft = new T.Vector3(
    2.04 + amount,
    0.71 - amount * 0.6,
    1.72 + amount * 1.8,
  );
  turbo.position
    .copy(shaft)
    .sub(new T.Vector3(-1.36, 0.99, -0.527).multiplyScalar(turbo.scale.x));

  // Reference runners and delivery pipes identify the linked cylinder.
  // Their bends and the pump-end fan-out are illustrative.
  const pipes: T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>[] = [];
  const runners: typeof pipes = [];
  function hardware(
    part: Part,
    id: string,
    g: T.BufferGeometry,
    color: number,
    n?: number,
  ) {
    const m = new T.Mesh(
      g,
      new T.MeshStandardMaterial({ color, metalness: 0.68, roughness: 0.38 }),
    );
    m.name = id;
    m.userData = { assembly: part, cylinder: n };
    owned.push(m);
    meshes.push(m);
    root.add(m);
    return m;
  }
  function tube(
    part: Part,
    id: string,
    path: T.Vector3[],
    radius: number,
    color: number,
    n?: number,
  ) {
    const g = new T.TubeGeometry(new T.CatmullRomCurve3(path), 32, radius, 9);
    return hardware(part, id, g, color, n);
  }
  const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
  // The detail drawings end at the nose. Bridge the visible shaft gaps
  // in the joined view, leaving them clear when separated.
  if (amount < 0.12) {
    for (const [name, center] of [
      ["upper", centres.upper],
      ["lower", centres.lower],
    ] as const) {
      const spindle = timing.localToWorld(v(...center, 0));
      tube(
        "timing",
        name,
        [
          spindle.clone().add(v(-0.82, 0, 0)),
          spindle.clone().add(v(0.03, 0, 0)),
        ],
        0.112,
        0x727777,
      );
    }
  }
  // Lift only the cutaway collector clear of the chambers. Keep all six
  // port origins, the turbine flange and the intake plenum fixed.
  const collector = deck - 0.015 + amount * 3.8;
  const rail = collector + (open ? 0.43 : 0);
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * 1.12;
    const injector = unit(
      "injectors",
      (name) =>
        [
          "nozzle",
          "needle",
          "pin",
          "spring",
          "nut",
          "holder",
          "capsule",
        ].includes(name),
      amount * 0.08,
      i + 1,
    );
    injector.scale.setScalar(0.46);
    injector.rotation.set(0.36, 0, Math.PI / 2);
    injector.position.set(
      x,
      deck + 0.646 + amount * 5.13,
      0.49 + amount * 0.95,
    );
    const { path, unions } = injectionPipe(
      i + 1,
      pump,
      injector.getObjectByName("holder")!,
    );
    hardware("pipes", "unions", unions, 0xb6b7b2, i + 1);
    pipes.push(
      hardware(
        "pipes",
        rig.stations[i].pipe.slice("pipes.".length),
        new T.TubeGeometry(path, 112, 0.022, 12),
        0x909185,
        i + 1,
      ),
    );
    const port = deck + 0.22 + amount * 3.8;
    runners.push(
      tube(
        "turbo",
        "manifold",
        [
          v(x + 0.253, port, 0.04),
          v(x + 0.253, port, 0.47),
          v(x + 0.253, rail, 0.87 + amount * 0.65),
        ],
        0.093,
        0x975c40,
        i + 1,
      ),
    );
  }
  const neck = (s: number) =>
    turbo.localToWorld(
      v(
        -1.36 + s * (0.153 + 0.406 * amount * 0.58),
        s > 0 ? 1.149 : 1.137,
        s > 0 ? -0.382 : intakeJoint.outlet,
      ),
    );
  tube(
    "turbo",
    "manifold",
    [
      v(-2.55, rail, 0.87 + amount * 0.65),
      v(2.38, rail, 0.87 + amount * 0.65),
      v(3.053, rail, 0.87 + amount * 0.65),
      v(3.12, rail, 1.41 + amount * 0.65),
      neck(1).add(v(0, 0.42, 0)),
      neck(1),
    ],
    0.129,
    0x885442,
  );
  tube(
    "turbo",
    "intake",
    [
      neck(-1),
      neck(-1).add(v(0, 0.19, 0.29)),
      v(1.84, collector + 0.92, 1.86 + amount),
      v(1.86, collector + 2.01, 0.04),
      v(0.62, collector + 1.86, -1.29),
      v(-3.83, collector + 0.78, -1.65),
      v(-3.96, collector + 0.7, -1.6),
      v(-3.4, collector + 0.63, -1.575),
    ],
    0.089,
    0x667172,
  );
  // Illustrative intake pressure reference, distinct from the wastegate
  // signal. Join the end of the cutaway compensator hose to the intake.
  const tap = v(-3.83, collector + 0.78, -1.65);
  const end = pump.localToWorld(v(0.765, 2.45, -0.06));
  const reference = tube(
    "pump",
    "boost",
    [
      end,
      end.clone().add(v(0.19, 0.18, -0.12)),
      v(-1.55, collector + 1.56, 1.24 + amount),
      v(-2.95, collector + 1.23, -0.72),
      tap,
    ],
    0.026,
    0x416577,
  );
  // Plenum remains visible along the far side of the cutaway.
  if (open) {
    const inlet = source("valvetrain").find(
      (t) => t.mesh.name === "inlet",
    )!.mesh;
    const m = new T.Mesh(inlet.geometry, inlet.material);
    m.name = inlet.name;
    m.userData.assembly = "valvetrain";
    head.add(m);
    meshes.push(m);
  }
  return {
    root,
    meshes,
    set(t: number, frame = turboAt(t)) {
      installed.set(t, frame);
      reference.material.emissive
        .setRGB(0.05, 0.52, 0.84)
        .multiplyScalar(frame.pump.state.boost);
      for (const drive of drives) drive.set(t, 1, frame);
      effects.forEach(({ cue, n }) => cue.set(t, n, frame));
      runners.forEach((m, i) =>
        m.material.emissive
          .setRGB(0.8, 0.137, 0.015)
          .multiplyScalar(exhaustPulse(t, i + 1, frame.miss) * frame.energy),
      );
      // A jammed needle does not stop the distributor sending a pressure pulse.
      pipes.forEach((pipe, i) =>
        pipe.material.emissive
          .setRGB(0.018, 0.59, 0.76)
          .multiplyScalar(linePulse(t, i + 1, frame.pump)),
      );
    },
    dispose() {
      installed.dispose();
      for (const drive of drives) drive.reset();
      for (const f of effects) f.cue.dispose();
      for (const m of owned) {
        m.geometry.dispose();
        m.material.dispose();
      }
      restoreSection?.();
      root.removeFromParent();
    },
  };
}
