import * as T from "three";
import { camHeight, centres, injection, radians, turboAt } from "./engineCycle";
import { exposedPart, mechanism } from "./kinematics";
import { routes } from "./motion";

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
function mist(d: Dust, at: number, n: number) {
  const { spray } = injection(at, n);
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
  const animate: ((t: number, n: number) => void)[] = [];
  if (part === "injectors") {
    const nozzle = meshes.find((m) => m.name === "nozzle");
    if (nozzle) {
      const d = cloud(root, small ? 48 : 310, 0x1286a4, small ? 1.95 : 2.25);
      d.points.position.copy(nozzle.position);
      d.points.position.x -= 1.623;
      clouds.push(d);
      animate.push((t, n) => mist(d, t, n));
    }
  }
  if (part === "turbo") {
    for (const s of [-1, 1]) {
      const cover = meshes.find(
        (m) => m.name === (s < 0 ? "compressor" : "turbine"),
      );
      const d = cloud(
        root,
        small ? 32 : 86,
        s < 0 ? 0x008b9e : 0xe66a25,
        small ? 2.1 : 2.9,
      );
      clouds.push(d);
      const reach = 0.128 + Math.abs(cover?.position.x ?? 0);
      animate.push((t) => {
        const { angle, flow } = turboAt(t);
        for (let i = 0; i < d.count; i++) {
          const f = (i * 0.75487766 + (angle / radians) * 0.73) % 1;
          const r = 0.027 + 0.032 * ((i * 0.73) % 1),
            a = i * 2.399963 + f * 4;
          d.pos.setXYZ(
            i,
            -1.36 + s * (0.171 + (reach + 0.205) * (s < 0 ? 1 - f : f)),
            0.99 + r * Math.sin(a),
            -0.527 + r * Math.cos(a),
          );
        }
        d.points.material.opacity = 0.55 + flow * 0.44;
        d.pos.needsUpdate = true;
      });
    }
  }
  return {
    set(t: number, n: number) {
      for (const f of animate) f(t, n);
    },
    dispose() {
      for (const d of clouds) d.dispose();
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
) {
  const root = new T.Group(),
    meshes: T.Mesh[] = [],
    drives: Drive[] = [],
    effects: { cue: ReturnType<typeof cues>; n: number }[] = [];
  const owned: T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>[] = [];
  const sections: T.BufferGeometry[] = [];
  // Retain the rear of each scroll and both pipe necks. Use an index
  // on a private copy so the full turbo and ontology keep both walls.
  function section(g: T.BufferGeometry) {
    const cut = g.clone(),
      position = cut.attributes.position,
      faces: number[] = [];
    for (let i = 0; i < position.count; i += 3) {
      const z =
        (position.getZ(i) + position.getZ(i + 1) + position.getZ(i + 2)) / 3;
      const y =
        (position.getY(i) + position.getY(i + 1) + position.getY(i + 2)) / 3;
      if (z < -0.527 || y > 1.1) faces.push(i, i + 1, i + 2);
    }
    cut.setIndex(faces);
    sections.push(cut);
    return cut;
  }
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
      const sliced =
        part === "turbo" &&
        open &&
        ["compressor", "turbine", "centre"].includes(m.name);
      const child = new T.Mesh(
        sliced ? section(m.geometry) : m.geometry,
        m.material,
      );
      if (m.material instanceof T.MeshStandardMaterial)
        m.material.emissive.setHex(0);
      child.userData = {
        ...m.userData,
        assembly: part,
        cylinder: n || m.userData.station,
      };
      child.name = m.name;
      child.layers.mask = m.layers.mask;
      child.position.copy(travel).multiplyScalar(explode);
      child.castShadow = child.receiveShadow = true;
      group.add(child);
      members.push(child);
      meshes.push(child);
    }
    const route = routes.find((r) => r.assembly === part)!;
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
  const pump = unit(
    "pump",
    (name) =>
      !open ||
      [
        "shaft",
        "feed",
        "rollers",
        "cam",
        "plunger",
        "governor",
        "delivery",
        "head",
      ].includes(name),
    amount * 0.16,
  );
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
      (!open && ["shield", "signal"].includes(name)),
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
  function tube(
    part: Part,
    id: string,
    path: T.Vector3[],
    radius: number,
    color: number,
    n?: number,
  ) {
    const g = new T.TubeGeometry(new T.CatmullRomCurve3(path), 32, radius, 9);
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
  tube(
    "pipes",
    "unions",
    [pump.localToWorld(v(2.06, 0, 0)), pump.localToWorld(v(2.18, 0, 0))],
    0.143,
    0x565a57,
  );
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
    // Start at a bundled section beyond the head. Never assign a cylinder
    // to one of the lettered physical pump outlets from its angular position.
    const start = pump.localToWorld(v(2.17, (i - 2.5) * 0.068, 0.01));
    const end = injector.localToWorld(v(1.28, 0, 0));
    const h = deck + 1.13 + i * 0.067 + amount * 5.13;
    pipes.push(
      tube(
        "pipes",
        "line" + (i + 1),
        [
          start,
          start.clone().add(v(0.19 + i * 0.062, 0, 0.1)),
          v(-0.83 + i * 0.17, h - 0.35, 1.51 + i * 0.083 + amount),
          v(x, h, 1.25 + i * 0.064 + amount),
          end,
        ],
        0.023,
        0x87877a,
        i + 1,
      ),
    );
    const port = deck + 0.22 + amount * 3.8;
    tube(
      "turbo",
      "manifold",
      [
        v(x + 0.253, port, 0.04),
        v(x + 0.253, port, 0.47),
        v(x + 0.253, port - 0.235, 0.87 + amount * 0.65),
      ],
      0.093,
      0x975c40,
      i + 1,
    );
  }
  const collector = deck - 0.015 + amount * 3.8;
  const neck = (s: number) =>
    turbo.localToWorld(
      v(-1.36 + s * (0.153 + 0.406 * amount * 0.58), 1.137, -0.355),
    );
  tube(
    "turbo",
    "manifold",
    [
      v(-2.55, collector, 0.87 + amount * 0.65),
      v(2.36, collector, 0.87 + amount * 0.65),
      v(shaft.x + 0.5, collector, 0.87 + amount * 0.65),
      neck(1).add(v(0, 0.16, 0.25)),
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
      shaft.clone().add(v(-0.51, 0.84, 0.81)),
      v(1.38, collector + 0.92, 1.86 + amount),
      v(1.25, collector + 2.01, 0.04),
      v(0.62, collector + 1.86, -1.29),
      v(-3.83, collector + 0.78, -1.65),
      v(-3.96, collector + 0.7, -1.6),
      v(-3.4, collector + 0.63, -1.575),
    ],
    0.089,
    0x667172,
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
    set(t: number) {
      for (const drive of drives) drive.set(t);
      effects.forEach(({ cue, n }) => cue.set(t, n));
      pipes.forEach((pipe, i) =>
        pipe.material.emissive
          .setRGB(0.018, 0.59, 0.76)
          .multiplyScalar(injection(t, i + 1).spray),
      );
    },
    dispose() {
      for (const drive of drives) drive.reset();
      for (const f of effects) f.cue.dispose();
      for (const m of owned) {
        m.geometry.dispose();
        m.material.dispose();
      }
      for (const cut of sections) cut.dispose();
      root.removeFromParent();
    },
  };
}
