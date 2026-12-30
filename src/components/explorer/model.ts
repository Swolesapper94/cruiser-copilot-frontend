import { crossoverCasting, crossoverPad, padOrigin, intakeJoint } from "./crossover";
import * as fuelRuns from "./fuelRuns";
import { fitBody } from "./fitBody";
import { bodies, defaultBody, type BodyKey } from "./dimensions";
import { coachBuilders } from "./coachModels";
import { bodyBuilders } from "./bodyModels";
import { makeBattery, makeHarness } from "./wiringModel";
import { makeStarter, makeAlternator } from "./electricMotorModel";
import {
  makeStartControl,
  makeChangeover,
  makeGlow,
  makePreheat,
  makeDistribution,
} from "./electricControls";
import { makeFrontRide, makeRearRide } from "./suspensionModel";
import { makeSteerPump, makeSteerBox, makeVacuum } from "./hydraulicModel";
import { makePedal, makeBias } from "./assistModel";
import { makeFrontBrake, makeRearDisc, makeRearDrum } from "./brakeModel";
import { makeManual, makeAutomatic } from "./transmissionModel";
import { makeRear, makeLocks } from "./rearModel";
import { makeTransfer } from "./transferModel";
import * as T from "three";
import { applyFinish, finishes, hardware, type Finish } from "./surfaces";
import { makeHead } from "./headModel";
import { makeBottom } from "./bottomModel";
import { makeTiming } from "./driveModel";
import { makeOil } from "./oilModel";
import { makeAxle, makeKnuckle, makeHub } from "./axleModel";

// Only the small installed representations exist at startup.
import { workshopBuilders, addWorkshop } from "./workshopModels";
export const detailBuilders = {
  ...workshopBuilders,
  ...coachBuilders,
  ...bodyBuilders,
  battery: makeBattery,
  starter: makeStarter,
  startControl: makeStartControl,
  changeover: makeChangeover,
  alternator: makeAlternator,
  glow: makeGlow,
  preheat: makePreheat,
  distribution: makeDistribution,
  harness: makeHarness,
  frontRide: makeFrontRide,
  rearRide: makeRearRide,
  steerPump: makeSteerPump,
  steerBox: makeSteerBox,
  pedal: makePedal,
  vacuum: makeVacuum,
  bias: makeBias,
  frontBrake: makeFrontBrake,
  rearDisc: makeRearDisc,
  rearDrum: makeRearDrum,
  manual: makeManual,
  automatic: makeAutomatic,
  transfer: makeTransfer,
  rearDiff: makeRear,
  locks: makeLocks,
  valvetrain: makeHead,
  bottom: makeBottom,
  timing: makeTiming,
  oil: makeOil,
  frontAxle: makeAxle,
  knuckle: makeKnuckle,
  hub: makeHub,
};
import { makeInjector } from "./injectorModel";
import { cabinTrim } from "./cabinTrim";
import { coachwork, frontSealPath } from "./coachwork";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Part } from "./parts";
type V = [number, number, number];
const trim = 0x263438,
  rubber = 0x182024,
  metal = 0xa5afb0,
  dark = 0x536068,
  bright = 0xe3e5da,
  orange = 0xe27c29,
  red = 0xae3926;
export type Track = {
  cabinSide?: number;
  option?: "carrier" | "oval" | "letters" | "steel" | "alloy" | "quarterSlider";
  kit?: "standard" | "touring";
  mesh: T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>;
  travel: T.Vector3;
  view: "both" | "truck" | "detail";
};
export function makeTruck(includeDetails = true, body: BodyKey = defaultBody) {
  const brass = 0xc58d48,
    copper = 0xc17c49;
  const assemblies = new Map<Part, { tracks: Track[]; offset: T.Vector3 }>();
  // Merge like materials only inside a rigid, selectable movement group.
  const batches = new Map<
    string,
    {
      name: string;
      travel: V;
      view: Track["view"];
      pieces: T.BufferGeometry[];
      cylinder?: number;
      drive?: string;
      doorSide?: number;
      cabinSide?: number;
    }
  >();
  let pieces: T.BufferGeometry[] = [];
  function mark(
    name: string,
    x = 0,
    y = 0,
    z = 0,
    view: Track["view"] = "both",
    cylinder?: number,
    drive?: string,
    doorSide?: number,
    cabinSide?: number,
  ) {
    const key = [name, x, y, z, view, cylinder, drive,doorSide,cabinSide].join("/");
    if (!batches.has(key))
      batches.set(key, {
        name,
        travel: [x, y, z],
        view,
        pieces: [],
        cylinder,
        drive,
        doorSide,
        cabinSide,
      });
    pieces = batches.get(key)!.pieces;
  }
  function add(
    g: T.BufferGeometry,
    color: number,
    x: number,
    y: number,
    z: number,
    rot: V = [0, 0, 0],
    surface?: Finish,
  ) {
    const geo = g.index ? g.toNonIndexed() : g;
    if (geo !== g) g.dispose();
    geo.deleteAttribute("uv");
    geo.rotateX(rot[0]);
    geo.rotateY(rot[1]);
    geo.rotateZ(rot[2]);
    geo.translate(x, y, z);
    const c = new T.Color(color),
      arr = new Float32Array(geo.attributes.position.count * 3);
    for (let i = 0; i < arr.length; i += 3) c.toArray(arr, i);
    geo.setAttribute("color", new T.BufferAttribute(arr, 3));
    applyFinish(
      geo,
      surface ?? (color === copper
        ? finishes.copper
        : color === brass
          ? finishes.brass
          : color === rubber
            ? finishes.seal
            : color === trim
              ? finishes.plastic
              : color === bright || color === 0xc4ba9d
                ? finishes.polished
                : color === metal
                  ? finishes.casting
                  : color === dark
                    ? finishes.steel
                    : finishes.coating),
    );
    pieces.push(geo);
  }
  function box(
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0,
    rz = 0,
  ) {
    add(
      r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d),
      c,
      x,
      y,
      z,
      [0, 0, rz],
    );
  }
  function cyl(
    c: number,
    x: number,
    y: number,
    z: number,
    r: number,
    l: number,
    axis = "y",
    n = 40,
  ) {
    add(new T.CylinderGeometry(r, r, l, n), c, x, y, z, [
      axis === "z" ? Math.PI / 2 : 0,
      0,
      axis === "x" ? Math.PI / 2 : 0,
    ]);
  }
  function pipe(c: number, r: number, ...points: V[]) {
    const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
    add(new T.TubeGeometry(path, points.length * 7, r, 12, false), c, 0, 0, 0);
    return path;
  }
  // Crimps follow the centreline even after editing a bend.
  function crimp(path: T.CatmullRomCurve3, t: number, r: number) {
    const at = path.getPointAt(t);
    const axis = path.getTangentAt(t);
    const orient = new T.Quaternion().setFromUnitVectors(
      new T.Vector3(0, 0, 1),
      axis,
    );
    for (const dx of [-0.006, 0.006]) {
      const p = at.clone().addScaledVector(axis, dx);
      add(
        new T.TorusGeometry(r, 0.004, 7, 20).applyQuaternion(orient),
        bright,
        p.x,
        p.y,
        p.z,
      );
    }
  }
  function finish(id: Part, ...offset: V) {
    const tracks: Track[] = [];
    for (const batch of batches.values()) {
      const g = mergeGeometries(batch.pieces);
      batch.pieces.forEach((piece) => piece.dispose());
      g.computeBoundingBox();
      const mesh = new T.Mesh(g, hardware());
      mesh.name = batch.name;
      mesh.userData.assembly = id;
      if (batch.doorSide) mesh.userData.opening={id:id==="frontDoor"?"frontSkin":"rearSkin",side:batch.doorSide};
      if (id==="doorPack") mesh.userData.opening={id:"frontSkin",side:batch.doorSide ?? 1};
      if (id==="liftGate") mesh.userData.opening={id:batch.name==="lower"?"lower":"upper",side:0};
      if (batch.drive) mesh.userData.drive = batch.drive;
      if (batch.cylinder) mesh.userData.cylinder = batch.cylinder;
      tracks.push({
        mesh,
        travel: new T.Vector3(...batch.travel),
        cabinSide: batch.cabinSide,
        view: Object.hasOwn(detailBuilders, id) ? "truck" : batch.view,
      });
    }
    if (id === "cabin") assemblies.get(id)!.tracks.push(...tracks);
    else assemblies.set(id, { tracks, offset: new T.Vector3(...offset) });
    batches.clear();
    pieces = [];
  }
  function ring(
    c: number,
    x: number,
    y: number,
    z: number,
    r: number,
    t: number,
    axis = "x",
  ) {
    const g = new T.TorusGeometry(r, t, 10, 56);
    if (axis === "x") g.rotateY(Math.PI / 2);
    if (axis === "y") g.rotateX(Math.PI / 2);
    add(g, c, x, y, z);
  }
  function sleeve(
    c: number,
    x: number,
    y: number,
    z: number,
    r: number,
    bore: number,
    w: number,
    axis = "x",
    n = 52,
  ) {
    const h = w / 2,
      bevel = Math.min(0.08 * w, 0.08 * (r - bore));
    const points = [
      [bore, -h + bevel],
      [bore + bevel, -h],
      [r - bevel, -h],
      [r, -h + bevel],
      [r, -h + 2 * bevel],
      [r, h - 2 * bevel],
      [r, h - bevel],
      [r - bevel, h],
      [bore + bevel, h],
      [bore, h - bevel],
      [bore, h - 2 * bevel],
      [bore, -h + bevel],
    ].map(([radius, height]) => new T.Vector2(radius, height));
    const g = new T.LatheGeometry(points, n);
    if (axis === "x") g.rotateZ(Math.PI / 2);
    if (axis === "z") g.rotateX(Math.PI / 2);
    add(g, c, x, y, z);
  }
  function coil(
    c: number,
    x: number,
    y: number,
    z: number,
    r: number,
    w: number,
    t: number,
    turns: number,
  ) {
    const points = Array.from(
      { length: turns * 18 + 1 },
      (_, i) =>
        new T.Vector3(
          x - w / 2 + (w * i) / (turns * 18),
          y + r * Math.sin((i * Math.PI) / 9),
          z + r * Math.cos((i * Math.PI) / 9),
        ),
    );
    add(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(points),
        turns * 22,
        t,
        9,
        false,
      ),
      c,
      0,
      0,
      0,
    );
  }
  // Flange fasteners are part of the joint that carries them. These are
  // visual references only, not a bolt-count or torque specification.
  function flange(
    x: number,
    y: number,
    z: number,
    pitch: number,
    count: number,
    rad: number,
    axis: "x" | "z" = "x",
  ) {
    for (let i = 0; i < count; i++) {
      const a = alpha(i, count),
        d = pitch * Math.cos(a),
        h = pitch * Math.sin(a);
      const ax = x + (axis === "z" ? d : 0),
        az = z + (axis === "x" ? d : 0);
      cyl(dark, ax, y + h, az, rad * 1.4, rad * 0.58, axis, 14);
      cyl(bright, ax, y + h, az, rad, rad * 1.53, axis, 6);
    }
  }
  const sides = [-1, 1],
    wheels = [-1.43, 1.43];
  const alpha = (i: number, n: number) => (i * Math.PI * 2) / n;
  coachwork(assemblies);
  const inside = cabinTrim(add);
  mark("dashboard", -.79, .46);
  inside.fascia();
  for (const side of [-1, 1]) {
    mark("seats", 0, .318, .057 * side);
    inside.seat(side);
  }
  finish("cabin", 0, 1.78, 0);
  mark("rails");
  for (const s of sides)
    box(dark, 0, 0.525, s * 0.514, 4.53, 0.158, 0.11, 0.021);
  for (const sign of sides)
    for (const x of [-1.99, -1.268, -0.615, 0.292, 0.953, 1.707, 2.101]) {
      box(trim, x, 0.604, 0.514 * sign, 0.153, 0.024, 0.19, 0.006);
      cyl(rubber, x, 0.639, 0.514 * sign, 0.05, 0.043, "y", 22);
      cyl(metal, x, 0.663, 0.514 * sign, 0.046, 0.01, "y", 20);
      cyl(bright, x, 0.676, 0.514 * sign, 0.019, 0.024, "y", 6);
    }
  mark("members", 0, -0.4);
  for (const x of [-2.12, -0.69, 0.39, 1.01, 2.126])
    box(trim, x, 0.528, 0, 0.103, 0.112, 1.091);
  for (const x of wheels)
    for (const s of sides) {
      mark("springs", 0, 0.45, s * 0.24);
      const coil: V[] = [];
      for (let i = 0; i <= 57; i++) {
        const t = i * 0.615;
        coil.push([
          x + 0.091 * Math.sin(t),
          0.47 + i * 0.005,
          s * 0.599 + 0.091 * Math.cos(t),
        ]);
      }
      pipe(orange, 0.016, ...coil);
      for (const y of [0.465, 0.758]) {
        cyl(dark, x, y, 0.599 * s, 0.114, 0.018, "y", 32);
        ring(rubber, x, y, 0.599 * s, 0.091, 0.011, "y");
      }
      mark("dampers", 0, 0.22, s * 0.58);
      cyl(dark, x + 0.173, 0.55, s * 0.652, 0.043, 0.283);
      cyl(bright, x + 0.173, 0.758, s * 0.652, 0.016, 0.185);
      for (const y of [0.391, 0.867]) {
        sleeve(metal, x + 0.173, y, s * 0.652, 0.033, 0.021, 0.05, "z", 22);
        sleeve(rubber, x + 0.173, y, s * 0.652, 0.023, 0.011, 0.052, "z", 22);
      }
      for (const y of [0.438, 0.676, 0.689])
        ring(dark, x + 0.173, y, 0.652 * s, 0.043, 0.004, "y");
    }
  finish("chassis", 0, -0.18, 0);
  for (const x of wheels) {
    mark(x < 0 ? "front" : "rear", 0, -0.24);
    cyl(trim, x, 0.409, 0, 0.077, 1.885, "z");
    for (const sign of sides) {
      cyl(dark, x, 0.409, 0.758 * sign, 0.115, 0.069, "z", 24);
      ring(metal, x, 0.409, 0.789 * sign, 0.1, 0.01, "z");
      flange(x, 0.409, 0.797 * sign, 0.082, 6, 0.009, "z");
      box(trim, x, 0.474, 0.555 * sign, 0.201, 0.058, 0.119, 0.014);
    }
    mark("diff", 0, 0.35);
    cyl(dark, x, 0.407, 0.08, 0.18, 0.282, "x");
    cyl(metal, x, 0.407, 0.08, 0.185, 0.052, "x");
    for (const side of sides) {
      flange(x + side * 0.145, 0.407, 0.08, 0.155, 10, 0.012);
      cyl(metal, x + side * 0.154, 0.407, 0.08, 0.121, 0.035, "x", 32);
      ring(trim, x + side * 0.169, 0.407, 0.08, 0.103, 0.006);
    }
  }
  mark("prop", 0, 0.01, 0.45);
  for (const x of wheels) {
    const rear = x > 0;
    const a: [number, number, number] = [rear ? 0.55 : 0.27, 0.515, 0.08];
    pipe(dark, 0.045, a, [(a[0] + x) / 2, 0.46, 0.08], [x, 0.41, 0.08]);
    cyl(metal, x + (rear ? -0.2 : 0.2), 0.43, 0.08, 0.069, 0.11, "x");
  }
  finish("axles", 0, -0.58, 0);
  // The isolated brake shows a single front disc assembly.
  for (const s of sides) {
    const x = -1.43,
      y = 0.423,
      z = s * 0.888,
      v = s === 1 ? "both" : "truck";
    mark("disc", 0, 0, -0.23, v);
    sleeve(metal, x, y, z, 0.168, 0.063, 0.026, "z", 72);
    sleeve(dark, x, y, z + 0.023 * s, 0.09, 0.048, 0.054, "z");
    for (const r of [0.103, 0.146, 0.16])
      ring(bright, x, y, z + 0.013 * s, r, 0.0013, "z");
    for (const m of sides) {
      mark("pads", 0.016, 0.025, m * 0.071, v);
      box(rubber, x + 0.132, y, z + m * 0.026, 0.064, 0.135, 0.019, 0.008);
      box(dark, x + 0.132, y, z + m * 0.039, 0.073, 0.152, 0.009, 0.004);
    }
    mark("caliper", 0.185, 0, 0, v);
    for (const m of sides) {
      ring(metal, x + 0.14, y + m * 0.041, z + 0.089, 0.028, 0.003, "z");
      cyl(bright, x + 0.19, y + m * 0.049, z + 0.065, 0.012, 0.023, "z", 6);
    }
    cyl(brass, x + 0.18, y + 0.096, z + 0.021, 0.01, 0.041, "y", 6);
    box(0x874738, x + 0.19, y, z, 0.042, 0.17, 0.122, 0.013);
    for (const m of sides) {
      box(0x9b5042, x + 0.14, y, z + m * 0.059, 0.114, 0.177, 0.032, 0.011);
      for (const sign of sides)
        cyl(
          0x884838,
          x + 0.137,
          y + sign * 0.04,
          z + m * 0.077,
          0.036,
          0.019,
          "z",
        );
    }
    mark("pins", 0.185, 0, 0.22, v);
    for (const m of sides)
      cyl(bright, x + 0.162, y + m * 0.067, z, 0.006, 0.163, "z");
  }
  finish("brakes", -0.46, -0.066, 0.544);
  mark("wheel", 0.26, 0.322);
  inside.wheel();
  mark("column", 0.06, 0.19);
  pipe(
    metal,
    0.024,
    [-.175, 1.302, .437],
    [-.349, 1.226, .437],
    [-0.611, 1.24, 0.493],
    [-1.524, 0.639, 0.5],
  );
  const tube = pipe(
    trim,
    0.047,
    [-.233, 1.278, .437],
    [-.372, 1.21, .437],
    [-0.561, 1.266, 0.493],
    [-0.797, 1.125, 0.494],
  );
  crimp(tube, 0.94, 0.047);
  for (const [x, y] of [
    [-0.849, 1.089],
    [-1.39, 0.727],
  ]) {
    cyl(dark, x, y, 0.499, 0.042, 0.083, "z", 20);
    cyl(metal, x, y, 0.499, 0.024, 0.098, "z", 20);
    cyl(bright, x, y, 0.499, 0.016, 0.112, "z", 6);
    for (let i = 1; i <= 5; i++)
      add(
        new T.TorusGeometry(0.033, 0.006, 7, 18)
          .rotateY(Math.PI / 2)
          .rotateZ(0.58),
        rubber,
        x + i * 0.012,
        y + i * 0.0078,
        0.499,
      );
  }
  mark("gear", -0.16);
  box(dark, -1.576, 0.614, 0.504, 0.185, 0.145, 0.132, 0.022);
  cyl(metal, -1.6, 0.58, 0.51, 0.076, 0.154);
  flange(-1.576, 0.614, 0.575, 0.062, 6, 0.009, "z");
  cyl(metal, -1.6, 0.527, 0.51, 0.072, 0.016);
  mark("arm", -0.17, -0.127);
  box(dark, -1.67, 0.493, 0.515, 0.21, 0.036, 0.054, 0.014);
  mark("rods", 0, -0.31);
  pipe(
    trim,
    0.021,
    [-1.766, 0.493, 0.518],
    [-1.653, 0.427, -0.727],
    [-1.43, 0.424, -0.777],
  );
  cyl(dark, -1.278, 0.403, 0, 0.018, 1.58, "z");
  for (const [x, y, z] of [
    [-1.278, 0.403, 0.786],
    [-1.278, 0.403, -0.786],
    [-1.43, 0.424, -0.777],
    [-1.766, 0.493, 0.518],
  ]) {
    cyl(dark, x, y, z, 0.037, 0.051, "y", 22);
    cyl(rubber, x, y + 0.03, z, 0.033, 0.023, "y", 20);
    cyl(metal, x, y + 0.05, z, 0.018, 0.027, "y", 6);
    cyl(bright, x, y + 0.069, z, 0.009, 0.014, "y", 12);
  }
  for (const s of sides) {
    cyl(metal, -1.278, 0.403, s * 0.682, 0.024, 0.126, "z", 18);
    for (const k of [0.624, 0.722])
      cyl(dark, -1.278, 0.403, s * k, 0.03, 0.022, "z", 6);
  }
  finish("steering", 0.12, 1.38, 0.712);
  // Cut six actual bores through the block.
  mark("block");
  const deck = new T.Shape();
  deck.moveTo(-0.5, -0.25);
  deck.lineTo(0.5, -0.25);
  deck.lineTo(0.5, 0.25);
  deck.lineTo(-0.5, 0.25);
  deck.closePath();
  for (let i = 0; i < 6; i++) {
    const hole = new T.Path();
    hole.absarc(-0.4 + i * 0.16, 0, 0.067, 0, 2 * Math.PI, true);
    deck.holes.push(hole);
  }
  add(
    new T.ExtrudeGeometry(deck, {
      depth: 0.38,
      bevelEnabled: false,
      curveSegments: 24,
    }).rotateX(-Math.PI / 2),
    dark,
    -1.35,
    0.635,
    0,
  );
  for (const s of sides)
    for (let i = 0; i < 6; i++) {
      const x = -1.75 + i * 0.16;
      cyl(trim, x, 0.835, s * 0.25, 0.04, 0.02, "z");
      box(0x627077, x - 0.076, 0.816, s * 0.254, 0.013, 0.302, 0.026);
    }
  // Bosses and machined faces only become visible in the isolated engine.
  mark("block", 0, 0, 0, "detail");
  for (const sign of sides) {
    for (let i = 0; i < 6; i++) {
      const x = -1.75 + i * 0.16;
      sleeve(metal, x, 0.835, sign * 0.26, 0.046, 0.037, 0.014, "z", 24);
      cyl(dark, x, 0.835, sign * 0.263, 0.034, 0.008, "z", 24);
      cyl(metal, x, 0.731, sign * 0.255, 0.018, 0.022, "z", 20);
      cyl(bright, x, 0.731, sign * 0.27, 0.01, 0.012, "z", 6);
      box(dark, x, 0.96, sign * 0.25, 0.104, 0.046, 0.021, 0.009);
    }
    for (const y of [0.649, 0.918, 0.997])
      box(dark, -1.35, y, sign * 0.252, 1.021, 0.021, 0.025, 0.006);
    for (const x of [-1.605, -1.125]) {
      box(dark, x, 0.735, sign * 0.269, 0.093, 0.181, 0.039, 0.013);
      for (const y of [0.681, 0.789])
        cyl(bright, x, y, sign * 0.29, 0.013, 0.023, "z", 6);
    }
  }
  box(dark, -1.859, 0.873, 0, 0.038, 0.287, 0.277, 0.018);
  cyl(trim, -1.874, 0.953, 0, 0.133, 0.04, "x");
  sleeve(dark, -1.895, 0.953, 0, 0.125, 0.113, 0.014);
  flange(-1.903, 0.953, 0, 0.118, 7, 0.009);
  mark("head", 0, 0.46);
  box(metal, -1.35, 1.066, 0, 1.023, 0.119, 0.553, 0.022);
  for (const s of sides)
    for (let i = 0; i < 6; i++) {
      const x = -1.75 + i * 0.16;
      cyl(bright, x, 1.136, s * 0.222, 0.022, 0.023, "y", 6);
      cyl(trim, x, 1.06, s * 0.278, 0.041, 0.021, "z");
    }
  mark("head", 0, 0.46, 0, "detail");
  for (const sign of sides) {
    box(trim, -1.35, 1.014, 0.255 * sign, 1.008, 0.008, 0.038, 0.003);
    for (let i = 0; i < 6; i++) {
      const x = -1.75 + i * 0.16;
      sleeve(metal, x, 1.06, sign * 0.284, 0.05, 0.038, 0.02, "z", 28);
      for (const dx of [-0.061, 0.061])
        cyl(dark, x + dx, 1.065, 0.284 * sign, 0.006, 0.029, "z", 8);
    }
  }
  mark("cover", 0, 0.72);
  box(trim, -1.35, 1.182, 0, 0.992, 0.127, 0.336, 0.042);
  for (let i = 0; i < 6; i++)
    box(metal, -1.75 + i * 0.16, 1.243, 0, 0.03, 0.016, 0.275, 0.004);
  cyl(dark, -1.666, 1.262, 0.059, 0.054, 0.039);
  for (let j = 0; j < 12; j++) {
    const t = alpha(j, 12);
    cyl(
      trim,
      -1.666 + 0.053 * Math.cos(t),
      1.268,
      0.059 + 0.053 * Math.sin(t),
      0.006,
      0.031,
      "y",
      8,
    );
  }
  box(metal, -1.278, 1.248, 0, 0.38, 0.012, 0.112, 0.003);
  for (const sign of sides)
    for (let j = 0; j < 5; j++) {
      const x = -1.747 + j * 0.201;
      cyl(metal, x, 1.238, 0.13 * sign, 0.017, 0.019, "y", 16);
      cyl(bright, x, 1.248, 0.13 * sign, 0.011, 0.015, "y", 6);
    }
  mark("pistons", 0, 0.344, 0.443);
  for (let i = 0; i < 6; i++) {
    const x = -1.75 + i * 0.16;
    cyl(metal, x, 0.945, 0, 0.065, 0.106);
    for (let j = 0; j < 3; j++)
      ring(dark, x, 0.963 + j * 0.012, 0, 0.064, 0.003, "y");
    cyl(trim, x, 0.996, 0, 0.038, 0.006);
    cyl(dark, x, 0.92, 0, 0.019, 0.129, "x");
    box(dark, x, 0.813, 0, 0.034, 0.167, 0.041, 0.008);
    sleeve(metal, x, 0.725, 0, 0.047, 0.024, 0.055);
  }
  mark("crank", 0, -0.277);
  cyl(dark, -1.35, 0.689, 0, 0.042, 1.103, "x");
  for (let i = 0; i < 6; i++) {
    const x = -1.75 + i * 0.16;
    for (const s of sides)
      cyl(metal, x + s * 0.046, 0.696, 0, 0.086, 0.026, "x");
    cyl(bright, x, 0.725, 0, 0.023, 0.077, "x");
  }
  mark("pulley", -0.382, -0.277);
  for (const x of [-1.894, -1.942]) cyl(trim, x, 0.689, 0, 0.168, 0.039, "x");
  cyl(metal, -1.975, 0.689, 0, 0.073, 0.054, "x");
  cyl(dark, -2.011, 0.689, 0, 0.028, 0.032, "x", 6);
  flange(-2.006, 0.689, 0, 0.051, 6, 0.009);
  for (const x of [-1.917, -1.965]) ring(rubber, x, 0.689, 0, 0.153, 0.008);
  mark("sump", 0, -0.667);
  box(dark, -1.35, 0.556, 0, 0.953, 0.153, 0.45, 0.038);
  box(metal, -1.35, 0.622, 0, 0.999, 0.034, 0.49, 0.014);
  cyl(trim, -1.191, 0.474, 0.092, 0.029, 0.019, "y", 6);
  for (const sign of sides)
    for (let j = 0; j < 10; j++)
      cyl(bright, -1.8 + j * 0.1, 0.619, sign * 0.229, 0.009, 0.039, "y", 6);
  for (let j = 0; j < 8; j++)
    box(dark, -1.726 + j * 0.092, 0.482, 0, 0.036, 0.022, 0.395, 0.009);
  finish("engine", -0.12, 0.65, 0);
  // Lightweight installed cam under the top cover. The enlarged drawing
  // uses its own units and is created only after opening the head.
  mark("cam", 0, 0, 0, "truck");
  cyl(dark, -1.35, 1.129, 0, 0.018, 0.983, "x", 18);
  for (let j = 0; j < 12; j++)
    cyl(metal, -1.79 + j * 0.08, 1.135, 0, 0.028, 0.039, "x", 16);
  for (let j = 0; j < 7; j++)
    box(metal, -1.83 + j * 0.16, 1.153, 0, 0.036, 0.035, 0.125, 0.009);
  // The installed inlet plenum receives the crossover. Its study model
  // already belongs to valvetrain.inlet in the head drawing.
  mark("inlet", 0, 0, 0, "truck");
  // Carry the plenum above the glow rail. The runners turn into the
  // head between the plug bodies, leaving the terminals visible below.
  box(metal, -1.35, 1.226, .34, .933, .054, .118, .025);
  for (let j=0; j<6; j++) {
    const x = fuelRuns.injectorX(j);
    const port = x + (j < 3 ? -.068 : .068);
    pipe(metal, .03, [port,1.067,.264], [port,1.079,.326],
      [port,1.152,.376], [port,1.214,.362]);
  }
  box(metal, -1.35, intakeJoint.seat - .011, .34, .13, .022, .135, .009);
  finish("valvetrain", -0.08, 1.255, 0.135);
  mark("bridge", 0, 0, 0, "truck");
  box(metal, -1.35, 0.605, 0, 0.973, 0.062, 0.352, 0.024);
  finish("bottom", 0.07, -0.08, 0.297);
  mark("cover", 0, 0, 0, "truck");
  box(dark, -1.876, 0.854, 0, 0.048, 0.336, 0.34, 0.035);
  cyl(metal, -1.897, 1.072, 0, 0.097, 0.031, "x");
  finish("timing", -0.59, 0.661, 0.022);
  mark("filter", 0, 0, 0, "truck");
  cyl(trim, -1.448, 0.757, 0.286, 0.067, 0.162, "z");
  finish("oil", -0.243, 0.194, 0.558);
  mark("left", 0, 0, 0, "truck");
  cyl(metal, -1.43, 0.409, 0.39, 0.04, 0.695, "z");
  mark("right", 0, 0, 0, "truck");
  cyl(metal, -1.43, 0.409, -0.39, 0.04, 0.695, "z");
  finish("frontAxle", -0.437, -0.289, 0);
  mark("body", 0, 0, 0, "truck");
  for (const s of sides) cyl(dark, -1.43, 0.409, s * 0.727, 0.131, 0.109, "z");
  finish("knuckle", -0.81, 0.208, 0.48);
  mark("barrel", 0, 0, 0, "truck");
  for (const s of sides) cyl(metal, -1.43, 0.409, s * 0.859, 0.091, 0.13, "z");
  finish("hub", -0.65, 0.331, 0.78);
  mark("case", 0, 0, 0, "truck");
  cyl(metal, -0.322, 0.587, 0, 0.182, 0.381, "x");
  finish("manual", -0.21, 0.12, -0.385);
  mark("pan", 0, 0, 0, "truck");
  box(trim, -0.128, 0.397, 0, 0.544, 0.072, 0.382, 0.022);
  finish("automatic", -0.193, -0.294, 0.259);
  mark("rear", 0, 0, 0, "truck");
  cyl(bright, 0.631, 0.515, 0.08, 0.072, 0.054, "x");
  finish("transfer", 0.295, 0.212, -0.25);
  mark("housing", 0, 0, 0, "truck");
  cyl(metal, 1.345, 0.409, 0.08, 0.155, 0.147, "x");
  finish("rearDiff", 0.37, -0.535, 0.323);
  mark("rear", 0, 0, 0, "truck");
  cyl(metal, 1.335, 0.531, 0.233, 0.054, 0.149, "z");
  finish("locks", 0.186, -0.244, 0.572);
  mark("coil", 0, 0, 0, "truck");
  cyl(metal, -1.43, 0.648, 0.501, 0.091, 0.059, "y");
  finish("frontRide", -0.277, 0.382, 0.46);
  mark("coil", 0, 0, 0, "truck");
  cyl(metal, 1.43, 0.635, 0.482, 0.092, 0.059, "y");
  finish("rearRide", 0.277, 0.382, 0.46);
  mark("front", 0, 0, 0, "truck");
  cyl(metal, -1.77, 0.906, 0.203, 0.066, 0.059, "x");
  finish("steerPump", -0.277, -0.378, 0.46);
  mark("housing", 0, 0, 0, "truck");
  cyl(metal, -1.719, 0.601, 0.379, 0.089, 0.059, "x");
  finish("steerBox", -0.277, -0.378, 0.46);
  mark("back", 0, 0, 0, "truck");
  cyl(metal, -0.998, 1.019, 0.441, 0.136, 0.059, "x");
  for (const side of sides) {
    mark("pedal", 0, 0, 0, "truck", undefined, undefined, undefined, side);
    inside.pedal(side, false);
  }
  finish("pedal", -0.277, -0.378, 0.46);
  // Keep the separate workshop pick targets on the same body scale as
  // the cockpit. Otherwise their old proxies project through the glovebox.
  mark("shaft", 0, 0, 0, "truck");
  pipe(metal, .026, [-.329,1.235,.437], [-.561,1.266,.493], [-.797,1.125,.494], [-1.39,.727,.499]);
  finish("column", -.24, .488, .495);
  for (const side of sides) {
    mark("pad", 0, 0, 0, "truck", undefined, undefined, undefined, side);
    inside.pedal(side, true);
    mark("cable", 0, 0, 0, "truck", undefined, undefined, undefined, side);
    pipe(rubber, .009, [-.528,1.109,.437*side-.072], [-.691,1.21,.352*side], [-1.079,1.113,.28]);
  }
  finish("throttle", 0, .385, .763);
  mark("case", 0, 0, 0, "truck");
  cyl(metal, -1.805, 0.783, -0.226, 0.062, 0.059, "x");
  finish("vacuum", -0.277, -0.378, -0.46);
  mark("body", 0, 0, 0, "truck");
  cyl(metal, 1.237, 0.616, 0.335, 0.045, 0.059, "x");
  finish("bias", 0.277, -0.378, 0.46);
  mark("disc", 0, 0, 0, "truck");
  cyl(metal, -1.43, 0.41, 0.752, 0.149, 0.059, "z");
  finish("frontBrake", -0.277, -0.378, 0.46);
  mark("disc", 0, 0, 0, "truck");
  cyl(metal, 1.43, 0.41, 0.753, 0.141, 0.059, "z");
  finish("rearDisc", 0.277, -0.378, 0.46);
  mark("drum", 0, 0, 0, "truck");
  cyl(metal, 1.43, 0.41, -0.753, 0.137, 0.059, "z");
  finish("rearDrum", 0.277, -0.378, -0.46);
  mark("key", 0, 0, 0, "truck");
  cyl(metal, -.274, 1.247, .491, .023, .055, "z");
  cyl(0x362d2d, -.274, 1.247,.52,.017,.004,"z");
  box(dark,-.274,1.247,.523,.023,.004,.003);
  finish("startControl", 0.24, 1.376, 1.12);
  mark("second", 0, 0, 0, "truck");
  box(trim, -1.824, 0.91, -0.663, 0.372, 0.282, 0.276, 0.017);
  box(dark, -1.824, 1.057, -0.663, 0.384, 0.046, 0.283);
  for (const s of [-1, 1])
    cyl(metal, -1.824 + 0.128 * s, 1.102, -0.692, 0.025, 0.063);
  finish("changeover", -1.31, 0.738, -1.164);
  mark("connector", 0, 0, 0, "truck");
  box(trim, -0.726, 1.021, -0.573, 0.129, 0.084, 0.128);
  finish("preheat", 0.117, 1.375, -0.467);
  mark("block", 0, 0, 0, "truck");
  box(trim, -1.489, 1.062, 0.667, 0.224, 0.131, 0.171, 0.012);
  box(dark, -1.489, 1.139, 0.667, 0.237, 0.038, 0.183, 0.007);
  finish("distribution", -0.821, 1.212, 1.106);
  mark("trunk", 0, 0, 0, "truck");
  pipe(
    rubber,
    0.016,
    [-1.771, 1.048, 0.641],
    [-1.382, 1.089, 0.558],
    [-0.937, 1.093, 0.459],
    [-0.804, 1.151, 0.218],
    [-0.888, 1.061, -0.524],
    [-1.662, 0.981, -0.528],
  );
  finish("harness", -0.22, 1.369, -0.219);
  // Low-poly installed outlines. Detailed assemblies load on isolation.
  mark("bucket", 0, 0, 0, "truck");
  for (const side of [-1, 1]) {
    box(trim, -2.18, 1, 0.625 * side, 0.088, 0.145, 0.247, 0.021);
    cyl(metal, -2.13, 1, 0.625 * side, 0.061, 0.066, "x", 16);
    cyl(rubber, -2.08, 1, 0.625 * side, 0.039, 0.073, "x", 16);
  }
  finish("headlamp", -1.98, 1.15, -1.8);
  mark("housing", 0, 0, 0, "truck");
  for (const side of [-1, 1]) {
    box(trim, 2.23, 1, 0.77 * side, 0.064, 0.245, 0.132, 0.017);
    for (let i = -1; i <= 1; i++)
      cyl(
        i > 0 ? orange : red,
        2.248,
        1 + i * 0.067,
        0.77 * side,
        0.027,
        0.043,
        "x",
        12,
      );
  }
  finish("bodyLamps", -0.99, 1.15, -1.8);
  mark("frame", 0, 0, 0, "truck");
  cyl(0x302b27, -.29, 1.256, .437, .053, .087, "x");
  cyl(rubber, -.29, 1.269, .437, .009, .365, "z");
  for (const s of [-1, 1])
    cyl(0x2d2926, -.29, 1.269, .437 + s*.16, .019, .078, "z");
  finish("switchgear", 0.0, 1.15, -1.8);
  mark("case", 0, 0, 0, "truck");
  inside.cluster();
  finish("meters", 0.99, 1.15, -1.8);
  mark("motor", 0, 0, 0, "truck");
  cyl(metal, -0.65, 1.289, 0.12, 0.039, 0.124, "z");
  cyl(dark, -0.65, 1.287, 0.207, 0.057, 0.043, "x");
  pipe(
    metal,
    0.009,
    [-0.617, 1.283, -0.52],
    [-0.61, 1.302, 0.207],
    [-0.612, 1.288, 0.61],
  );
  finish("wash", 1.98, 1.15, -1.8);
  mark("shell", 0, 0, 0, "truck");
  cyl(trim, -0.542, 1.127, -0.52, 0.117, 0.137, "x");
  cyl(metal, -0.45, 1.127, -0.52, 0.052, 0.064, "x");
  box(rubber, -0.539, 1.17, -0.38, 0.116, 0.092, 0.144, 0.017);
  finish("blower", -1.98, 1.7, -0.33);
  mark("case", 0, 0, 0, "truck");
  box(trim, -0.42, 1.08, 0.03, 0.161, 0.224, 0.281, 0.027);
  for (const s of [-1, 1])
    pipe(
      rubber,
      0.011,
      [-0.446, 1.139, 0.107 + s * 0.021],
      [-0.72, 1.14, 0.125 + s * 0.021],
      [-0.898, 1.034, 0.083 + s * 0.021],
    );
  finish("heater", -0.99, 1.7, -0.33);
  mark("condenser", 0, 0, 0, "truck");
  box(dark, -2, 0.98, 0.06, 0.049, 0.49, 0.8, 0.012);
  for (let i = -8; i <= 8; i++)
    box(trim, -2.026, 0.98 + i * 0.027, 0.06, 0.009, 0.011, 0.778);
  for (const s of [-1, 1])
    cyl(metal, -2, 0.98, 0.06 + s * 0.394, 0.018, 0.507, "y", 12);
  finish("cooler", 0.0, 1.7, -0.33);
  mark("body", 0, 0, 0, "truck");
  cyl(metal, -1.46, 0.76, -0.41, 0.098, 0.203, "x");
  cyl(trim, -1.593, 0.76, -0.41, 0.082, 0.068, "x");
  cyl(dark, -1.637, 0.76, -0.41, 0.052, 0.025, "x");
  finish("compressor", 0.99, 1.7, -0.33);
  mark("panel", 0, 0, 0, "truck");
  inside.stack(0);
  finish("climate", 1.98, 1.7, -0.33);
  mark("radio", 0, 0, 0, "truck");
  inside.stack(1);
  finish("accessory", -1.98, 2.25, 1.14);
  mark("loom", 0, 0, 0, "truck");
  pipe(
    rubber,
    0.015,
    [-0.324, 1.036, 0.819],
    [-0.252, 1.075, 0.819],
    [-0.154, 1.084, 0.819],
    [-0.113, 1.131, 0.819],
  );
  box(trim, -0.12, 1.14, 0.819, 0.046, 0.067, 0.046, 0.008);
  for(const side of sides) {
    for(const master of [true, false]) {
      mark(master ? "master":"rockers", 0,0,0,"truck",undefined,undefined,side,master?side:-side);
      inside.switches(side, master);
    }
  }
  finish("doorPack", -0.99, 2.25, 1.14);
  mark("lug", 0, 0, 0, "truck");
  pipe(
    dark,
    0.012,
    [-1.44, 0.728, 0.353],
    [-1.293, 0.631, 0.444],
    [-1.231, 0.611, 0.551],
  );
  cyl(brass, -1.23, 0.61, 0.55, 0.023, 0.012);
  cyl(metal, -1.23, 0.627, 0.55, 0.014, 0.019, "y", 6);
  finish("earth", 0.0, 2.25, 1.14);

  // The visible skins belong to the main shell. These installed parts sit
  // inside it so the detail views can open without adding duplicate skins.
  mark("sill", 0, 0, 0, "truck");
  for (const s of [-1, 1])
    box(dark, 0.17, 0.689, s * 0.741, 2.27, 0.085, 0.089, 0.018);
  finish("panels", 0.14, -0.25, 1.83);
  for (const [group, x] of [
    ["frontDoor", -0.305],
    ["rearDoor", 0.681],
  ] as const) {
    for (const side of [-1, 1]) {
      mark("card", 0, 0, 0, "truck", undefined, undefined, side);
      inside.door(side, group==="rearDoor");
    }
    finish(group, x, 0.28, group === "rearDoor" ? 2.23 : -2.23);
  }
  mark("lower", 0, 0, 0, "truck");
  inside.tailboard();
  mark("trim", 0, 0, 0, "truck");
  box(0x685147, 2.151, 1.094, 0, .048, .418, 1.518, .023);
  box(trim, 2.126, 1.053, 0, .02, .048, .276, .009);
  finish("liftGate", 1.35, 0.03, 0.29);
  mark("right", 0, 0, 0, "truck");
  for (const s of [-1, 1])
    box(dark, 2.181, 1.041, s * 0.391, 0.072, 0.337, 0.76, 0.021);
  finish("swingGate", 1.24, 0.32, -0.281);
  mark("front", 0, 0, 0, "truck");
  for (const s of [-1, 1])
    add(new T.TubeGeometry(frontSealPath(s), 96, 0.009, 8, true), rubber, 0, 0, 0);
  finish("seals", -0.69, 0.11, -1.65);
  mark("tray", 0, 0, 0, "truck");
  box(trim, 0.136, 1.759, 0, 0.617, 0.038, 0.922, 0.018);
  finish("roofSlide", 0, 1.42, 0.19);
  mark("carpet", 0, 0, 0, "truck");
  inside.floor();
  mark("scuff", 0, 0, 0, "truck");
  for (const s of [-1, 1]) {
    box(trim, -0.147, 0.767, s * 0.772, 0.713, 0.015, 0.063, 0.005);
    for (let j = -16; j <= 16; j++)
      box(dark, -0.147 + j * 0.021, 0.775, s * 0.772, 0.007, 0.003, 0.052);
  }
  mark("quarter",0,0,0,"truck");
  inside.cargo();
  mark("liner",0,0,0,"truck");
  inside.ceiling();
  finish("trimPack", 0.49, 0.913, -0.753);
  mark("beam", 0, 0, 0, "truck");
  box(dark, -0.529, 1.197, 0, 0.076, 0.095, 1.391, 0.028);
  mark("console",0,0,0,"truck");
  inside.consoleTrim();
  finish("dashPanel", -0.369, 1.478, 0.15);
  for (const [group, x] of [
    ["frontSeat", -0.114],
    ["rearSeats", 0.789],
  ] as const) {
    mark("feet", 0, 0, 0, "truck");
    for (const z of [-0.594, -0.222, 0.222, 0.594])
      box(0x37302d, x, 0.785, z, 0.447, 0.046, 0.044, 0.008);
    finish(group, x, 0.756, group === "frontSeat" ? -0.641 : 0.692);
  }
  mark("anchor", 0, 0, 0, "truck");
  for (const s of [-1, 1])
    box(0x463632, 0.166, 0.879, s * 0.686, 0.053, 0.19, 0.024, 0.009);
  mark("web",0,0,0,"truck");
  for (const side of sides) inside.belt(side);
  finish("restraints", 0, 0.716, 1.33);
  mark("front", 0, 0, 0, "truck");
  for (const x of [-1.991, -1.134, -0.036, 0.765, 1.571, 2.017])
    for (const s of [-1, 1])
      box(rubber, x, 0.62, s * 0.576, 0.104, 0.09, 0.128, 0.036);
  finish("mounts", 0.141, -1.053, 0.251);
  // Six installed injectors, then a single enlarged axial stack per RM172E
  // FU-18. Mated parts are spaced independently to expose nested features.
  for (let i = 0; i < 6; i++) {
    mark("holder", 0, 0, 0, "truck", i + 1);
    const x = fuelRuns.injectorX(i);
    cyl(dark, x, 1.154, -0.214, 0.029, 0.165, "y", 20);
    cyl(metal, x, 1.225, -0.214, 0.032, 0.048, "y", 6);
    cyl(bright, x, 1.25, -0.214, 0.021, 0.018, "y", 18);
    cyl(metal, x, 1.218, -0.245, 0.017, 0.049, "z", 6);
    cyl(bright, x, 1.218, -0.28, 0.012, 0.027, "z", 16);
    box(dark, x, 1.157, -0.272, 0.063, 0.023, 0.091, 0.005);
    cyl(bright, x, 1.177, -0.299, 0.015, 0.022, "y", 6);
  }
  finish("injectors", -0.2, 1.583, -0.327);
  if (includeDetails)
    assemblies.get("injectors")!.tracks.push(...makeInjector());
  mark("rail", 0, 0.153);
  box(metal, -1.35, 1.161, 0.311, 0.837, 0.012, 0.035);
  for (let i = 0; i < 6; i++) {
    const x = -1.75 + i * 0.16;
    cyl(brass, x, 1.18, 0.311, 0.016, 0.02, "y", 6);
    mark("tips", 0, -0.123);
    cyl(dark, x, 1.008, 0.311, 0.011, 0.105);
    mark("bodies");
    cyl(bright, x, 1.102, 0.311, 0.019, 0.123);
    cyl(brass, x, 1.127, 0.311, 0.031, 0.046, "y", 6);
    for (let j = 0; j < 5; j++)
      ring(metal, x, 1.047 + 0.009 * j, 0.311, 0.018, 0.0021, "y");
    cyl(rubber, x, 1.155, 0.311, 0.018, 0.015, "y", 18);
    mark("rail", 0, 0.153);
  }
  finish("glow", -0.1, 1.32, 1.62);

  // Sedimenter, primer and drain, FU-2 and FU-4.
  const fx = fuelRuns.filterX,
    fz = fuelRuns.filterZ;
  // Roll-formed can and folded media are one service element. Pull the
  // media radially clear for inspection, without implying an assembly step.
  mark("can");
  const plating = 0xc4ba9d;
  sleeve(plating, fx, 0.961, fz, 0.097, 0.093, 0.213, "y", 72);
  sleeve(plating, fx, 0.853, fz, 0.094, 0.036, 0.014, "y");
  sleeve(dark, fx, 0.858, fz, 0.039, 0.032, 0.028, "y");
  sleeve(metal, fx, 1.067, fz, 0.098, 0.091, 0.014, "y");
  for (const y of [0.859, 1.061, 1.074])
    ring(bright, fx, y, fz, 0.096, 0.003, "y");
  // Spun metal can with a rolled bottom shoulder. The five intake
  // apertures refer to the 23303-64010 example, not to all filter makes.
  for (const y of [0.864, 0.873, 1.057])
    ring(metal, fx, y, fz, 0.096, 0.002, "y");
  sleeve(plating, fx, 0.844, fz, 0.067, 0.036, 0.014, "y");
  ring(dark, fx, 0.844, fz, 0.061, 0.002, "y");
  mark("media", 0.243, 0.075, 0.135);
  const paper = new T.Shape();
  for (let i = 0; i < 100; i++) {
    const t = alpha(i, 100),
      r = i % 2 ? 0.063 : 0.086;
    if (i === 0) paper.moveTo(r, 0);
    else paper.lineTo(r * Math.cos(t), r * Math.sin(t));
  }
  paper.closePath();
  const centre = new T.Path();
  centre.absarc(0, 0, 0.039, 0, Math.PI * 2, true);
  paper.holes.push(centre);
  add(
    new T.ExtrudeGeometry(paper, {
      depth: 0.16,
      bevelEnabled: false,
      curveSegments: 24,
    }).rotateX(-Math.PI / 2),
    0xc39553,
    fx,
    0.887,
    fz,
  );
  for (const y of [0.885, 1.048])
    sleeve(dark, fx, y, fz, 0.088, 0.035, 0.009, "y");
  sleeve(metal, fx, 0.969, fz, 0.04, 0.034, 0.177, "y", 36);
  const plate = new T.Shape();
  plate.absarc(0, 0, 0.093, 0, Math.PI * 2, false);
  for (let i = 0; i <= 5; i++) {
    const r = i === 5 ? 0 : 0.059;
    const hole = new T.Path();
    hole.absarc(
      r * Math.sin(alpha(i, 5)),
      r * Math.cos(alpha(i, 5)),
      i === 5 ? 0.023 : 0.012,
      0,
      Math.PI * 2,
      true,
    );
    plate.holes.push(hole);
  }
  add(
    new T.ExtrudeGeometry(plate, {
      depth: 0.007,
      bevelSize: 0.0008,
      bevelThickness: 0.0007,
      bevelSegments: 1,
      curveSegments: 14,
    }).rotateX(-Math.PI / 2),
    bright,
    fx,
    1.063,
    fz,
  );
  sleeve(metal, fx, 1.062, fz, 0.029, 0.023, 0.03, "y");
  mark("gasket", 0, 0.068);
  ring(rubber, fx, 1.079, fz, 0.082, 0.006, "y");
  mark("head", 0, 0.167);
  sleeve(metal, fx, 1.105, fz, 0.106, 0.024, 0.049, "y");
  sleeve(bright, fx, 1.087, fz, 0.11, 0.02, 0.012, "y");
  sleeve(dark, fx, 1.068, fz, 0.022, 0.014, 0.052, "y");
  for (let i = 0; i < 8; i++) {
    const t = alpha(i, 8);
    add(
      new T.BoxGeometry(0.011, 0.014, 0.051).rotateY(t),
      metal,
      fx + 0.08 * Math.sin(t),
      1.131,
      fz + 0.08 * Math.cos(t),
    );
  }
  ring(metal, fx, 1.124, fz, 0.102, 0.006, "y");
  for (const sign of sides) {
    sleeve(metal, fx + sign * 0.105, 1.106, fz, 0.027, 0.012, 0.048, "x", 6);
    sleeve(brass, fx + sign * 0.142, 1.106, fz, 0.016, 0.011, 0.046, "x", 32);
    for (const dx of [0.132, 0.145, 0.157])
      ring(bright, fx + sign * dx, 1.106, fz, 0.016, 0.002);
  }
  // The support has two upward studs and a separate three-bolt mounting face.
  for (const sign of sides) {
    const x = fx + sign * 0.077;
    box(metal, x, 1.105, fz - 0.103, 0.048, 0.028, 0.06, 0.008);
    sleeve(metal, x, 1.106, fz - 0.132, 0.025, 0.009, 0.03, "y");
  }
  mark("support", -0.074, 0.16, -0.205);
  box(metal, fx, 1.006, fz - 0.16, 0.202, 0.165, 0.012, 0.006);
  box(metal, fx, 1.084, fz - 0.131, 0.202, 0.014, 0.068, 0.005);
  for (const sign of sides) {
    const x = fx + sign * 0.077;
    box(metal, fx + sign * 0.097, 1.007, fz - 0.146, 0.009, 0.16, 0.033, 0.004);
    cyl(bright, x, 1.112, fz - 0.132, 0.008, 0.067, "y", 20);
    for (let i = 0; i < 6; i++)
      ring(dark, x, 1.121 + i * 0.004, fz - 0.132, 0.008, 0.001, "y");
  }
  mark("headNuts", 0, 0.305, -0.085);
  for (const sign of sides) {
    sleeve(
      bright,
      fx + sign * 0.077,
      1.131,
      fz - 0.132,
      0.017,
      0.008,
      0.016,
      "y",
      6,
    );
    sleeve(
      dark,
      fx + sign * 0.077,
      1.122,
      fz - 0.132,
      0.018,
      0.008,
      0.003,
      "y",
    );
  }
  mark("supportBolts", -0.074, 0.16, -0.34);
  for (const [x, y] of [
    [-0.065, 1.05],
    [0.065, 1.05],
    [0, 0.95],
  ]) {
    cyl(bright, fx + x, y, fz - 0.173, 0.014, 0.014, "z", 6);
    cyl(dark, fx + x, y, fz - 0.151, 0.007, 0.039, "z", 18);
    for (let i = 0; i < 5; i++)
      ring(bright, fx + x, y, fz - 0.135 - i * 0.004, 0.007, 0.0008, "z");
  }
  mark("primer", 0, 0.284);
  sleeve(metal, fx, 1.141, fz, 0.064, 0.019, 0.025, "y");
  cyl(trim, fx, 1.166, fz, 0.052, 0.048);
  for (let j = 0; j < 5; j++)
    ring(rubber, fx, 1.15 + j * 0.009, fz, 0.053, 0.006, "y");
  cyl(dark, fx, 1.197, fz, 0.064, 0.016);
  ring(metal, fx, 1.202, fz, 0.063, 0.003, "y");
  cyl(trim, fx, 1.208, fz, 0.058, 0.009);
  for (let j = 1; j < 5; j++)
    ring(rubber, fx, 1.212, fz, j * 0.011, 0.0017, "y");
  mark("ring", 0, -0.057);
  ring(rubber, fx, 0.841, fz, 0.045, 0.005, "y");
  mark("switch", 0, -0.155);
  cyl(dark, fx, 0.817, fz, 0.053, 0.045, "y", 8);
  cyl(bright, fx, 0.852, fz, 0.034, 0.066);
  pipe(
    trim,
    0.006,
    [fx + 0.042, 0.82, fz],
    [fx + 0.126, 0.847, fz],
    [fx + 0.132, 0.906, fz],
  );
  for (let i = 0; i < 6; i++)
    ring(metal, fx, 0.836 + i * 0.005, fz, 0.033, 0.0025, "y");
  sleeve(trim, fx, 0.886, fz, 0.026, 0.011, 0.033, "y");
  ring(rubber, fx, 0.89, fz, 0.025, 0.004, "y");
  mark("connector", 0.105, -0.123);
  box(trim, fx + 0.132, 0.916, fz, 0.034, 0.049, 0.03, 0.003);
  for (const d of [-0.007, 0.007])
    box(bright, fx + 0.132 + d, 0.945, fz, 0.005, 0.02, 0.006);
  box(brass, fx + 0.132, 0.916, fz, 0.022, 0.04, 0.023, 0.005);
  mark("drainRing", 0, -0.213);
  ring(rubber, fx, 0.796, fz, 0.021, 0.004, "y");
  mark("drain", 0, -0.284);
  cyl(brass, fx, 0.772, fz, 0.018, 0.053);
  box(dark, fx, 0.781, fz, 0.084, 0.015, 0.021, 0.003);
  sleeve(metal, fx, 0.744, fz, 0.012, 0.007, 0.025, "y");
  for (const y of [0.739, 0.746]) ring(dark, fx, y, fz, 0.012, 0.002, "y");
  // The electrical pair is shown beside the filter in the isolated view.
  // Heated-head inset. The vacuum switch and heater are two parts of
  // the same service unit. No relay or fuse location is inferred here.
  const hz = fz + 0.099;
  mark("heater", 0, 0.184, 0.155);
  box(metal, fx, 1.117, hz, 0.145, 0.024, 0.077, 0.009);
  sleeve(brass, fx, 1.138, hz, 0.039, 0.018, 0.018, "y");
  ring(dark, fx, 1.129, hz, 0.036, 0.003, "y");
  mark("heaterScrews", 0, 0.254, 0.159);
  for (const sign of sides) {
    const x = fx + sign * 0.058;
    cyl(bright, x, 1.136, hz, 0.012, 0.014, "y", 14);
    cyl(dark, x, 1.114, hz, 0.006, 0.034);
    for (const t of [0, 1])
      box(dark, x, 1.143, hz, t ? 0.003 : 0.016, 0.002, t ? 0.016 : 0.003);
  }
  mark("vacuum", 0, 0.292, 0.2);
  cyl(dark, fx, 1.158, hz, 0.031, 0.031);
  cyl(trim, fx, 1.177, hz, 0.023, 0.012);
  pipe(
    rubber,
    0.005,
    [fx + 0.02, 1.169, hz],
    [fx + 0.064, 1.168, hz + 0.026],
    [fx + 0.093, 1.12, hz + 0.026],
    [fx + 0.124, 1.065, hz + 0.028],
  );
  box(trim, fx + 0.124, 1.054, hz + 0.028, 0.025, 0.034, 0.021, 0.004);
  mark("heaterClip", 0.118, 0.18, 0.2);
  box(bright, fx + 0.087, 1.121, hz + 0.016, 0.042, 0.009, 0.012, 0.003);
  ring(bright, fx + 0.093, 1.121, hz + 0.026, 0.009, 0.002, "y");
  cyl(dark, fx + 0.068, 1.121, hz + 0.01, 0.007, 0.023, "z");
  mark("relay", 0.18, 0.15, 0, "detail");
  box(trim, fx + 0.216, 1.109, fz, 0.093, 0.091, 0.094, 0.009);
  box(dark, fx + 0.216, 1.07, fz, 0.098, 0.018, 0.098, 0.004);
  for (const a of sides)
    for (const b of sides)
      box(
        brass,
        fx + 0.216 + a * 0.026,
        1.045,
        fz + b * 0.026,
        0.014,
        0.038,
        0.005,
      );
  mark("fuses", 0.184, 0.258, 0, "detail");
  for (const k of sides) {
    box(
      k === 1 ? orange : 0x4789ac,
      fx + 0.216 + k * 0.035,
      1.18,
      fz,
      0.049,
      0.043,
      0.019,
      0.004,
    );
    for (const h of sides)
      box(
        metal,
        fx + 0.216 + k * 0.035 + h * 0.015,
        1.148,
        fz,
        0.011,
        0.023,
        0.005,
      );
  }
  finish("filter", 0.33, 0.75, 1.02);

  mark("shell");
  box(dark, 1.914, 0.529, 0, 0.643, 0.331, 1.06, 0.074);
  box(trim, 1.914, 0.531, 0, 0.673, 0.019, 1.088, 0.009);
  // Pressed beads, folded seam, two service bosses and drain flange.
  for (const z of [-0.384, -0.245, -0.151, 0.141, 0.395]) {
    box(dark, 1.91, 0.694, z, 0.452, 0.022, 0.045, 0.009);
    box(dark, 1.91, 0.365, z, 0.461, 0.022, 0.045, 0.009);
  }
  for (const [x, z, r] of [
    [1.915, 0, 0.104],
    [1.835, 0.285, 0.083],
  ]) {
    sleeve(metal, x, 0.697, z, r, r - 0.017, 0.01, "y");
    ring(trim, x, 0.7, z, r, 0.004, "y");
  }
  sleeve(dark, 2.079, 0.365, 0.145, 0.048, 0.024, 0.019, "y");
  for (const side of sides)
    for (let j = 0; j < 8; j++)
      cyl(
        metal,
        1.914 + 0.324 * side,
        0.546,
        (j - 3.5) * 0.124,
        0.005,
        0.004,
        "y",
        10,
      );
  mark("straps", 0, -0.34);
  function band(a: number, b: number, y: number, z: number, top: number) {
    const path = new T.CatmullRomCurve3(
      [
        [a, top],
        [a, y + 0.079],
        [a + 0.059, y],
        [b - 0.059, y],
        [b, y + 0.079],
        [b, top],
      ].map(([x, h]) => new T.Vector3(x, h, z)),
    );
    const cross = new T.Shape();
    cross.moveTo(-0.036, -0.005);
    cross.lineTo(0.036, -0.005);
    cross.lineTo(0.036, 0.005);
    cross.lineTo(-0.036, 0.005);
    cross.closePath();
    add(
      new T.ExtrudeGeometry(cross, {
        steps: 44,
        bevelEnabled: false,
        extrudePath: path,
      }),
      metal,
      0,
      0,
      0,
    );
    for (const x of [a, b]) {
      box(dark, x, top, z, 0.098, 0.016, 0.078, 0.007);
      cyl(metal, x, top + 0.012, z, 0.017, 0.019, "y", 6);
      cyl(bright, x, top - 0.023, z, 0.009, 0.069, "y", 18);
    }
  }
  for (const z of [-0.34, 0.34]) band(1.575, 2.253, 0.348, z, 0.639);
  mark("pickup", 0, 0.341);
  cyl(metal, 1.915, 0.692, 0, 0.099, 0.029);
  for (const s of sides) pipe(brass, 0.013, ...fuelRuns.pickup(s));
  for (const s of sides)
    for (const x of [1.799, 1.817])
      ring(bright, x, 0.754, s * 0.035, 0.013, 0.0025);
  mark("pickupSeal", 0, 0.165);
  sleeve(rubber, 1.915, 0.675, 0, 0.098, 0.061, 0.006, "y");
  mark("pickupScrews", 0, 0.525);
  for (let i = 0; i < 8; i++) {
    const x = 1.915 + 0.085 * Math.sin(alpha(i, 8)),
      z = 0.085 * Math.cos(alpha(i, 8));
    cyl(bright, x, 0.714, z, 0.011, 0.015, "y", 6);
    cyl(dark, x, 0.689, z, 0.006, 0.04, "y", 20);
  }
  mark("screen", -0.37, 0.117, 0.257);
  box(brass, 1.885, 0.448, 0.035, 0.177, 0.038, 0.076, 0.015);
  for (let i = -4; i < 5; i++)
    box(trim, 1.885 + 0.016 * i, 0.468, 0.035, 0.006, 0.003, 0.061, 0.001);
  cyl(metal, 1.921, 0.473, 0.035, 0.021, 0.027);
  for (let j = -3; j <= 3; j++)
    box(metal, 1.885, 0.47, 0.035 + j * 0.008, 0.143, 0.002, 0.0018);
  mark("filler", 0.278, 0.118, -0.304);
  pipe(trim, 0.04, [2, 0.591, 0], [2, 0.81, -0.592], [2, 1.027, -0.865]);
  cyl(metal, 2, 1.027, -0.884, 0.059, 0.046, "z");
  sleeve(bright, 2, 1.027, -0.894, 0.061, 0.046, 0.026, "z");
  for (let i = 0; i < 8; i++)
    ring(rubber, 2, 0.805 + i * 0.01, -0.578 - i * 0.013, 0.042, 0.006, "z");
  mark("cap", 0.278, 0.118, -0.54);
  cyl(trim, 2, 1.027, -0.927, 0.067, 0.046, "z", 20);
  box(dark, 2, 1.027, -0.954, 0.098, 0.025, 0.026, 0.005);
  ring(rubber, 2, 1.027, -0.909, 0.058, 0.006, "z");
  for (let k = 0; k < 24; k++)
    cyl(
      dark,
      2 + 0.066 * Math.sin(alpha(k, 24)),
      1.027 + 0.066 * Math.cos(alpha(k, 24)),
      -0.928,
      0.004,
      0.036,
      "z",
      9,
    );
  mark("breather", -0.31, 0.53, -0.236);
  pipe(
    metal,
    0.014,
    [1.77, 0.708, -0.219],
    [1.77, 0.737, -0.222],
    [1.84, 0.763, -0.55],
    [1.924, 0.869, -0.677],
    [2, 0.996, -0.828],
  );
  mark("valve", -0.31, 0.235, -0.236);
  cyl(brass, 1.77, 0.698, -0.219, 0.034, 0.076);
  ring(trim, 1.77, 0.699, -0.219, 0.042, 0.009, "y");
  function floatUnit(x: number, y: number, z: number, scale: number) {
    cyl(metal, x, y, z, 0.081, 0.024);
    for (let j = 0; j < 6; j++)
      cyl(
        brass,
        x + 0.067 * Math.cos(alpha(j, 6)),
        y + 0.015,
        z + 0.067 * Math.sin(alpha(j, 6)),
        0.007,
        0.016,
        "y",
        6,
      );
    box(trim, x, y + 0.027, z, 0.052, 0.033, 0.036, 0.006);
    box(dark, x, y - 0.075 * scale, z, 0.043, 0.149 * scale, 0.046, 0.005);
    pipe(
      metal,
      0.006,
      [x, y - 0.121 * scale, z],
      [x + 0.086, y - 0.179 * scale, z],
      [x + 0.186, y - 0.22 * scale, z],
    );
    cyl(rubber, x + 0.187, y - 0.22 * scale, z, 0.036, 0.105, "z");
    for (const s of sides) {
      ring(trim, x + 0.187, y - 0.22 * scale, z + 0.043 * s, 0.035, 0.003, "z");
      box(brass, x + s * 0.011, y + 0.049, z, 0.005, 0.023, 0.012);
    }
    cyl(brass, x + 0.013, y - 0.123 * scale, z, 0.018, 0.056, "z", 18);
  }
  mark("sender", 0.12, 0.64, 0.254);
  floatUnit(1.835, 0.701, 0.285, 1);
  mark("flange", 0.12, 0.223, 0.254);
  sleeve(rubber, 1.835, 0.69, 0.285, 0.082, 0.056, 0.009, "y");
  mark("plug", 0.286, -0.431, 0.32);
  cyl(brass, 2.079, 0.342, 0.145, 0.036, 0.046, "y", 6);
  cyl(dark, 2.079, 0.375, 0.145, 0.023, 0.03);
  mark("seal", 0.286, -0.276, 0.32);
  sleeve(brass, 2.079, 0.363, 0.145, 0.034, 0.024, 0.008, "y");
  mark("guard", 0, -0.673);
  box(metal, 1.914, 0.315, 0, 0.704, 0.041, 1.114, 0.019);
  for (let i = -2; i < 3; i++)
    box(dark, 1.914, 0.292, i * 0.174, 0.56, 0.023, 0.058, 0.008);
  for (const z of sides)
    box(dark, 1.914, 0.365, z * 0.547, 0.699, 0.134, 0.027, 0.01);
  mark("pads", 0, 0.186);
  for (const z of sides)
    box(rubber, 1.914, 0.698, z * 0.445, 0.44, 0.033, 0.053, 0.01);
  // Auxiliary diagram, BO-97. Position is indicative only.
  mark("sub", -1.014, 0, 0);
  box(dark, 0.824, 0.542, 0, 0.72, 0.208, 0.785, 0.056);
  box(metal, 0.824, 0.524, 0, 0.748, 0.015, 0.811, 0.007);
  for (let i = -2; i < 3; i++)
    box(trim, 0.77, 0.642, 0.12 * i, 0.325, 0.016, 0.033, 0.006);
  mark("subBands", -1.014, -0.423);
  for (const z of sides) band(0.441, 1.207, 0.43, z * 0.27, 0.621);
  mark("subSender", -1.014, 0.59, 0.195);
  floatUnit(0.853, 0.656, 0.17, 0.67);
  mark("subTube", -1.155, 0.403, -0.13);
  cyl(brass, 0.853, 0.656, -0.108, 0.056, 0.02);
  pipe(
    metal,
    0.013,
    [0.853, 0.477, -0.108],
    [0.853, 0.709, -0.108],
    [0.709, 0.756, -0.108],
  );
  mark("subHose", -0.639, 0.129, -0.387);
  pipe(
    trim,
    0.034,
    [0.941, 0.586, -0.34],
    [1.108, 0.694, -0.539],
    [1.8, 0.916, -0.743],
    [2, 0.979, -0.81],
  );
  mark("subPlug", -1.136, -0.39, 0.075);
  cyl(brass, 0.936, 0.425, 0.091, 0.035, 0.03, "y", 6);
  ring(trim, 0.936, 0.441, 0.091, 0.027, 0.008, "y");
  finish("tank", 0.901, 0.33, 0);

  // Low pressure feed (green), return (copper) and flexible joins.
  const supply = 0x377d72,
    spill = 0xb5703a;
  mark("main", 0, -0.09, 0.198);
  // Sample the same centreline as the flow trace. Endpoints are shared
  // across rigid and flexible sections even when the curve is edited.
  function section(
    path: T.CatmullRomCurve3,
    start: number,
    end: number,
    c: number,
    r: number,
  ) {
    return pipe(
      c,
      r,
      ...Array.from(
        { length: 17 },
        (_, i) =>
          path.getPointAt(start + ((end - start) * i) / 16).toArray() as V,
      ),
    );
  }
  const mainRun = new T.CatmullRomCurve3(
    fuelRuns.mainRun.map((p) => new T.Vector3(...p)),
  );
  section(mainRun, 0.14, 1, supply, 0.019);
  mark("feedCoupler", 0.158, 0.058, 0.26);
  section(mainRun, 0, 0.14, rubber, 0.023);
  mark("clips", 0, 0.386, 0.198);
  for (const t of [0.007, 0.133]) crimp(mainRun, t, 0.023);
  mark("inlet", 0.108, 0.198, 0.198);
  pipe(trim, 0.022, ...fuelRuns.inletRun);
  sleeve(metal, fx + 0.164, 1.106, fz, 0.025, 0.019, 0.038, "x", 28);
  sleeve(metal, -0.583, 0.843, 0.584, 0.027, 0.018, 0.036, "y", 28);
  mark("clips", 0, 0.386, 0.198);
  for (const sign of sides)
    for (const dx of [0.154, 0.166])
      ring(metal, fx + sign * dx, 1.106, fz, 0.024, 0.005);
  for (const sign of sides) {
    box(metal, fx + sign * 0.16, 1.128, fz, 0.021, 0.015, 0.035, 0.003);
    cyl(bright, fx + sign * 0.16, 1.128, fz + 0.018, 0.008, 0.012, "z", 6);
  }
  mark("clean", -0.142, 0.198, 0.198);
  pipe(supply, 0.022, ...fuelRuns.cleanRun);
  sleeve(metal, fx - 0.158, 1.106, fz, 0.025, 0.016, 0.035, "x", 24);
  ring(dark, -1.57, 1.045, 0.448, 0.024, 0.006, "y");
  mark("union", -0.38, 0.26, 0.198);
  sleeve(brass, -1.57, 1.023, 0.448, 0.041, 0.019, 0.067, "y", 6);
  mark("overflow", -0.379, -0.128, -0.175);
  sleeve(metal, -1.439, 1.004, 0.39, 0.043, 0.017, 0.069, "y", 6);
  sleeve(brass, -1.439, 1.034, 0.39, 0.026, 0.009, 0.023, "y");
  for (const [id, x, y, z] of [
    ["overflow", -1.439, 1.004, 0.39],
    ["union", -1.57, 1.023, 0.448],
  ] as const) {
    for (const dy of [-0.026, 0.026]) {
      mark(
        id === "union" ? "inletSeals" : "overflowSeals",
        -0.38,
        (id === "union" ? 0.26 : -0.128) + Math.sign(dy) * 0.071,
        id === "union" ? 0.198 : -0.175,
      );
      sleeve(copper, x, y + dy, z, 0.042, 0.022, 0.007, "y", 36);
    }
    if (id === "union") mark("union", -0.38, 0.26, 0.198);
    else mark("overflow", -0.379, -0.128, -0.175);
    sleeve(dark, x, y - 0.049, z, 0.022, 0.01, 0.043, "y", 32);
    for (let k = 0; k < 6; k++)
      ring(bright, x, y - 0.066 + k * 0.006, z, 0.022, 0.002, "y");
  }
  mark("bypass", -0.19, -0.19, -0.17);
  pipe(
    spill,
    0.018,
    [-1.439, 1.033, 0.39],
    [-1.28, 1.056, 0.381],
    [-0.837, 0.892, 0.303],
    [-0.6, 0.787, 0.282],
  );
  mark("return", 0, -0.356, -0.192);
  const returnRun = new T.CatmullRomCurve3([
    new T.Vector3(-0.6, 0.787, 0.282),
    new T.Vector3(-0.388, 0.632, 0.329),
    new T.Vector3(0.587, 0.568, 0.369),
    new T.Vector3(1.452, 0.576, 0.202),
    new T.Vector3(1.794, 0.754, -0.035),
  ]);
  section(returnRun, 0.115, 0.86, spill, 0.018);
  mark("frontReturn", -0.162, -0.231, -0.264);
  section(returnRun, 0, 0.115, rubber, 0.021);
  mark("returnCoupler", 0.196, -0.225, -0.24);
  section(returnRun, 0.86, 1, rubber, 0.021);
  mark("returnClips", 0, -0.486, -0.33);
  for (const t of [0.009, 0.106, 0.87, 0.992]) crimp(returnRun, t, 0.021);
  mark("saddles", 0, 0.08, -0.053);
  for (const path of [mainRun, returnRun])
    for (const t of [0.27, 0.55, 0.76]) {
      const at = path.getPointAt(t);
      crimp(path, t, 0.021);
      box(dark, at.x, at.y + 0.026, at.z, 0.033, 0.012, 0.078, 0.004);
      cyl(bright, at.x, at.y + 0.037, at.z + 0.026, 0.01, 0.012, "y", 6);
    }
  finish("lines", 0.17, -0.659, 1.06);
  // Six indicative steel runs to the side inlets. Do not assign pump
  // letters to cylinders. FU-16 shows a separate axial leak-off manifold.
  for (let j = 0; j < 6; j++) {
    const x = fuelRuns.injectorX(j),
      run = fuelRuns.deliveryRun(j),
      [, py, pz] = run[0];
    mark("line" + (j + 1), (j - 2.5) * 0.156, 0.033 * j, 0.081 * j);
    pipe(bright, 0.009, ...run);
    for (const z of [-0.313, -0.305, -0.297])
      ring(dark, x, 1.218, z, 0.011, 0.002, "z");
    mark("unions", 0.064, 0.39, -0.095);
    sleeve(dark, x, 1.218, -0.294, 0.026, 0.012, 0.045, "z", 6);
    sleeve(bright, x, 1.218, -0.314, 0.021, 0.011, 0.012, "z", 24);
    sleeve(metal, -1.3, py, pz, 0.014, 0.009, 0.039, "x", 6);
    sleeve(bright, -1.277, py, pz, 0.012, 0.008, 0.013, "x", 24);
    mark("leakage", 0, 0.227, -0.212);
    sleeve(brass, x, 1.278, -0.214, 0.031, 0.014, 0.025, "y", 36);
    if (j < 5)
      pipe(
        copper,
        0.009,
        [x + 0.025, 1.278, -0.214],
        [x + 0.054, 1.278, -0.242],
        [x + 0.106, 1.278, -0.242],
        [x + 0.135, 1.278, -0.214],
      );
    mark("bolts", 0, 0.499, -0.212);
    sleeve(metal, x, 1.308, -0.214, 0.028, 0.008, 0.024, "y", 6);
    sleeve(dark, x, 1.269, -0.214, 0.013, 0.006, 0.058, "y", 28);
    for (let k = 0; k < 4; k++)
      ring(bright, x, 1.244 + k * 0.005, -0.214, 0.013, 0.0016, "y");
    for (const s of sides) {
      mark("washers", 0, s > 0 ? 0.344 : 0.11, -0.212);
      sleeve(
        copper,
        x,
        1.278 + s * 0.0155,
        -0.214,
        0.028,
        0.014,
        0.006,
        "y",
        32,
      );
    }
  }
  mark("clamps", 0, 0.28, 0.354);
  for (const k of [0, 3]) {
    const x = -1.75 + (k + 1) * 0.16,
      y = 1.29 + (k + 1) * 0.008;
    for (const s of sides) {
      box(metal, x, y + 0.016 * s, 0.142, 0.361, 0.012, 0.041, 0.003, 0.05);
      cyl(
        dark,
        x + 0.081 * s,
        y + 0.022 + 0.004 * s,
        0.142,
        0.013,
        0.016,
        "y",
        6,
      );
      cyl(bright, x + 0.081 * s, y + 0.004 * s, 0.142, 0.006, 0.066, "y", 16);
    }
    for (let i = -1; i <= 1; i++)
      sleeve(
        rubber,
        x + 0.16 * i,
        y + 0.008 * i,
        0.142,
        0.014,
        0.009,
        0.04,
        "z",
        22,
      );
  }
  mark("tail", 0.397, -0.326, -0.16);
  const shortReturn = pipe(
    rubber,
    0.016,
    [-0.924, 1.278, -0.214],
    [-0.845, 1.272, -0.201],
    [-0.776, 1.21, -0.145],
  );
  mark("tailClips", 0.397, -0.186, -0.28);
  for (const t of [0.085, 0.91]) crimp(shortReturn, t, 0.017);
  mark("returnPipe", 0.397, -0.434, -0.12);
  const engineReturn = pipe(
    metal,
    0.013,
    [-0.776, 1.21, -0.145],
    [-0.624, 1.047, 0.16],
    [-0.6, 0.787, 0.282],
  );
  for (const t of [0.019, 0.981]) crimp(engineReturn, t, 0.014);
  finish("pipes", 0.36, 1.024, 0.468);

  // Common-shaft turbo. Scrolls are stylised, with the two fluids routed separately.
  for (const s of sides) {
    const x = -1.36 + s * 0.153,
      y = 0.99,
      z = -0.527,
      c = s < 0 ? metal : 0x835841;
    mark(s < 0 ? "compressor" : "turbine", s * 0.406);
    // The wheel tip radius is .096. Keep both the scroll bore and the
    // axial shroud clear of the vanes, including at the backing plate.
    ring(c, x, y, z, 0.147, 0.044);
    sleeve(c, x + s * 0.048, y, z, 0.133, 0.103, 0.086);
    sleeve(c, x + s * 0.129, y, z, 0.087, 0.068, 0.095);
    ring(bright, x + s * 0.174, y, z, 0.085, 0.006);
    if (s < 0) {
      // Air exits tangentially along +Z. The turbine receives gas
      // tangentially downwards on the near side of the same shaft.
      pipe(
        c,
        0.048,
        [x, y + 0.079, z - 0.111],
        [x, y + 0.143, z - 0.025],
        [x, y + 0.147, z + 0.14],
      );
      ring(metal, x, y + 0.147, z + 0.119, 0.052, 0.005, "z");
      sleeve(c, x, y + 0.147, intakeJoint.outlet, 0.058, 0.039, 0.035, "z", 32);
    } else {
      pipe(
        c,
        0.046,
        [x, y - 0.064, z + 0.128],
        [x, y + 0.028, z + 0.145],
        [x, y + 0.152, z + 0.145],
      );
      sleeve(c, x, y + 0.146, z + 0.145, 0.063, 0.04, 0.026, "y", 8);
    }
    for (let i = 0; i < 8; i++)
      cyl(
        dark,
        x + s * 0.089,
        y + 0.106 * Math.cos(alpha(i, 8)),
        z + 0.106 * Math.sin(alpha(i, 8)),
        0.011,
        0.011,
        "x",
        6,
      );

    mark("rotor");
    cyl(dark, x, y, z, 0.097, 0.014, "x");
    cyl(bright, x + s * 0.086, y, z, 0.026, 0.034, "x", 6);
    box(orange, x + s * 0.104, y + 0.012, z, 0.003, 0.019, 0.007, 0.001);
    for (let i = 0; i < 11; i++) {
      const t = alpha(i, 11);
      // Curved vanes taper along the shaft, away from the backing disc.
      const pos: number[] = [],
        indices: number[] = [];
      for (let step = 0; step <= 9; step++) {
        const u = step / 9,
          theta = t + (s < 0 ? 0.73 * u : -0.49 * u * u);
        for (const edge of [0, 1]) {
          const radius = 0.023 + edge * (0.073 - 0.052 * u * u);
          pos.push(
            s * (0.005 + 0.083 * u),
            radius * Math.cos(theta),
            radius * Math.sin(theta),
          );
        }
        const k = step * 2;
        if (step)
          indices.push(
            k - 2,
            k - 1,
            k,
            k,
            k - 1,
            k + 1,
            k,
            k - 1,
            k - 2,
            k + 1,
            k - 1,
            k,
          );
      }
      const blade = new T.BufferGeometry();
      blade.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
      blade.setIndex(indices);
      const faces = blade.toNonIndexed();
      faces.computeVertexNormals();
      blade.dispose();
      // One contrasting vane makes rotation legible at low frame rates.
      add(
        faces,
        i === 0 ? (s < 0 ? 0x198ca1 : 0xffdb8c) : s < 0 ? bright : 0xc58d48,
        x,
        y,
        z,
      );
    }
  }
  cyl(brass, -1.36, 0.99, -0.527, 0.023, 0.506, "x");
  mark("centre", 0, 0, -0.351);
  sleeve(dark, -1.36, 0.99, -0.527, 0.089, 0.028, 0.2);
  for (const s of sides)
    ring(metal, -1.36 + s * 0.089, 0.99, -0.527, 0.094, 0.012);
  for (const s of sides)
    sleeve(brass, -1.36 + s * 0.068, 0.99, -0.527, 0.037, 0.024, 0.047);
  // Feed flange and the two short tubes on the water side, TC-9.
  for (const dx of [-0.051, 0.051]) {
    sleeve(metal, -1.36 + dx, 0.99, -0.526, 0.104, 0.087, 0.024, "x", 32);
    cyl(bright, -1.36 + dx, 0.99, -0.421, 0.013, 0.038, "z", 6);
  }
  mark("manifold", 0, 0.441, 0.248);
  const hot = 0x835841;
  pipe(
    hot,
    0.046,
    [-1.76, 1.223, -0.519],
    [-1.527, 1.238, -0.532],
    [-1.209, 1.234, -0.516],
    [-0.948, 1.222, -0.518],
  );
  for (let i = 0; i < 6; i++) {
    const x = -1.75 + i * 0.16;
    box(hot, x, 1.332, -0.45, 0.141, 0.109, 0.026, 0.012);
    sleeve(dark, x, 1.332, -0.432, 0.042, 0.031, 0.014, "z", 22);
    for (const sign of sides)
      cyl(metal, x + sign * 0.055, 1.332, -0.47, 0.011, 0.022, "z", 6);
    pipe(
      hot,
      0.037,
      [x, 1.332, -0.45],
      [x, 1.322, -0.5],
      [x, 1.285, -0.519],
      [x, 1.223 + 0.014 * Math.sin(i * 0.7), -0.519],
    );
  }
  pipe(
    hot,
    0.046,
    [-1.207, 1.234, -0.516],
    [-1.207, 1.226, -0.418],
    [-1.207, 1.192, -0.382],
    [-1.207, 1.154, -0.382],
  );
  sleeve(hot, -1.207, 1.161, -0.382, 0.072, 0.035, 0.032, "y", 8);
  mark("elbow", 0.783, -0.051, 0.086);
  sleeve(hot, -1.016, 0.99, -0.527, 0.114, 0.062, 0.039);
  flange(-0.992, 0.99, -0.527, 0.094, 4, 0.011);
  pipe(
    hot,
    0.062,
    [-1.017, 0.99, -0.527],
    [-0.955, 0.976, -0.522],
    [-0.918, 0.923, -0.52],
    [-0.895, 0.835, -0.511],
  );
  sleeve(metal, -0.895, 0.841, -0.511, 0.097, 0.049, 0.03, "y", 28);
  for (let i = 0; i < 3; i++)
    cyl(
      dark,
      -0.895 + 0.078 * Math.sin(alpha(i, 3)),
      0.84,
      -0.511 + 0.078 * Math.cos(alpha(i, 3)),
      0.009,
      0.051,
      "y",
      6,
    );
  mark("actuator", -0.292, -0.374, 0.239);
  // Diaphragm can, rolled rim, rod and clevis facing the turbine lever.
  cyl(metal, -1.513, 0.861, -0.386, 0.069, 0.171, "x", 32);
  for (const x of [-1.59, -1.484, -1.468, -1.431])
    ring(bright, x, 0.861, -0.386, 0.068, 0.005);
  cyl(dark, -1.423, 0.861, -0.386, 0.046, 0.025, "x", 28);
  box(dark, -1.477, 0.907, -0.44, 0.024, 0.122, 0.103, 0.006);
  mark("actuator", -0.292, -0.374, 0.239, "both", undefined, "pushrod");
  cyl(bright, -1.329, 0.861, -0.386, 0.009, 0.283, "x", 18);
  cyl(metal, -1.241, 0.861, -0.386, 0.016, 0.033, "x", 6);
  box(metal, -1.199, 0.862, -0.386, 0.056, 0.029, 0.022, 0.007);
  sleeve(dark, -1.2, 0.861, -0.378, 0.018, 0.008, 0.017, "z", 20);

  mark("signal", -0.643, -0.311, 0.113);
  const signal = pipe(
    rubber,
    0.009,
    [-1.596, 0.861, -0.386],
    [-1.727, 0.872, -0.406],
    [-1.769, 1.052, -0.421],
    [-1.693, 1.113, -0.428],
    [-1.555, 1.124, -0.418],
  );
  crimp(signal, 0.058, 0.01);
  crimp(signal, 0.947, 0.01);
  mark("gate", 0.394, -0.426, 0.156);
  cyl(0x835841, -1.199, 0.963, -0.402, 0.028, 0.086, "z", 20);
  box(dark, -1.199, 0.911, -0.388, 0.026, 0.11, 0.014, 0.005);
  cyl(bright, -1.199, 0.861, -0.386, 0.009, 0.039, "z", 14);
  pipe(
    dark,
    0.011,
    [-1.199, 0.966, -0.426],
    [-1.151, 0.956, -0.414],
    [-1.097, 0.946, -0.417],
  );
  cyl(hot, -1.092, 0.946, -0.417, 0.026, 0.015, "x", 24);
  mark("shield", 0.193, 0.664, -0.142);
  // Formed partial shields leave the exhaust and oil paths visible.
  const skin = new T.CylinderGeometry(
    0.205,
    0.205,
    0.271,
    36,
    1,
    true,
    0.31,
    2.31,
  ).rotateZ(Math.PI / 2);
  add(skin, metal, -1.191, 0.99, -0.527);
  add(
    new T.CylinderGeometry(0.202, 0.202, 0.271, 36, 1, true, 0.31, 2.31)
      .scale(-1, 1, 1)
      .rotateZ(-Math.PI / 2),
    dark,
    -1.191,
    0.99,
    -0.527,
  );
  // Clearance for the rising compressor outlet between shield sections.
  for (const x of [-1.692, -1.09])
    box(metal, x, 1.254, -.361, x < -1.35 ? .29 : .422, .018, .123, .008);
  for (const x of [-1.718, -1.592, -1.28, -1.128, -.976])
    box(bright, x, 1.263, -.361, .027, .012, .096, .006);
  for (const x of [-1.756, -1.236, -.953])
    cyl(dark, x, 1.274, -.361, .014, .023, "y", 6);
  mark("stay", 0.199, -0.497, -0.292);
  box(dark, -1.281, 0.822, -0.512, 0.048, 0.267, 0.049, 0.012, -0.326);
  for (const [x, y] of [
    [-1.322, 0.699],
    [-1.24, 0.941],
  ])
    sleeve(metal, x, y, -0.512, 0.039, 0.017, 0.054, "z", 28);
  mark("intake", -0.425, 0.328, 0.218);
  // Toyota 17-01 / 17113. The coupler, cast bridge, reference takeoff
  // and manifold flange travel together in the existing intake group.
  sleeve(rubber, -1.513, 1.137, -.37, .062, .042, .044, "z", 36);
  for (const z of [-.382, -.356]) {
    sleeve(bright, -1.513, 1.137, z, .065, .061, .012, "z", 36);
    cyl(dark, -1.575, 1.159, z, .011, .028, "y", 8);
  }
  add(crossoverCasting(), metal, 0, 0, 0);
  box(metal, -1.35, 1.401, .01, .076, .008, .308, .003);
  box(dark, -1.35, 1.405, .01, .061, .001, .286);
  add(crossoverPad(), metal, ...padOrigin);
  sleeve(metal, -1.403, 1.38, .076, .012, .004, .018);
  sleeve(brass, -1.418, 1.38, .076, .006, .003, .016);
  ring(brass, -1.423, 1.38, .076, .006, .0015);
  // Keep the gasket sandwiched between the flange and its machined seat.
  sleeve(metal, -1.35, 1.324, .34, .065, .03, .016, "y");
  sleeve(trim, -1.35, intakeJoint.gasket + .002, .34, .064, .03, .004, "y");
  for (let j=0; j<3; j++) {
    const x = -1.35 + .055 * Math.sin(alpha(j,3));
    const z = .34 + .055 * Math.cos(alpha(j,3));
    cyl(dark, x, 1.334, z, .011, .004, "y", 20);
    cyl(bright, x, 1.341, z, .009, .011, "y", 6);
  }
  mark("water", 0, 0.322, -0.302);
  box(metal, -1.36, 1.076, -0.527, 0.108, 0.019, 0.084, 0.004);
  for (const sign of sides)
    cyl(bright, -1.36 + 0.04 * sign, 1.094, -0.527, 0.01, 0.026, "y", 6);
  pipe(
    metal,
    0.013,
    [-1.384, 1.073, -0.527],
    [-1.398, 1.178, -0.551],
    [-1.347, 1.222, -0.601],
    [-1.135, 1.235, -0.616],
  );
  pipe(
    metal,
    0.015,
    [-1.36, 1.054, -0.527],
    [-1.36, 1.155, -0.546],
    [-1.134, 1.231, -0.57],
  );
  for (const z of [-0.57, -0.616])
    sleeve(bright, -1.134, 1.232, z, 0.018, 0.011, 0.035);
  mark("oil", -0.124, -0.519, 0.162);
  const oilFeed = pipe(
    metal,
    0.009,
    [-1.39, 0.907, -0.527],
    [-1.423, 0.822, -0.53],
    [-1.458, 0.775, -0.425],
    [-1.422, 0.771, -0.269],
  );
  crimp(oilFeed, 0.943, 0.012);
  sleeve(brass, -1.423, 0.77, -0.275, 0.027, 0.011, 0.032, "z", 18);
  cyl(bright, -1.423, 0.77, -0.306, 0.019, 0.033, "z", 6);
  mark("drain", 0.055, -0.376, -0.243);
  box(metal, -1.36, 0.897, -0.527, 0.115, 0.022, 0.074, 0.008);
  for (const dx of [-0.045, 0.045])
    cyl(bright, -1.36 + dx, 0.879, -0.527, 0.01, 0.022, "y", 6);
  const drain = pipe(
    dark,
    0.024,
    [-1.346, 0.896, -0.527],
    [-1.346, 0.742, -0.525],
    [-1.283, 0.633, -0.42],
    [-1.282, 0.594, -0.227],
  );
  crimp(drain, 0.923, 0.026);
  sleeve(metal, -1.282, 0.594, -0.236, 0.046, 0.021, 0.025, "z", 26);
  finish("turbo", -0.11, 0.81, -0.941);
  // Body fitting is a piecewise deformation for the vehicle overview.
  // Preserve the original rigid drawing for the engine, service and ontology
  // views. Fitting the shaft changes its centreline and makes it orbit.
  const turboTracks = assemblies.get("turbo")!.tracks;
  for (const track of turboTracks.slice()) {
    track.view = "detail";
    const mesh = track.mesh.clone();
    mesh.geometry = track.mesh.geometry.clone();
    mesh.material = hardware();
    turboTracks.push({ ...track, mesh, view: "truck" });
  }
  mark("down", -0.59, 0.18);
  pipe(
    dark,
    0.045,
    [-0.895, 0.835, -0.511],
    [-0.867, 0.636, -0.495],
    [-0.792, 0.353, -0.419],
    [0.176, 0.381, -0.398],
  );
  sleeve(dark, 0.163, 0.381, -0.398, 0.082, 0.043, 0.018, "x", 32);
  flange(0.159, 0.381, -0.398, 0.064, 3, 0.009);
  mark("silencer");
  cyl(metal, 0.474, 0.381, -0.398, 0.138, 0.638, "x");
  for (const x of [0.175, 0.766]) ring(dark, x, 0.381, -0.398, 0.138, 0.009);
  for (const x of [0.23, 0.724]) {
    ring(metal, x, 0.381, -0.398, 0.139, 0.008);
    pipe(
      dark,
      0.009,
      [x, 0.5, -0.398],
      [x, 0.539, -0.396],
      [x + 0.041, 0.555, -0.396],
    );
    ring(rubber, x + 0.041, 0.565, -0.396, 0.017, 0.008, "z");
  }
  mark("tail", 0.59, -0.06);
  pipe(
    dark,
    0.045,
    [0.784, 0.381, -0.398],
    [1.41, 0.696, -0.41],
    [1.976, 0.387, -0.644],
    [2.412, 0.392, -0.65],
  );
  sleeve(dark, 2.443, 0.392, -0.65, 0.052, 0.044, 0.096);
  finish("exhaust", 0.15, -0.224, -1.29);
  mark("case");
  box(trim, -1.824, 0.91, 0.663, 0.372, 0.282, 0.276, 0.017);
  for (let i = 0; i < 6; i++)
    box(dark, -1.977 + i * 0.061, 0.897, 0.804, 0.045, 0.201, 0.009);
  mark("lid", 0, 0.13);
  box(metal, -1.824, 1.06, 0.663, 0.376, 0.036, 0.279, 0.009);
  for (let i = 0; i < 6; i++)
    cyl(trim, -1.975 + i * 0.061, 1.08, 0.68, 0.021, 0.015);
  for (let i = 0; i < 6; i++)
    box(trim, -1.975 + i * 0.061, 1.091, 0.68, 0.026, 0.006, 0.004);
  mark("posts", 0, 0.211);
  for (const s of sides)
    cyl(s > 0 ? red : trim, -1.824 + s * 0.123, 1.101, 0.746, 0.029, 0.056);
  for (const sign of sides) {
    const x = -1.824 + sign * 0.123;
    sleeve(metal, x, 1.107, 0.746, 0.033, 0.021, 0.022, "y", 24);
    box(metal, x, 1.106, 0.696, 0.037, 0.023, 0.05, 0.004);
    cyl(bright, x, 1.122, 0.694, 0.011, 0.013, "y", 6);
    cyl(metal, x, 1.129, 0.746, 0.019, 0.008, "y", 24);
  }
  mark("clamp", 0, 0.358);
  box(dark, -1.824, 1.105, 0.663, 0.036, 0.029, 0.32, 0.006);
  for (const s of sides)
    cyl(metal, -1.824, 0.94, 0.663 + s * 0.16, 0.008, 0.366);
  for (const sign of sides)
    cyl(bright, -1.824, 1.125, 0.663 + 0.16 * sign, 0.013, 0.021, "y", 6);
  finish("battery", -1.09, 0.69, 1.042);

  // Offset armature and clutch axes, RM172E ST-15.
  const sy = 0.727,
    sz = 0.34;
  mark("field");
  sleeve(metal, -0.933, sy, sz, 0.089, 0.073, 0.252);
  for (const x of [-1.052, -0.819]) ring(dark, x, sy, sz, 0.088, 0.005);
  for (const sign of sides) {
    cyl(dark, -0.938, sy + 0.082 * sign, sz, 0.006, 0.288, "x", 12);
    cyl(bright, -1.079, sy + 0.082 * sign, sz, 0.011, 0.013, "x", 6);
  }
  mark("armature", -0.316);
  cyl(dark, -0.922, sy, sz, 0.015, 0.382, "x");
  cyl(metal, -0.936, sy, sz, 0.063, 0.166, "x");
  for (let i = 0; i < 24; i++) {
    const t = alpha(i, 24);
    cyl(
      brass,
      -0.936,
      sy + 0.062 * Math.cos(t),
      sz + 0.062 * Math.sin(t),
      0.005,
      0.173,
      "x",
    );
  }
  cyl(brass, -1.039, sy, sz, 0.035, 0.042, "x");
  for (let i = 0; i < 16; i++)
    cyl(
      copper,
      -1.039,
      sy + 0.034 * Math.sin(alpha(i, 16)),
      sz + 0.034 * Math.cos(alpha(i, 16)),
      0.004,
      0.04,
      "x",
      10,
    );
  mark("brushes", -0.585);
  sleeve(trim, -1.065, sy, sz, 0.086, 0.041, 0.026);
  cyl(dark, -1.087, sy, sz, 0.088, 0.023, "x");
  for (const s of sides)
    box(brass, -1.065, sy + 0.054 * s, sz, 0.031, 0.03, 0.031);
  mark("idler", 0.115);
  gear(-0.785, sy + 0.045, sz, 0.032, 14);
  mark("switch", -0.064, 0.226);
  cyl(dark, -0.964, sy + 0.139, sz, 0.059, 0.205, "x");
  cyl(brass, -1.079, sy + 0.163, sz, 0.014, 0.041, "x");
  cyl(metal, -0.844, sy + 0.139, sz, 0.021, 0.064, "x");
  coil(bright, -0.8, sy + 0.139, sz, 0.025, 0.049, 0.004, 7);
  mark("clutch", 0.209, 0.127);
  cyl(dark, -0.781, sy + 0.139, sz, 0.048, 0.127, "x");
  cyl(metal, -0.788, sy + 0.139, sz, 0.018, 0.247, "x");
  gear(-0.799, sy + 0.139, sz, 0.051, 22);
  mark("pinion", 0.401, 0.127);
  box(metal, -0.714, sy + 0.064, sz, 0.047, 0.265, 0.165, 0.023);
  sleeve(dark, -0.686, sy + 0.139, sz, 0.05, 0.025, 0.056);
  gear(-0.643, sy + 0.139, sz, 0.033, 10);
  finish("starter", 0.251, 0.08, 1.63);

  function gear(x: number, y: number, z: number, r: number, n: number) {
    cyl(dark, x, y, z, r, 0.037, "x");
    for (let i = 0; i < n; i++) {
      const a = alpha(i, n);
      add(
        new T.BoxGeometry(0.034, r * 0.22, (Math.PI * r) / n).rotateX(a),
        metal,
        x,
        y + r * Math.cos(a),
        z + r * Math.sin(a),
      );
    }
  }
  const ay = 0.818,
    az = -0.339;
  mark("pulley", -0.257);
  cyl(dark, -1.91, ay, az, 0.065, 0.062, "x");
  for (const x of [-1.942, -1.919, -1.894])
    ring(metal, x, ay, az, 0.067, 0.006);
  cyl(brass, -1.954, ay, az, 0.021, 0.023, "x", 6);
  mark("frame", -0.115);
  sleeve(metal, -1.819, ay, az, 0.124, 0.098, 0.102);
  for (let i = 0; i < 20; i++) {
    const t = alpha(i, 20);
    cyl(
      brass,
      -1.817,
      ay + 0.099 * Math.cos(t),
      az + 0.099 * Math.sin(t),
      0.011,
      0.091,
      "x",
    );
    cyl(
      dark,
      -1.82,
      ay + 0.124 * Math.cos(t),
      az + 0.124 * Math.sin(t),
      0.006,
      0.079,
      "x",
    );
  }
  for (const sign of sides) {
    const y = ay + sign * 0.149;
    sleeve(metal, -1.819, y, az, 0.034, 0.014, 0.081, "x", 24);
    box(metal, -1.819, y - sign * 0.023, az, 0.076, 0.031, 0.045, 0.005);
  }
  mark("rotor", 0.088);
  cyl(dark, -1.812, ay, az, 0.019, 0.291, "x");
  cyl(brass, -1.806, ay, az, 0.067, 0.105, "x");
  gear(-1.806, ay, az, 0.071, 12);
  for (const x of [-1.747, -1.732])
    sleeve(copper, x, ay, az, 0.033, 0.018, 0.012, "x", 32);
  mark("rectifier", 0.253);
  sleeve(dark, -1.727, ay, az, 0.119, 0.041, 0.065);
  for (let i = 0; i < 6; i++) {
    const t = alpha(i, 6);
    cyl(
      brass,
      -1.69,
      ay + 0.077 * Math.cos(t),
      az + 0.077 * Math.sin(t),
      0.016,
      0.03,
      "x",
    );
  }
  mark("regulator", 0.372);
  box(trim, -1.681, ay + 0.049, az, 0.028, 0.099, 0.056, 0.006);
  cyl(brass, -1.66, ay + 0.073, az, 0.012, 0.042, "x");
  mark("cover", 0.49);
  cyl(metal, -1.64, ay, az, 0.121, 0.044, "x");
  for (let i = 0; i < 14; i++) {
    const t = alpha(i, 14);
    add(
      new T.BoxGeometry(0.005, 0.054, 0.012).rotateX(t),
      trim,
      -1.618,
      ay + 0.076 * Math.cos(t),
      az + 0.076 * Math.sin(t),
    );
  }
  finish("alternator", -0.835, 0.179, -1.57);

  mark("core");
  box(trim, -2.137, 0.91, 0, 0.099, 0.486, 1.134, 0.02);
  for (const s of sides)
    for (let i = 0; i < 56; i++)
      box(
        metal,
        -2.137 + s * 0.052,
        0.908,
        (i - 27.5) * 0.0198,
        0.012,
        0.465,
        0.006,
      );
  mark("tanks", 0, 0.128);
  box(dark, -2.137, 1.191, 0, 0.134, 0.082, 1.146, 0.018);
  sleeve(metal, -2.137, 1.227, 0.353, 0.048, 0.036, 0.052, "y", 32);
  mark("cap", 0, 0.356, 0.071);
  cyl(bright, -2.137, 1.254, 0.353, 0.049, 0.019, "y", 32);
  ring(dark, -2.137, 1.246, 0.353, 0.043, 0.005, "y");
  cyl(trim, -2.137, 1.264, 0.353, 0.029, 0.006, "y", 28);
  cyl(brass, -2.137, 1.227, 0.353, 0.015, 0.039, "y", 18);
  for (const y of [1.214, 1.222, 1.23, 1.238])
    ring(metal, -2.137, y, 0.353, 0.021, 0.002, "y");
  cyl(rubber, -2.137, 1.205, 0.353, 0.033, 0.01, "y");
  for (const s of sides)
    box(bright, -2.137, 1.244, 0.353 + 0.054 * s, 0.035, 0.014, 0.027, 0.004);
  for (const y of [0.654, 1.164]) {
    mark("tanks", 0, y < 1 ? -0.128 : 0.128);
    for (let i = 0; i < 18; i++)
      box(metal, -2.135, y, -0.534 + i * 0.063, 0.148, 0.029, 0.019, 0.004);
  }
  sleeve(trim, -2.048, 1.192, -0.399, 0.046, 0.035, 0.129, "x", 32);
  mark("tanks", 0, -0.128);
  box(dark, -2.137, 0.639, 0, 0.134, 0.072, 1.146, 0.018);
  sleeve(trim, -2.048, 0.645, 0.449, 0.046, 0.035, 0.129, "x", 32);
  mark("reservoir", 0.003, 0.142, 0.292);
  box(0xd6d4c1, -2.059, 0.966, 0.68, 0.132, 0.264, 0.134, 0.023);
  box(metal, -2.059, 0.964, 0.68, 0.139, 0.042, 0.141, 0.006);
  cyl(trim, -2.059, 1.111, 0.68, 0.044, 0.03, "y", 22);
  pipe(
    rubber,
    0.009,
    [-2.137, 1.226, 0.395],
    [-2.13, 1.229, 0.623],
    [-2.059, 1.204, 0.68],
    [-2.059, 1.123, 0.68],
  );
  mark("upper", 0.334, 0.338, -0.234);
  const upper = pipe(
    rubber,
    0.037,
    [-2.003, 1.192, -0.399],
    [-1.959, 1.192, -0.4],
    [-1.922, 1.135, -0.35],
    [-1.834, 1.098, -0.271],
  );
  crimp(upper, 0.049, 0.038);
  crimp(upper, 0.948, 0.038);
  mark("lower", 0.33, -0.198, 0.208);
  const lower = pipe(
    rubber,
    0.037,
    [-2.002, 0.645, 0.449],
    [-1.952, 0.644, 0.45],
    [-1.92, 0.788, 0.417],
    [-1.963, 0.971, 0.338],
    [-1.997, 1.05, 0.242],
  );
  crimp(lower, 0.055, 0.039);
  crimp(lower, 0.948, 0.039);
  mark("bypass", 1.37, 0.375, -0.08);
  const bypass = pipe(
    metal,
    0.019,
    [-1.833, 1.067, -0.27],
    [-1.84, 1.134, -0.139],
    [-1.84, 1.145, 0.192],
    [-1.864, 1.047, 0.242],
  );
  crimp(bypass, 0.07, 0.021);
  crimp(bypass, 0.91, 0.021);
  mark("fan", 0.516);
  for (let i = 0; i < 8; i++) {
    const t = alpha(i, 8);
    const blade = new RoundedBoxGeometry(0.016, 0.211, 0.062, 1, 0.007)
      .rotateY(0.49)
      .rotateX(t);
    add(
      blade,
      bright,
      -2.049,
      0.903 + Math.cos(t) * 0.129,
      Math.sin(t) * 0.129,
    );
  }
  cyl(dark, -2.049, 0.903, 0, 0.063, 0.033, "x");
  mark("hub", 0.866);
  cyl(metal, -2.012, 0.903, 0, 0.074, 0.049, "x");
  for (let i = 0; i < 16; i++) {
    const t = alpha(i, 16);
    cyl(
      dark,
      -2.012,
      0.903 + 0.074 * Math.cos(t),
      0.074 * Math.sin(t),
      0.005,
      0.046,
      "x",
    );
  }
  flange(-1.984, 0.903, 0, 0.046, 4, 0.008);
  mark("pulley", 1.096);
  sleeve(dark, -1.97, 0.903, 0, 0.105, 0.041, 0.044);
  for (const x of [-1.992, -1.972, -1.949])
    ring(metal, x, 0.903, 0, 0.106, 0.006);
  flange(-1.994, 0.903, 0, 0.063, 4, 0.008);
  mark("water", 1.376);
  cyl(dark, -1.958, 0.903, 0, 0.089, 0.066, "x");
  cyl(metal, -1.89, 0.903, 0, 0.028, 0.086, "x");
  sleeve(metal, -1.914, 0.903, 0, 0.115, 0.037, 0.071);
  flange(-1.948, 0.903, 0, 0.099, 7, 0.01);
  sleeve(metal, -1.87, 0.903, 0, 0.122, 0.035, 0.019);
  ring(dark, -1.86, 0.903, 0, 0.111, 0.004);
  mark("impeller", 1.69);
  cyl(metal, -1.853, 0.903, 0, 0.098, 0.011, "x", 36);
  for (let j = 0; j < 8; j++) {
    const t = alpha(j, 8);
    add(
      new T.BoxGeometry(0.031, 0.079, 0.009).rotateX(0.39 + t),
      metal,
      -1.833,
      0.903 + 0.052 * Math.cos(t),
      0.052 * Math.sin(t),
    );
  }
  cyl(brass, -1.839, 0.903, 0, 0.018, 0.036, "x", 24);
  mark("inlet", 0.748, 0.415, 0.201);
  sleeve(metal, -1.972, 1.05, 0.242, 0.057, 0.038, 0.048);
  sleeve(metal, -1.951, 1.05, 0.242, 0.078, 0.037, 0.015, "x", 24);
  ring(rubber, -1.943, 1.05, 0.242, 0.052, 0.004);
  for (let j = 0; j < 3; j++) {
    const t = alpha(j, 3);
    cyl(
      dark,
      -1.963,
      1.05 + 0.068 * Math.cos(t),
      0.242 + 0.068 * Math.sin(t),
      0.009,
      0.045,
      "x",
      6,
    );
  }
  mark("thermostat", 1.2, 0.269, 0.178);
  cyl(brass, -1.944, 1.05, 0.242, 0.052, 0.012, "x");
  coil(metal, -1.89, 1.05, 0.242, 0.03, 0.089, 0.005, 6);
  cyl(brass, -1.89, 1.05, 0.242, 0.015, 0.101, "x");
  cyl(bright, -1.84, 1.05, 0.242, 0.027, 0.011, "x", 32);
  cyl(metal, -1.949, 1.093, 0.242, 0.006, 0.023, "x", 16);
  for (const side of sides)
    box(metal, -1.891, 1.05, 0.242 + 0.039 * side, 0.108, 0.009, 0.007, 0.003);
  finish("radiator", -0.846, 0.607, -0.52);
  mark("bell", -0.302);
  // A return lip, inner wall and input aperture keep the bell open from
  // either direction. Generic housing profile shared by variant previews.
  const bell = [
    [0.236, -0.876],
    [0.27, -0.876],
    [0.273, -0.87],
    [0.273, -0.854],
    [0.254, -0.851],
    [0.249, -0.801],
    [0.231, -0.753],
    [0.184, -0.65],
    [0.171, -0.583],
    [0.171, -0.552],
    [0.187, -0.551],
    [0.187, -0.526],
    [0.061, -0.526],
    [0.061, -0.548],
    [0.15, -0.548],
    [0.155, -0.59],
    [0.167, -0.651],
    [0.212, -0.758],
    [0.229, -0.81],
    [0.236, -0.876],
  ].map(([r, x]) => new T.Vector2(r, x));
  add(new T.LatheGeometry(bell, 64).rotateZ(-Math.PI / 2), metal, 0, 0.66, 0);
  sleeve(dark, -0.554, 0.66, 0, 0.094, 0.058, 0.029);
  sleeve(bright, -0.874, 0.66, 0, 0.264, 0.236, 0.008);
  flange(-0.882, 0.66, 0, 0.251, 12, 0.011);
  for (let i = 0; i < 12; i++) {
    const t = alpha(i, 12);
    const rib = new T.Shape();
    rib.moveTo(-0.855, 0.247);
    rib.lineTo(-0.855, 0.265);
    rib.lineTo(-0.8, 0.258);
    rib.lineTo(-0.549, 0.184);
    rib.lineTo(-0.549, 0.166);
    rib.lineTo(-0.65, 0.172);
    rib.lineTo(-0.75, 0.222);
    rib.closePath();
    add(
      new T.ExtrudeGeometry(rib, { depth: 0.013, bevelEnabled: false })
        .translate(0, 0, -0.0065)
        .rotateX(t),
      metal,
      0,
      0.66,
      0,
    );
  }
  mark("case");
  cyl(metal, -0.535, 0.66, 0, 0.18, 0.053, "x");
  cyl(dark, -0.602, 0.66, 0, 0.048, 0.14, "x");
  cyl(bright, -0.707, 0.66, 0, 0.031, 0.168, "x", 32);
  for (let i = 0; i < 14; i++) {
    const t = alpha(i, 14);
    cyl(
      metal,
      -0.705,
      0.66 + 0.031 * Math.cos(t),
      0.031 * Math.sin(t),
      0.0048,
      0.126,
      "x",
      6,
    );
  }
  cyl(metal, -0.122, 0.604, 0, 0.179, 0.843, "x");
  for (let i = 0; i < 9; i++)
    cyl(dark, -0.49 + i * 0.085, 0.605, 0, 0.19, 0.019, "x");
  for (let j = 0; j < 8; j++) {
    const t = alpha(j, 8);
    add(
      new T.BoxGeometry(0.802, 0.022, 0.036).rotateX(t),
      metal,
      -0.122,
      0.605 + 0.182 * Math.cos(t),
      0.182 * Math.sin(t),
    );
  }
  for (const x of [-0.526, 0.287]) {
    cyl(dark, x, 0.605, 0, 0.203, 0.022, "x", 48);
    flange(x, 0.605, 0, 0.189, 10, 0.01);
  }
  box(metal, -0.122, 0.492, 0, 0.627, 0.117, 0.319, 0.025);
  box(dark, -0.122, 0.438, 0, 0.647, 0.021, 0.334, 0.009);
  for (const sign of sides) {
    for (let i = 0; i < 7; i++)
      cyl(bright, -0.412 + i * 0.097, 0.425, sign * 0.151, 0.009, 0.02, "y", 6);
    for (const x of [-0.36, 0.124]) {
      cyl(metal, x, 0.587, 0.177 * sign, 0.032, 0.057, "z", 16);
      cyl(bright, x, 0.587, 0.212 * sign, 0.02, 0.02, "z", 6);
    }
  }
  mark("transfer", 0.416);
  box(trim, 0.412, 0.555, 0.054, 0.331, 0.39, 0.467, 0.04);
  for (const s of sides)
    cyl(metal, 0.412 + s * 0.179, 0.515, 0.08, 0.096, 0.065, "x");
  for (const sign of sides) {
    flange(0.412 + sign * 0.215, 0.515, 0.08, 0.077, 6, 0.01);
    sleeve(
      bright,
      0.412 + sign * 0.219,
      0.515,
      0.08,
      0.057,
      0.032,
      0.037,
      "x",
      36,
    );
  }
  for (let i = -2; i < 3; i++)
    box(dark, 0.412 + i * 0.048, 0.555, 0.289, 0.013, 0.327, 0.022, 0.005);
  finish("gearbox", 0.352, 0.496, 0.303);
  fitBody(assemblies, bodies[body]);
  addWorkshop(assemblies);
  if (includeDetails)
    for (const [id, build] of Object.entries(detailBuilders))
      assemblies.get(id as Part)!.tracks.push(...build());
  return assemblies;
}
