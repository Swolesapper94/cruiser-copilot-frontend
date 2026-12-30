import rig from "./deliveryRig.json";
import { vaneRadius } from "./pumpParts";
import { gearProfile } from "./pumpGears";
import {
  coldAt,
  waxPivot,
  idlePivot,
  rodRest,
  upperArm,
  lowerArm,
  coldArm,
  stopZ,
  stopRadius,
  toe,
} from "./coldStart";
import { applyFinish, finishes, hardware, type Finish } from "./surfaces";
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  shaftY,
  springZ,
  springY,
  speedStretch,
  hingeX,
  hingeRadius,
  sleeveLeft,
  sleeveRight,
  ballX,
  ballY,
} from "./governor";
import {
  bx,
  diaphragmY,
  baseY,
  drop,
  contactZ,
  noseX,
  pivot as boostPivot,
  pinLength,
  pinY,
  shoeX,
  compensatorAt,
} from "./compensator";
import { portRadius, spillPort } from "./metering";
import {
  timerX as tx,
  timerY as ty,
  maxTravel,
  pistonEnd,
  springSeat,
} from "./advance";
import { camFace, roller, stroke } from "./pumpDrive";
import { deliverySeat, outlets, type PumpId } from "./pumpParts";

// RM172E FU-30..32, 41..45 and 49..58. Local +X runs from drive to head.
// Unitless. Motions group mating parts for visibility, not service sequence.

const pi = Math.PI,
  tau = 2 * pi;
const cast = 0xa4a5a0,
  bright = 0xd2d3d0,
  steel = 0x73787c,
  dark = 0x424343,
  seal = 0x1c1b19,
  brass = 0xc49a59,
  bronze = 0xb97a49,
  green = 0x50504a;
const sides = [-1, 1];
const alloys: Record<number, Finish> = {
  [cast]: finishes.casting,
  [bright]: finishes.polished,
  [steel]: finishes.steel,
  [dark]: finishes.oxide,
  [seal]: finishes.seal,
  [brass]: finishes.brass,
  [bronze]: finishes.copper,
  [green]: finishes.coating,
};

export function makePump(detail = true, inspection = false, splitDelivery = false) {
  const root = new T.Group();
  const tracks: {
    mesh: T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>;
    id: PumpId;
    travel: T.Vector3;
  }[] = [];
  let batch: T.BufferGeometry[] = [];
  function add(
    g: T.BufferGeometry,
    color: number,
    x: number,
    y: number,
    z: number,
  ) {
    const geo = g.index ? g.toNonIndexed() : g;
    if (geo !== g) g.dispose();
    geo.deleteAttribute("uv");
    geo.translate(x, y, z);
    const c = new T.Color(color);
    const colors = new Float32Array(geo.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) c.toArray(colors, i);
    geo.setAttribute("color", new T.BufferAttribute(colors, 3));
    applyFinish(geo, alloys[color]);
    batch.push(geo);
  }
  function group(
    id: PumpId,
    x: number,
    y = 0,
    z = 0,
    feature?: string,
    outlet?: string,
  ) {
    const geometry = mergeGeometries(batch);
    for (const g of batch) g.dispose();
    batch = [];
    const mesh = new T.Mesh(geometry, hardware(true));
    mesh.name = id;
    if (feature) mesh.userData.feature = feature;
    if (outlet) {
      mesh.userData.outlet = outlet;
      const animation = outlets.find((port) => port.label === outlet)!.animation;
      mesh.userData.visualSlot = animation.slot;
      mesh.userData.visualStation = animation.station;
    }
    root.add(mesh);
    tracks.push({ mesh, id, travel: new T.Vector3(x, y, z) });
  }
  // Moving pieces retain their original selection and ontology ID.
  function moving(id: PumpId, x: number, drive: string, y = 0) {
    group(id, x, y);
    tracks.at(-1)!.mesh.userData.drive = drive;
  }
  function block(
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0.022,
    turn = 0,
  ) {
    add(new RoundedBoxGeometry(w, h, d, 1, r).rotateX(turn), c, x, y, z);
  }
  function rod(
    c: number,
    x: number,
    y: number,
    z: number,
    r: number,
    l: number,
    axis: "x" | "y" | "z" = "x",
    n = 36,
  ) {
    const g = new T.CylinderGeometry(r, r, l, n);
    if (axis === "x") g.rotateZ(-pi / 2);
    if (axis === "z") g.rotateX(pi / 2);
    add(g, c, x, y, z);
  }
  function rim(
    c: number,
    x: number,
    y: number,
    z: number,
    r: number,
    t: number,
    axis: "x" | "y" | "z" = "x",
  ) {
    const g = new T.TorusGeometry(r, t, 8, 40);
    if (axis === "x") g.rotateY(pi / 2);
    if (axis === "y") g.rotateX(pi / 2);
    add(g, c, x, y, z);
  }
  // Annular sections leave a real through bore. The cam's axial profile
  // suggests six lifts per revolution, without asserting a measured lift law.
  function ring(
    c: number,
    x: number,
    outer: number,
    inner: number,
    width: number,
    cam = false,
  ) {
    // A cross-section with short chamfers keeps the bore open. Revolve
    // it with shared normals instead of flat-shaded strips.
    const b = Math.min(width * 0.18, (outer - inner) * 0.15, 0.018);
    const r = width / 2;
    const lathe = new T.LatheGeometry(
      [
        [outer - b, -r],
        [outer, -r + b],
        [outer, r - b],
        [outer - b, r],
        [inner + b, r],
        [inner, r - b],
        [inner, -r + b],
        [inner + b, -r],
        ...(cam
          ? [0.3155, 0.333, 0.352, 0.375, 0.4, 0.426, 0.453, 0.481, 0.51].map(
              (d) => [d, -r],
            )
          : []),
        [outer - b, -r],
      ].map(([a, d]) => new T.Vector2(a, d)),
      cam ? 288 : 80,
    ).rotateZ(-pi / 2);
    if (cam) {
      const p = lathe.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const phase = Math.atan2(p.getZ(i), p.getY(i));
        if (p.getX(i) < 0) {
          const radius = Math.hypot(p.getY(i), p.getZ(i));
          p.setX(i, camFace(radius, phase) - x + (p.getX(i) + r));
        }
      }
      lathe.computeVertexNormals();
    }
    add(lathe, c, x, 0, 0);
  }

  function sleeve(
    c: number,
    x: number,
    y: number,
    z: number,
    r: number,
    bore: number,
    length: number,
    axis: "x" | "y" | "z" = "x",
  ) {
    ring(c, 0, r, bore, length);
    const last = batch[batch.length - 1];
    if (axis === "y") last.rotateZ(pi / 2);
    if (axis === "z") last.rotateY(-pi / 2);
    last.translate(x, y, z);
  }
  // A thread is a continuous helix. Its pitch here is illustrative.
  function thread(
    x: number,
    y: number,
    z: number,
    r: number,
    run: number,
    turns: number,
    wire: number,
  ) {
    const points = Array.from({ length: turns * 20 + 1 }, (_, i) => {
      const a = (tau * i) / 20;
      return new T.Vector3(
        (run * i) / (turns * 20),
        r * Math.cos(a),
        r * Math.sin(a),
      );
    });
    add(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(points),
        points.length - 1,
        wire,
        5,
        false,
      ),
      bright,
      x,
      y,
      z,
    );
  }
  function line(c: number, r: number, ...points: [number, number, number][]) {
    const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
    add(new T.TubeGeometry(path, points.length * 5, r, 12, false), c, 0, 0, 0);
  }
  function facePlate(
    c: number,
    shape: T.Shape,
    x: number,
    depth: number,
    edge = 0.009,
  ) {
    // Local drawing axes are -Z, +Y when looking at the head.
    add(
      new T.ExtrudeGeometry(shape, {
        depth,
        bevelThickness: edge,
        bevelSize: edge,
        bevelSegments: 2,
        curveSegments: 14,
      }).rotateY(pi / 2),
      c,
      x,
      0,
      0,
    );
  }
  function bore(shape: T.Shape, z: number, y: number, r: number) {
    const path = new T.Path();
    path.absarc(-z, y, r, 0, tau, true);
    shape.holes.push(path);
  }
  function socket(x: number, y: number, z: number) {
    sleeve(steel, x, y, z, 0.086, 0.035, 0.036);
    rod(bright, x + 0.043, y, z, 0.068, 0.063, "x", 20);
    rod(seal, x + 0.076, y, z, 0.041, 0.006, "x", 6);
    rod(dark, x + 0.08, y, z, 0.027, 0.003, "x", 6);
  }
  function spring(
    c: number,
    x: number,
    y: number,
    z: number,
    r: number,
    l: number,
    t: number,
    axis: "x" | "y" | "z" = "x",
    turns = 7,
  ) {
    const path = new T.CatmullRomCurve3(
      Array.from({ length: turns * 12 + 1 }, (_, i) => {
        const a = (i * tau) / 12;
        return new T.Vector3(
          l * (i / (turns * 12) - 0.5),
          r * Math.cos(a),
          r * Math.sin(a),
        );
      }),
    );
    const g = new T.TubeGeometry(path, turns * 12, t, 7, false);
    if (axis === "y") g.rotateZ(pi / 2);
    if (axis === "z") g.rotateY(-pi / 2);
    // Each wire cross section translates as a unit along the helix.
    // The spring seats, hooks and wire thickness never scale.
    const uv = g.getAttribute("uv"),
      index = g.index!;
    add(g, c, x, y, z);
    return (i: number) =>
      i < index.count ? uv.getX(index.getX(i)) : undefined;
  }
  // Seat the polygonal wire using its real extents. Shift each
  // cross-section as a unit so changing pitch never scales wire thickness.
  function seatWire(
    axis: "x" | "z",
    start: number,
    end: number,
    turns: (i: number) => number | undefined,
  ) {
    const wire = batch.at(-1)!;
    wire.computeBoundingBox();
    const { min, max } = wire.boundingBox!;
    const pos = wire.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const t = turns(i)!;
      const shift = (1 - t) * (start - min[axis]) + t * (end - max[axis]);
      if (axis === "x") pos.setX(i, pos.getX(i) + shift);
      else pos.setZ(i, pos.getZ(i) + shift);
    }
  }
  function flex(
    axis: "x" | "y" | "z",
    displacement: (i: number, x: number, y: number, z: number) => number,
  ) {
    const mesh = tracks.at(-1)!.mesh;
    const geo = mesh.geometry,
      pos = geo.getAttribute("position");
    const delta = new T.BufferAttribute(new Float32Array(pos.count * 3), 3);
    for (let i = 0; i < pos.count; i++) {
      const move = displacement(i, pos.getX(i), pos.getY(i), pos.getZ(i));
      if (axis === "x") delta.setX(i, move);
      else if (axis === "y") delta.setY(i, move);
      else delta.setZ(i, move);
    }
    geo.morphTargetsRelative = true;
    geo.morphAttributes.position = [delta];
    mesh.updateMorphTargets();
  }
  function gear(x: number, y: number, driven: boolean) {
    const { root, outline } = gearProfile(shaftY, driven);
    const shape = new T.Shape(outline.map(({ y, z }) => new T.Vector2(-z, y)));
    shape.closePath();
    bore(shape, 0, 0, driven ? 0.06 : 0.132);
    facePlate(cast, shape, x - 0.095, 0.19, 0.0002);
    if (y) batch.at(-1)!.translate(0, y, 0);
    sleeve(bright, x + 0.098, y, 0, root * 0.86, driven ? 0.06 : 0.132, 0.022);
    sleeve(dark, x + 0.115, y, 0, root * 0.55, driven ? 0.06 : 0.132, 0.023);
  }
  // At vehicle scale only the outside is visible. Reuse the part builder
  // to keep the six outlet positions and the mounting envelope aligned.
  function overview() {
    rod(cast, -0.28, 0, 0, 0.68, 2.22, "x", 22);
    rod(steel, -1.407, 0, 0, 0.457, 0.34, "x", 18);
    rod(steel, -1.955, 0, 0, 0.131, 0.806, "x", 14);
    block(cast, -0.165, 0.635, 0, 1.825, 1.02, 1.1, 0.067);
    rod(cast, -0.399, -0.823, 0, 0.232, 1.58, "z", 14);
    block(steel, 1.21, 0, 0, 0.68, 1.3, 1.3, 0.099);
    for (const { y, z } of outlets) {
      rod(bright, 1.687, y, z, 0.135, 0.28, "x", 6);
      rod(steel, 1.953, y, z, 0.087, 0.302, "x", 10);
    }
    rod(dark, 1.222, 0.942, 0, 0.16, 0.61, "y", 12);
    block(cast, -0.119, 1.248, 0, 1.923, 0.239, 1.163, 0.059);
    rod(steel, 0.09, 1.737, 0, 0.487, 0.798, "y", 20);
    rod(cast, 0.09, 2.066, 0, 0.53, 0.112, "y", 20);
    rod(steel, 0.09, 2.216, 0, 0.091, 0.282, "y", 6);
    group("body", 0);
  }
  if (detail) buildComponents();
  else overview();
  function buildComponents() {
    // Casting, front flange, open governor well and transverse timer bore.
    ring(cast, -0.26, 0.68, 0.59, 2.18);
    ring(steel, -1.42, 0.46, 0.15, 0.24);
    ring(bright, -1.57, 0.37, 0.16, 0.08);
    ring(seal, -1.61, 0.27, 0.14, 0.04);
    // Slotted mounting ears and exposed pilot, based on FU-31.
    const flange = new T.Shape();
    flange.moveTo(-0.88, -0.217);
    flange.bezierCurveTo(-1.075, -0.098, -1.035, 0.21, -0.874, 0.293);
    flange.lineTo(-0.34, 0.655);
    flange.quadraticCurveTo(0, 0.836, 0.34, 0.655);
    flange.lineTo(0.874, 0.293);
    flange.bezierCurveTo(1.035, 0.21, 1.075, -0.098, 0.88, -0.217);
    flange.lineTo(0.396, -0.6);
    flange.quadraticCurveTo(0, -0.896, -0.396, -0.6);
    flange.closePath();
    bore(flange, 0, 0, 0.32);
    for (const s of sides) {
      const slot = new T.Path();
      slot.absarc(s * 0.832, 0.089, 0.072, 0, pi, false);
      slot.absarc(s * 0.832, -0.053, 0.072, pi, tau, false);
      slot.closePath();
      flange.holes.push(slot);
      bore(flange, s * 0.563, 0.197, 0.087);
      bore(flange, s * 0.563, -0.161, 0.084);
    }
    facePlate(cast, flange, -1.39, 0.13, 0.017);
    for (const s of sides) {
      line(
        cast,
        0.052,
        [-1.394, 0.438, s * 0.165],
        [-1.394, 0.346, s * 0.437],
        [-1.394, 0.189, s * 0.764],
      );
      line(
        cast,
        0.041,
        [-1.394, -0.368, s * 0.178],
        [-1.394, -0.286, s * 0.466],
        [-1.394, -0.15, s * 0.752],
      );
    }
    ring(bright, 0.81, 0.72, 0.59, 0.09);
    ring(dark, 0.865, 0.68, 0.585, 0.022);
    for (const sign of sides) {
      block(cast, -0.12, 0.62, 0.48 * sign, 1.79, 0.83, 0.16, 0.055);
      block(bright, -0.12, 1.045, 0.48 * sign, 1.96, 0.12, 0.22);
      block(cast, -0.213, -0.18, 0.63 * sign, 1.89, 0.118, 0.095);
      for (const x of [-0.94, 0.7])
        rod(dark, x, 1.11, 0.48 * sign, 0.055, 0.013, "y");
      // The bosses flank the distributor bore. Leave clearance for the head.
      for (const s of sides) {
        rod(cast, 0.749, 0.508 * sign, 0.508 * s, 0.122, 0.21);
        sleeve(steel, 0.85, 0.508 * sign, 0.508 * s, 0.091, 0.05, 0.027);
        rod(dark, 0.844, 0.508 * sign, 0.508 * s, 0.048, 0.006);
      }
      sleeve(cast, tx, ty, sign * 0.563, 0.27, 0.173, 0.188, "z");
      sleeve(bright, tx, ty, sign * 0.651, 0.243, 0.172, 0.024, "z");
      sleeve(steel, tx, ty, sign * 0.617, 0.176, 0.159, 0.067, "z");
    }
    for (const x of [-0.948, 0.707]) block(cast, x, 0.745, 0, 0.14, 0.61, 0.86);
    sleeve(cast, tx, ty, 0, 0.245, 0.169, 1.124, "z");
    for (const z of [-0.24, 0.24]) {
      rod(steel, -1.17, 0.63, z, 0.156, 0.43, "y");
      rod(brass, -1.17, 0.829, z, 0.131, 0.122, "y", 6);
      rod(bright, -1.17, 0.906, z, 0.085, 0.038, "y");
      rod(seal, -1.17, 0.928, z, 0.049, 0.008, "y");
    }
    // Cast ribs and fasteners on the governor well and timer pedestal.
    for (const z of sides) {
      for (const x of [-0.88, 0.66]) {
        block(cast, x, 0.485, 0.565 * z, 0.134, 0.973, 0.086);
        rod(steel, x, 0.842, 0.61 * z, 0.089, 0.03, "z");
        rod(bright, x, 0.842, 0.641 * z, 0.063, 0.059, "z", 6);
      }
      block(cast, 0.257, 0.57, 0.56 * z, 0.071, 0.84, 0.076);
      rod(steel, -0.391, 0.712, 0.564 * z, 0.122, 0.069, "z");
      rod(bright, -0.391, 0.712, 0.608 * z, 0.087, 0.046, "z", 6);
      block(cast, -0.39, -0.527, 0.426 * z, 0.51, 0.44, 0.148, 0.041);
    }
    // Cast bosses, stiffening webs, machined lands and the two side returns.
    for (const sign of sides) {
      const z = sign * 0.573;
      for (const x of [-0.938, 0.703]) {
        sleeve(cast, x, 0.802, sign * 0.48, 0.121, 0.056, 0.576, "y");
        sleeve(bright, x, 1.099, sign * 0.48, 0.096, 0.056, 0.028, "y");
        rod(dark, x, 1.077, sign * 0.48, 0.05, 0.012, "y");
        line(
          cast,
          0.042,
          [x, 0.793, z],
          [x, 0.334, z],
          [x, -0.171, 0.656 * sign],
          [x, -0.358, 0.541 * sign],
        );
      }
      line(
        cast,
        0.034,
        [-1.24, 0.419, z],
        [-0.92, 0.528, z],
        [-0.372, 0.46, z],
        [0.263, 0.51, z],
        [0.664, 0.498, z],
      );
      line(
        cast,
        0.042,
        [-0.89, -0.125, 0.62 * sign],
        [-0.81, -0.42, 0.516 * sign],
        [-0.612, -0.771, 0.538 * sign],
      );
      line(
        cast,
        0.05,
        [-0.185, -0.786, 0.546 * sign],
        [0.016, -0.451, 0.503 * sign],
        [0.185, -0.179, 0.624 * sign],
      );
      for (const x of [tx - 0.237, tx + 0.237]) {
        rod(cast, x, -0.839, sign * 0.542, 0.086, 0.198, "z");
        sleeve(steel, x, -0.839, sign * 0.641, 0.067, 0.031, 0.024, "z");
      }
      sleeve(cast, 0.345, 0.069, 0.62 * sign, 0.211, 0.135, 0.199, "z");
      sleeve(bright, 0.345, 0.069, 0.727 * sign, 0.172, 0.122, 0.027, "z");
      rod(steel, 0.345, 0.069, 0.731 * sign, 0.118, 0.066, "z", 6);
      rod(dark, 0.345, 0.069, 0.768 * sign, 0.054, 0.016, "z", 6);
      sleeve(cast, -0.311, 0.069, 0.635 * sign, 0.136, 0.067, 0.14, "z");
      rod(steel, -0.311, 0.069, 0.705 * sign, 0.097, 0.068, "z", 6);
      for (const y of [-0.38, 0.35])
        line(
          cast,
          0.03,
          [0.006, y, sign * 0.553],
          [0.329, y, sign * 0.593],
          [0.754, y, sign * 0.564],
        );
    }
    // Inlet banjo and the small hard pipe at the drive end.
    sleeve(steel, -1.17, 0.813, 0.24, 0.149, 0.094, 0.094, "y");
    line(
      steel,
      0.034,
      [-1.17, 0.825, 0.349],
      [-1.17, 0.825, 0.627],
      [-1.284, 0.813, 0.748],
      [-1.517, 0.803, 0.75],
    );
    sleeve(bright, -1.535, 0.803, 0.75, 0.05, 0.026, 0.132);
    rim(steel, -1.593, 0.803, 0.75, 0.049, 0.009);
    group("body", -5.62, 0, 0, "housing");

    // Shaft with key, governor gear and coupling dogs.
    rod(steel, -1.65, 0, 0, 0.132, 1.196);
    rod(bright, -2.18, 0, 0, 0.094, 0.36);
    thread(-2.346, 0, 0, 0.097, 0.145, 8, 0.007);
    block(brass, -1.91, 0.126, 0, 0.274, 0.068, 0.071, 0.009);
    for (const x of [-1.58, -1.25]) rod(bright, x, 0, 0, 0.159, 0.069);
    group("shaft", -1.62, 0, 0, "input");
    rod(steel, -0.775, 0, 0, 0.132, 0.554);
    for (const x of [-0.96, -0.58]) rod(bright, x, 0, 0, 0.159, 0.069);
    gear(-0.806, 0, false);
    for (const y of sides)
      block(steel, -0.482, y * 0.124, 0, 0.206, 0.127, 0.19);
    moving("shaft", -1.62, "governorDrive");

    // Eccentric liner and four blades in the rotor, FU-49.
    ring(steel, -1.106, 0.492, 0.414, 0.202);
    batch[0].translate(0, 0.039, 0);
    group("feed", -2.43, 0, 0, "liner");
    // Open radial slots let equal-length blades slide in the eccentric bore.
    const star = new T.Shape(),
      mouth = Math.asin(0.032 / 0.348);
    for (let j = 0; j < 4; j++) {
      const a = (j * pi) / 2;
      const point = (r: number, t: number) =>
        [
          r * Math.cos(a) - t * Math.sin(a),
          r * Math.sin(a) + t * Math.cos(a),
        ] as const;
      if (j === 0) star.moveTo(...point(0.185, -0.032));
      else star.lineTo(...point(0.185, -0.032));
      star.lineTo(...point(0.185, 0.032));
      star.absarc(0, 0, 0.348, a + mouth, a + pi / 2 - mouth, false);
    }
    star.closePath();
    bore(star, 0, 0, 0.165);
    facePlate(brass, star, -1.195, 0.178, 0.002);
    moving("feed", -2.43, "rotor");
    for (let i = 0; i < 4; i++) {
      const a = (i * pi) / 2;
      const length = 0.182;
      const mid = vaneRadius(a) - length / 2 - 0.002;
      block(
        dark,
        -1.1,
        mid * Math.cos(a),
        mid * Math.sin(a),
        0.198,
        length,
        0.056,
        0.005,
        a,
      );
      moving("feed", -2.43, "blade");
      tracks.at(-1)!.mesh.userData.azimuth = a;
    }
    const cover = new T.Shape();
    cover.absarc(0, 0, 0.48, 0, tau, false);
    bore(cover, 0, 0, 0.177);
    for (const z of sides) bore(cover, z * 0.377, 0, 0.026);
    facePlate(bright, cover, -1.005, 0.06, 0.002);
    if (inspection) group("feed", -2.086, 0, 0, "feedCover");
    for (const z of sides) {
      rod(steel, -0.98, 0, z * 0.377, 0.021, 0.076);
      thread(-1.018, 0, z * 0.377, 0.021, 0.059, 5, 0.002);
    }
    for (const z of sides) rod(dark, -0.934, 0, z * 0.377, 0.046, 0.04, "x", 6);
    group("feed", -2.086, 0, 0, "feedScrews");

    // FU-32, FU-51. The carrier turns with the slide pin. A separate
    // outboard thrust washer stays in each pocket as its roller spins.
    const stations = [0, pi / 3, pi, (4 * pi) / 3];
    const backFace = roller.center - roller.radius;
    ring(steel, backFace - 0.073, 0.565, 0.314, 0.146);
    rim(bright, backFace - 0.146, 0, 0, 0.498, 0.022);
    // Leave radial slots on the working face instead of burying the
    // rollers in a solid annulus. Each cheek clears the swept cylinder.
    for (const [i, a] of stations.entries()) {
      const start = a + pi / 2,
        stop = (stations[i + 1] ?? tau) + pi / 2;
      const cheek = new T.Shape();
      const slot = roller.radius + 0.009;
      const inner = 0.32,
        outer = 0.56;
      const near = Math.asin(slot / inner),
        far = Math.asin(slot / outer);
      cheek.absarc(0, 0, outer, start + far, stop - far, false);
      cheek.absarc(0, 0, inner, stop - near, start + near, true);
      cheek.closePath();
      facePlate(steel, cheek, backFace, 0.105, 0.004);
    }
    group("rollers", -0.61, 0, 0, "carrier");
    for (const a of stations) {
      const y = Math.cos(a),
        z = Math.sin(a);
      add(
        new T.CylinderGeometry(
          roller.radius,
          roller.radius,
          roller.length,
          64,
        ).rotateX(a),
        bright,
        roller.center,
        y * roller.station,
        z * roller.station,
      );
      add(
        new T.BoxGeometry(0.017, 0.155, 0.001).rotateX(a),
        steel,
        roller.center,
        y * roller.station - z * roller.radius,
        z * roller.station + y * roller.radius,
      );
      moving("rollers", -0.61, "roller");
      tracks.at(-1)!.mesh.userData.azimuth = a;
      const end = roller.station + roller.length / 2;
      const d = end + 0.009;
      add(
        new T.CylinderGeometry(0.087, 0.087, 0.018, 48).rotateX(a),
        bronze,
        roller.center,
        y * d,
        z * d,
      );
      add(
        new T.CylinderGeometry(0.04, 0.04, 0.012, 32).rotateX(a),
        bright,
        roller.center,
        y * (end + 0.024),
        z * (end + 0.024),
      );
      moving("rollers", -0.61, "rollerWasher");
      tracks.at(-1)!.mesh.userData.azimuth = a;
    }
    // FU-43, 51–52. The radial slide pin belongs to the ring.
    rod(brass, tx, -0.712, 0, 0.041, 0.382, "y");
    sleeve(steel, tx, -0.56, 0, 0.069, 0.042, 0.094, "y");
    rod(bright, tx, -0.536, 0, 0.018, 0.136);
    rim(bronze, tx - 0.068, -0.536, 0, 0.029, 0.008);
    moving("rollers", -0.61, "slidePin");

    ring(steel, -0.108, 0.552, 0.125, 0.128, true);
    rim(bright, -0.043, 0, 0, 0.487, 0.018);
    rim(dark, -0.044, 0, 0, 0.369, 0.01);
    ring(steel, -0.157, 0.237, 0.116, 0.086);
    rod(dark, -0.197, 0, 0, 0.088, 0.248);
    rod(steel, -0.04, 0, 0, 0.237, 0.07);
    // The shim bears on the plunger foot. The off-axis pin keys its slot.
    if (inspection) group("cam", 0.39, 0, 0, "face");
    rod(brass, 0.00225, 0, 0, 0.104, 0.0145);
    if (inspection) group("cam", 0.39, 0, 0, "footShim");
    rod(bright, 0.032, 0.148, 0, 0.032, 0.082);
    group("cam", 0.39, 0, 0, "face");

    // The coupling turns with the shaft. It stays axially seated while
    // the dogs transmit rotation to the translating face cam.
    ring(steel, -0.31, 0.266, 0.096, 0.129);
    for (const a of [0, pi / 2])
      block(bronze, -0.337, 0, 0, 0.098, 0.533, 0.131, 0.018, a);
    moving("cam", 0.39, "coupling");

    rod(bright, 0.689, 0, 0, 0.086, 1.265, "x", 64);
    const foot = new T.Shape();
    const clearance = 0.036;
    const cut = Math.asin(clearance / 0.201);
    foot.absarc(0, 0, 0.201, pi / 2 + cut, pi * 2.5 - cut, false);
    foot.lineTo(clearance, 0.146);
    foot.absarc(0, 0.146, clearance, 0, pi, true);
    foot.closePath();
    facePlate(steel, foot, 0.0125, 0.101, 0.003);
    ring(bright, 0.126, 0.158, 0.088, 0.016);
    moving("plunger", 1.3, "spindle");
    const seat = new T.Shape();
    seat.moveTo(-0.345, -0.161);
    seat.lineTo(0.345, -0.161);
    seat.absarc(0.345, 0, 0.161, -pi / 2, pi / 2, false);
    seat.lineTo(-0.345, 0.161);
    seat.absarc(-0.345, 0, 0.161, pi / 2, pi * 1.5, false);
    bore(seat, 0, 0, 0.095);
    facePlate(cast, seat, 0.141, 0.028, 0.006);
    moving("plunger", 1.3, "seat");
    // Recess and index on the distributor barrel make rotation legible.
    // Port shapes are schematic; they encode no port-to-cylinder mapping.
    for (const x of [0.987, 1.175, 1.276]) rim(dark, x, 0, 0, 0.085, 0.0035);
    rod(dark, 1.07, 0.084, 0, 0.018, 0.004, "y", 26);
    block(dark, 1.229, 0.085, 0, 0.076, 0.002, 0.018, 0.001);
    for (const x of [0.226, 0.299, 0.872, 1.138])
      rod(steel, x, 0, 0, 0.096, 0.03);
    moving("plunger", 1.3, "spindle");
    // Cross port and collar stay addressable inside the matched plunger set.
    // The cross port turns with the barrel. The governor translates the ring.
    rod(dark, spillPort, 0, 0, portRadius, 0.174, "y", 28);
    moving("plunger", 1.3, "spindle");
    ring(brass, 0.49, 0.166, 0.099, 0.224);
    rim(bronze, 0.39, 0, 0, 0.166, 0.014);
    rod(dark, 0.446, 0.161, 0, 0.039, 0.02, "y");
    moving("plunger", 1.3, "spillRing");
    for (const z of sides) {
      rod(bright, 0.626, 0, 0.356 * z, 0.046, 0.418);
      rod(steel, 0.792, 0, 0.356 * z, 0.145, 0.056);
    }
    group("plunger", 1.3, 0, 0, "guides");
    for (const z of sides) rod(steel, 0.199, 0, 0.356 * z, 0.145, 0.056);
    moving("plunger", 1.3, "seat");
    for (const z of sides) {
      const along = spring(
        steel,
        0.4955,
        0,
        0.356 * z,
        0.112,
        0.537 - 2 * 0.025,
        0.025,
      );
      seatWire("x", 0.227, 0.764, along);
      moving("plunger", 1.3, "springs");
      flex("x", (i) => stroke * (1 - along(i)!));
    }

    // Raised at the cut-off valve, with the four corner bolt seats and the
    // six delivery sockets machined into the front face (RM172E FU-41).
    function headFace() {
      const face = new T.Shape();
      face.moveTo(-0.639, 0.53);
      face.quadraticCurveTo(-0.639, 0.637, -0.532, 0.637);
      face.lineTo(-0.337, 0.637);
      face.lineTo(-0.259, 0.726);
      face.lineTo(0.259, 0.726);
      face.lineTo(0.337, 0.637);
      face.lineTo(0.532, 0.637);
      face.quadraticCurveTo(0.639, 0.637, 0.639, 0.53);
      face.lineTo(0.639, -0.525);
      face.quadraticCurveTo(0.639, -0.626, 0.513, -0.626);
      face.lineTo(-0.513, -0.626);
      face.quadraticCurveTo(-0.639, -0.626, -0.639, -0.525);
      face.closePath();
      for (const { y, z } of outlets) bore(face, z, y, 0.124);
      bore(face, 0, 0, 0.191);
      for (const s of sides)
        for (const t of sides) bore(face, 0.508 * s, 0.508 * t, 0.066);
      return face;
    }
    facePlate(steel, headFace(), 0.891, 0.605, 0.026);
    facePlate(cast, headFace(), 1.515, 0.039, 0.008);
    ring(cast, 0.856, 0.579, 0.109, 0.16);
    if (inspection) group("head", 2.52, 0, 0, "distributor");
    rim(seal, 0.865, 0, 0, 0.571, 0.038);
    if (inspection) group("head", 2.52, 0, 0, "headSeal");
    rim(steel, 0.899, 0, 0, 0.571, 0.024);
    block(cast, 1.211, 0.651, 0, 0.545, 0.166, 0.682, 0.048);
    sleeve(bright, 1.222, 0.732, 0, 0.199, 0.142, 0.038, "y");
    rod(seal, 1.222, 0.738, 0, 0.142, 0.017, "y");
    for (const s of sides) {
      for (const y of [-0.491, 0.483]) {
        rod(steel, 1.208, y, 0.535 * s, 0.116, 0.62);
        rim(dark, 1.451, y, 0.535 * s, 0.113, 0.008);
      }
      rod(dark, 1.238, 0.275, s * 0.68, 0.073, 0.064, "z", 6);
      sleeve(steel, 1.238, 0.275, s * 0.65, 0.106, 0.043, 0.036, "z");
    }
    for (const { y, z } of outlets) {
      sleeve(bright, 1.568, y, z, 0.143, 0.103, 0.037);
      sleeve(dark, 1.417, y, z, 0.103, 0.065, 0.242);
      for (let i = 0; i < 6; i++)
        rim(steel, 1.534 - i * 0.024, y, z, 0.096, 0.006);
      rod(seal, 1.296, y, z, 0.079, 0.019);
    }
    if (inspection) group("head", 2.52, 0, 0, "distributor");
    for (const a of sides)
      for (const b of sides) {
        socket(1.568, 0.508 * a, 0.508 * b);
        rod(steel, 1.205, 0.508 * a, 0.508 * b, 0.043, 0.71);
        thread(0.85, 0.508 * a, 0.508 * b, 0.043, 0.19, 9, 0.005);
      }
    if (inspection) group("head", 2.52, 0, 0, "headBolts");
    // Central head plug and plug bolt, retained separately from the six ports.
    ring(dark, 1.584, 0.267, 0.079, 0.116);
    const plug = new T.Shape();
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6;
      const x = 0.234 * Math.cos(a),
        y = 0.234 * Math.sin(a);
      if (i === 0) plug.moveTo(x, y);
      else plug.lineTo(x, y);
    }
    plug.closePath();
    bore(plug, 0, 0, 0.079);
    facePlate(bright, plug, 1.64, 0.058, 0.005);
    group("head", 2.52, 0, 0, "headPlug");

    // RM172E EM-23 and EM-26. Only the small central bolt and its seal
    // come out for the measuring adapter. The larger head plug stays put.
    ring(bronze, 1.714, 0.113, 0.073, 0.022);
    moving("head", 2.52, "gasket");
    rod(steel, 1.615, 0, 0, 0.061, 0.22);
    thread(1.515, 0, 0, 0.063, 0.187, 8, 0.006);
    rod(steel, 1.733, 0, 0, 0.117, 0.016);
    rod(bright, 1.782, 0, 0, 0.119, 0.082, "x", 6);
    rim(steel, 1.822, 0, 0, 0.083, 0.005);
    moving("head", 2.52, "plugBolt");

    for (const { label, y, z } of outlets) {
      sleeve(bronze, 1.598, y, z, 0.117, 0.066, 0.024);
      if (inspection) group("delivery", rig.outlet.travel[0], 0, 0, "outletSeal", label);
      rod(bright, 1.65, y, z, 0.074, 0.086);
      rod(steel, 1.711, y, z, 0.046, 0.092);
      if (inspection) group("delivery", rig.outlet.travel[0], 0, 0, "valve", label);
      spring(dark, 1.814, y, z, 0.059, 0.189, 0.013, "x", 5);
      if (inspection) group("delivery", rig.outlet.travel[0], 0, 0, "valveSpring", label);
      sleeve(bright, 1.925, y, z, 0.072, 0.032, 0.029);
      if (inspection) group("delivery", rig.outlet.travel[0], 0, 0, "springSeat", label);
      else if (splitDelivery) group("delivery", rig.outlet.travel[0], 0, 0, undefined, label);
    }
    if (!inspection && !splitDelivery) group("delivery", rig.outlet.travel[0]);
    for (const { label, y, z } of outlets) {
      sleeve(steel, 1.732, y, z, 0.114, 0.067, 0.294);
      rim(bronze, 1.612, y, z, 0.117, 0.01);
      rim(steel, 1.811, y, z, 0.114, 0.009);
      // Open union bore through the hex flats.
      const flats = new T.Shape();
      for (let j = 0; j < 6; j++) {
        const a = (j * tau) / 6,
          x = -z + 0.14 * Math.cos(a),
          v = y + 0.14 * Math.sin(a);
        if (!j) flats.moveTo(x, v);
        else flats.lineTo(x, v);
      }
      flats.closePath();
      bore(flats, z, y, 0.081);
      facePlate(bright, flats, 1.648, 0.112, 0.004);
      sleeve(steel, 1.951, y, z, 0.091, 0.046, 0.202);
      thread(1.901, y, z, 0.095, 0.137, 6, 0.009);
      sleeve(bright, 2.067, y, z, 0.084, 0.045, 0.072);
      sleeve(steel, 2.094, y, z, 0.059, 0.036, 0.021);
      rim(bright, deliverySeat, y, z, 0.047, 0.005);
      if (inspection) group("delivery", rig.outlet.travel[1], 0, 0, "holder", label);
      else if (splitDelivery) group("delivery", rig.outlet.travel[1], 0, 0, undefined, label);
    }

    if (!inspection && !splitDelivery) group("delivery", rig.outlet.travel[1]);
    // Optional ACSD. FU-31, FU-68–69. Cut away the casting around the
    // two shafts in the study. Keep all hardware on the same exploded ID.
    function cold(drive: string, z: number) {
      if (drive === "idleLever" || drive === "coldLever") {
        const { x, y } = drive === "idleLever" ? idlePivot : waxPivot;
        const a =
          drive === "idleLever" ? coldAt(1).idleAngle : coldAt(1).leverAngle;
        for (const geo of batch)
          geo.translate(-x, -y, 0).rotateZ(a).translate(x, y, 0);
      }
      group("acsd", 0.15, 0.06, z);
      tracks.at(-1)!.mesh.userData.drive = drive;
    }
    const cx = waxPivot.x,
      cy = waxPivot.y,
      ix = idlePivot.x,
      iy = idlePivot.y;
    const rodY = cy + coldArm,
      rodZ = 1.014;
    // Sealed mounting flange, coolant housing and two connections.
    sleeve(cast, cx, cy, 0.731, 0.193, 0.074, 0.134, "z");
    rim(seal, cx, cy, 0.66, 0.14, 0.013, "z");
    for (const s of sides) {
      block(cast, cx + s * 0.16, cy, 0.723, 0.168, 0.127, 0.086, 0.036);
      rod(bright, cx + s * 0.209, cy, 0.79, 0.051, 0.065, "z", 6);
      rod(dark, cx + s * 0.209, cy, 0.823, 0.027, 0.005, "z", 6);
    }
    block(cast, -0.247, cy + 0.071, 0.739, 0.368, 0.078, 0.109, 0.022);
    block(cast, -0.145, 0.257, 0.857, 0.151, 0.18, 0.294, 0.036);
    sleeve(steel, -0.182, rodY, rodZ, 0.126, 0.05, 0.239);
    sleeve(bronze, -0.3, rodY, rodZ, 0.098, 0.041, 0.107);
    rim(bright, -0.339, rodY, rodZ, 0.088, 0.009);
    rod(cast, 0.085, rodY, rodZ, 0.151, 0.32);
    for (const x of [-0.056, 0.221]) rim(bright, x, rodY, rodZ, 0.152, 0.011);
    for (const s of sides) {
      sleeve(brass, 0.354, rodY + s * 0.072, rodZ, 0.048, 0.031, 0.227);
      rim(bright, 0.435, rodY + s * 0.072, rodZ, 0.046, 0.007);
    }
    cold("waxBody", 1.43);
    rod(bright, rodRest + 0.109, rodY, rodZ, 0.036, 0.218);
    rod(brass, rodRest + 0.012, rodY, rodZ, 0.057, 0.024);
    cold("waxRod", 1.66);
    rod(steel, cx, cy, 0.867, 0.064, 0.286, "z");
    rod(bright, cx, cy, 1.02, 0.085, 0.055, "z", 6);
    rod(dark, cx, cy, 1.051, 0.044, 0.016, "z");
    block(steel, cx, cy + coldArm / 2, 0.933, 0.081, coldArm, 0.051, 0.017);
    rod(bronze, cx, cy + coldArm, 0.94, toe, 0.219, "z");
    rod(bright, cx, cy + coldArm, 1.053, 0.027, 0.015, "z", 6);
    cold("coldLever", 1.92);
    block(cast, ix, iy, 0.64, 0.32, 0.182, 0.128, 0.031);
    for (const s of sides)
      rod(steel, ix + s * 0.113, iy, 0.708, 0.034, 0.061, "z", 6);
    rod(brass, ix, iy, 0.779, 0.057, 0.188, "z");
    cold("idleBracket", 1.34);
    sleeve(steel, ix, iy, 0.804, 0.082, 0.058, 0.09, "z");
    block(
      steel,
      ix,
      iy + (upperArm - lowerArm) / 2,
      0.804,
      0.065,
      upperArm + lowerArm,
      0.048,
      0.012,
    );
    rod(bright, ix, iy, 0.875, 0.046, 0.032, "z", 6);
    rod(bronze, ix, iy - lowerArm, 0.84, toe, 0.112, "z");
    rod(bright, ix, iy + upperArm, 0.682, 0.032, 0.304, "z");
    rod(bronze, ix, iy + upperArm, stopZ, stopRadius, 0.064, "z");
    rod(steel, ix, iy + upperArm, 0.846, 0.044, 0.041, "z", 6);
    cold("idleLever", 2.23);
    // FU-32, FU-51, FU-52. RH pressure cover and LH spring adjuster
    // are distinct. Retain the shared exploded pump.timer identity.
    function timer(drive: string, dz = 0) {
      group("timer", -0.61, -0.57, 1.31 + dz);
      tracks.at(-1)!.mesh.userData.drive = drive;
    }
    // Split lands expose the radial slot and the transverse journal.
    rod(steel, tx, ty, -0.301, 0.147, 0.372, "z");
    for (const z of [-0.472, -0.386, -0.144]) {
      rod(bright, tx, ty, z, 0.155, 0.028, "z");
      rim(dark, tx, ty, z + 0.019, 0.147, 0.004, "z");
    }
    for (const side of sides)
      sleeve(steel, tx + side * 0.092, ty, 0, 0.124, 0.092, 0.035);
    sleeve(bright, tx, ty, 0.146, 0.151, 0.102, 0.088, "z");
    rod(bronze, tx, ty, 0.116, 0.113, 0.018, "z");
    rim(steel, tx, ty, pistonEnd - 0.01, 0.14, 0.011, "z");
    timer("timerPiston");
    // Cross-drilled sub-piston. Form the through-hole in the actual mesh.
    // The pump model uses non-indexed buffers. Build curved walls
    // on either side of the pin, with a bronze bearing at each end.
    for (const side of sides) {
      rod(bronze, tx + side * 0.091, ty, 0, 0.091, 0.088);
      rim(bright, tx + side * 0.132, ty, 0, 0.084, 0.007);
      rod(steel, tx + side * 0.135, ty, 0, 0.066, 0.009);
    }
    sleeve(bronze, tx, ty, 0, 0.079, 0.044, 0.175, "y");
    timer("timerJournal");
    const timerWire = 0.016;
    const turns = spring(
      bright,
      tx,
      ty,
      (pistonEnd + springSeat) / 2,
      0.115,
      springSeat - pistonEnd - 2 * timerWire,
      timerWire,
      "z",
      6,
    );
    seatWire("z", pistonEnd, springSeat, turns);
    timer("timerSpring", 0.25);
    flex("z", (i) => maxTravel * (1 - turns(i)!));
    for (const z of sides) {
      rim(seal, tx, ty, z * 0.655, 0.193, 0.014, "z");
      if (inspection)
        group("timer", -0.61, -0.57, 1.31, z > 0 ? "lhSeal" : "rhSeal");
      for (const x of [tx - 0.237, tx + 0.237]) {
        rod(steel, x, ty, z * 0.72, 0.083, 0.085, "z");
        rod(bright, x, ty, z * 0.768, 0.06, 0.058, "z", 6);
        rod(dark, x, ty, z * 0.799, 0.028, 0.006, "z", 6);
      }
      if (inspection)
        group("timer", -0.61, -0.57, 1.31, z > 0 ? "lhBolts" : "rhBolts");
      block(steel, tx, ty, z * 0.702, 0.612, 0.34, 0.072, 0.038);
      rod(cast, tx, ty, z * 0.745, 0.169, z > 0 ? 0.126 : 0.066, "z");
      if (z > 0) {
        rod(brass, tx, ty, 0.845, 0.094, 0.078, "z", 6);
        rod(steel, tx, ty, 0.899, 0.059, 0.059, "z");
        rod(dark, tx, ty, 0.929, 0.031, 0.004, "z", 6);
        rod(bronze, tx, ty, 0.652, 0.143, 0.034, "z");
        for (let i = 0; i < 4; i++)
          rim(bright, tx, ty, 0.882 + i * 0.011, 0.059, 0.004, "z");
      }
      timer(z > 0 ? "timerAdjuster" : "timerCover", z > 0 ? 0.52 : -0.34);
    }

    // RM172E FU-3 and FU-58. The fixed spindle passes through the
    // revolving holder and a separate, axially moving sleeve.
    function gov(drive: string) {
      moving("governor", -1.62, drive, 1.01);
    }
    rod(bright, -0.487, shaftY, 0, 0.056, 1.186);
    rod(steel, -1.042, shaftY, 0, 0.126, 0.066, "x", 6);
    sleeve(brass, -0.97, shaftY, 0, 0.123, 0.058, 0.025);
    gov("governorAxis");
    rod(bright, ballX, 0.447, 0, 0.052, 0.414, "z");
    for (const sign of sides)
      rod(steel, ballX, 0.447, 0.218 * sign, 0.067, 0.04, "z", 6);
    gov("linkPivot");
    gear(-0.806, shaftY, true);
    sleeve(dark, -0.631, shaftY, 0, 0.301, 0.057, 0.119);
    rim(bright, -0.578, shaftY, 0, 0.294, 0.012);
    for (let i = 0; i < 4; i++) {
      const a = (i * pi) / 2;
      for (const sign of sides) {
        block(
          steel,
          -0.534,
          hingeRadius,
          sign * 0.083,
          0.142,
          0.095,
          0.034,
          0.009,
        );
      }
      rod(bright, hingeX, hingeRadius, 0, 0.028, 0.219, "z");
      for (const g of batch.slice(-3)) g.rotateX(a).translate(0, shaftY, 0);
    }
    gov("weights");
    for (let i = 0; i < 4; i++) {
      const a = (i * pi) / 2;
      // Each mass has an inner heel that pushes the thrust washer. Keep
      // the four tangential rocker axes fixed relative to the carrier.
      const outline = new T.Shape();
      outline.moveTo(-0.555, 0.206);
      outline.lineTo(-0.516, 0.105);
      outline.lineTo(-0.482, 0.11);
      outline.lineTo(-0.498, 0.185);
      outline.lineTo(-0.282, 0.202);
      outline.lineTo(-0.268, 0.238);
      outline.lineTo(-0.505, 0.296);
      outline.lineTo(-0.555, 0.274);
      outline.closePath();
      add(
        new T.ExtrudeGeometry(outline, {
          depth: 0.106,
          bevelSegments: 3,
          bevelSize: 0.008,
          bevelThickness: 0.008,
        }),
        cast,
        0,
        0,
        -0.053,
      );
      block(steel, -0.385, 0.227, 0, 0.195, 0.054, 0.138, 0.012);
      rod(bright, hingeX + 0.033, 0.113, 0, 0.025, 0.11, "z");
      for (const g of batch) g.rotateX(a).translate(0, shaftY, 0);
      gov("flyweight");
      tracks.at(-1)!.mesh.userData.azimuth = a;
    }
    sleeve(bright, sleeveLeft + 0.015, shaftY, 0, 0.156, 0.061, 0.03);
    sleeve(steel, sleeveLeft + 0.048, shaftY, 0, 0.138, 0.06, 0.036);
    sleeve(
      brass,
      (sleeveLeft + 0.066 + sleeveRight - 0.046) / 2,
      shaftY,
      0,
      0.091,
      0.059,
      sleeveRight - 0.046 - sleeveLeft - 0.066,
    );
    for (const x of [-0.226, -0.19, 0.068])
      rim(bronze, x, shaftY, 0, 0.092, 0.006);
    rod(bright, sleeveRight - 0.023, shaftY, 0, 0.114, 0.046);
    gov("governorSleeve");
    // Pivoting link. A rounded contact follows the sleeve at the top,
    // the ball at the lower end seats in the moving collar.
    const lever = new T.Shape();
    lever.moveTo(0.174, 1.048);
    lever.lineTo(0.176, 0.714);
    lever.lineTo(0.37, 0.43);
    lever.lineTo(0.419, 0.214);
    lever.lineTo(0.475, 0.214);
    lever.lineTo(0.5, 0.473);
    lever.lineTo(0.262, 0.772);
    lever.lineTo(0.245, 1.048);
    lever.closePath();
    const eye = new T.Path();
    eye.absarc(0.302, 0.653, 0.035, 0, tau, true);
    lever.holes.push(eye);
    for (const sign of sides)
      add(
        new T.ExtrudeGeometry(lever, {
          depth: 0.029,
          bevelSegments: 2,
          bevelSize: 0.007,
          bevelThickness: 0.006,
        }),
        steel,
        0,
        0,
        sign * 0.064 - 0.0145,
      );
    rod(cast, 0.211, shaftY, 0, 0.043, 0.157, "z");
    sleeve(brass, ballX, 0.447, 0, 0.081, 0.054, 0.199, "z");
    rod(steel, ballX, 0.248, 0, 0.042, 0.147, "z");
    rod(bright, ballX, 0.207, 0, 0.025, 0.097, "y");
    add(new T.SphereGeometry(0.037, 20, 12), brass, ballX, ballY, 0);
    rod(bright, 0.205, springY, 0.094, 0.036, 0.545, "z");
    rod(brass, 0.205, springY, springZ + 0.035, 0.051, 0.021, "z");
    gov("governorLink");
    // The adjusting lever turns a vertical spindle. Its lower arm pulls
    // the spring seat. The exterior hardware used to be part of the cover.
    rod(brass, -0.729, 1.302, 0, 0.069, 0.579, "y");
    rod(steel, -0.729, 1.581, 0, 0.09, 0.046, "y", 6);
    rod(bright, -0.729, 1.612, 0, 0.048, 0.021, "y");
    block(steel, -0.729, 1.557, 0.304, 0.171, 0.058, 0.81);
    rod(bright, -0.729, 1.614, 0.63, 0.055, 0.118, "y");
    block(steel, -0.729, springY, 0.165, 0.087, 0.046, 0.41, 0.015);
    rod(bright, -0.729, springY, springZ, 0.035, 0.118, "y");
    gov("adjustingLever");
    // FU-31 and FU-61 show a tension spring, damper spring and seat.
    const speedTurns = spring(
      steel,
      -0.334,
      springY,
      springZ,
      0.049,
      0.63,
      0.011,
      "x",
      19,
    );
    sleeve(bright, -0.729, springY, springZ, 0.054, 0.035, 0.034, "y");
    rod(bright, -0.673, springY, springZ, 0.015, 0.092);
    rod(steel, -0.649, springY, springZ, 0.059, 0.019);
    rod(bright, -0.018, springY, springZ, 0.061, 0.022);
    rod(bright, 0.088, springY, springZ, 0.016, 0.185);
    spring(bronze, 0.075, springY, springZ, 0.037, 0.139, 0.009, "x", 5);
    rod(brass, 0.145, springY, springZ, 0.049, 0.02);
    sleeve(bright, 0.205, springY, springZ, 0.054, 0.036, 0.036, "z");
    gov("speedSpring");
    flex("x", (i, x) => speedStretch * (speedTurns(i) ?? (x < -0.3 ? 0 : 1)));

    block(seal, -0.119, 1.116, 0, 1.955, 0.033, 1.144, 0.014);
    block(cast, -0.119, 1.19, 0, 1.966, 0.139, 1.178, 0.06);
    // Cover lands, inlet/return connections, spring and control linkage.
    for (const s of sides) {
      for (const x of [-0.939, 0.693]) {
        rod(cast, x, 1.253, s * 0.452, 0.13, 0.206, "y");
        rod(steel, x, 1.36, s * 0.452, 0.092, 0.033, "y");
        rim(bright, x, 1.376, s * 0.452, 0.075, 0.011, "y");
      }
      line(
        cast,
        0.036,
        [-0.793, 1.229, 0.511 * s],
        [-0.537, 1.349, 0.503 * s],
        [0.192, 1.396, 0.437 * s],
        [0.654, 1.224, 0.512 * s],
      );
      rod(cast, -0.368, 1.37, s * 0.492, 0.101, 0.247, "z");
      rod(steel, -0.368, 1.37, s * 0.618, 0.074, 0.133, "z");
      rod(bright, -0.368, 1.37, s * 0.697, 0.111, 0.089, "z", 6);
      rim(dark, -0.368, 1.37, s * 0.742, 0.076, 0.015, "z");
    }
    block(steel, -0.368, 1.491, 0.756, 0.117, 0.322, 0.054, 0.023);
    rod(bright, -0.368, 1.623, 0.764, 0.049, 0.108, "z");
    line(
      dark,
      0.024,
      [-0.368, 1.623, 0.804],
      [-0.487, 1.662, 0.798],
      [-0.749, 1.627, 0.707],
    );
    spring(dark, -0.729, 1.449, 0, 0.141, 0.158, 0.012, "y", 5);
    sleeve(steel, 0.654, 1.435, -0.38, 0.104, 0.057, 0.184, "y");
    rod(bright, 0.654, 1.561, -0.38, 0.092, 0.087, "y", 6);
    line(
      steel,
      0.03,
      [0.679, 1.47, -0.38],
      [0.887, 1.47, -0.398],
      [0.997, 1.375, -0.415],
      [1.359, 1.344, -0.458],
    );
    sleeve(bright, 1.357, 1.344, -0.458, 0.046, 0.027, 0.113);
    rim(steel, 1.393, 1.344, -0.458, 0.046, 0.008);
    block(cast, -0.119, 1.275, 0, 1.876, 0.13, 1.073, 0.065);
    block(steel, 0.09, 1.396, 0, 1.212, 0.191, 1.035, 0.073);
    rod(green, 0.09, 1.543, 0, 0.543, 0.169, "y");
    rod(dark, 0.09, 1.638, 0, 0.476, 0.05, "y");
    for (const x of [-0.939, 0.693])
      for (const z of sides)
        rod(bright, x, 1.346, 0.45 * z, 0.056, 0.13, "y", 6);
    sleeve(brass, -0.729, 1.395, 0, 0.112, 0.071, 0.19, "y");
    group("boost", -1.62, 1.342, 0, "boostBody");
    // 1HD-T compensator: FU-30 / 38–39 / 65–67. Keep each element
    // selectable as part of pump.boost in the full exploded drawing.
    function boost(drive: string, travel: number) {
      moving("boost", -1.62, drive, travel);
    }
    const resting = compensatorAt(0);
    // Guide, shim, spring and separately supported diaphragm hub.
    sleeve(brass, bx, 1.582, 0, 0.126, 0.09, 0.106, "y");
    sleeve(steel, bx, 1.608, 0, 0.204, 0.125, 0.037, "y");
    sleeve(bronze, bx, baseY - 0.009, 0, 0.207, 0.096, 0.018, "y");
    rim(bright, bx, 1.617, 0, 0.202, 0.009, "y");
    boost("bushing", 1.59);
    const wire = 0.014;
    const boostTurns = spring(
      bright,
      bx,
      (baseY + diaphragmY - 0.047) / 2,
      0,
      0.153,
      diaphragmY - 0.047 - baseY - 2 * wire,
      wire,
      "y",
      4.5,
    );
    boost("boostSpring", 1.94);
    flex("y", (i) => -drop * boostTurns(i)!);
    // Varying push-rod section bears on the transverse connecting pin.
    const contour = [
      [0.001, 1.335],
      [0.066, 1.335],
      [resting.radius, 1.355],
      ...Array.from({ length: 33 }, (_, i) => [
        compensatorAt(i / 32).radius,
        pinY + (drop * i) / 32,
      ]),
      [0.055, diaphragmY - 0.026],
      [0.001, diaphragmY - 0.026],
    ];
    add(
      new T.LatheGeometry(
        contour.map(([x, y]) => new T.Vector2(x, y)),
        56,
      ),
      steel,
      bx,
      0,
      0,
    );
    rod(brass, bx, diaphragmY - 0.031, 0, 0.206, 0.032, "y");
    rod(bright, bx, diaphragmY + 0.013, 0, 0.208, 0.026, "y");
    rod(steel, bx, diaphragmY + 0.038, 0, 0.071, 0.027, "y", 6);
    boost("boostRod", 2.29);
    const fold = Array.from({ length: 35 }, (_, i) => {
      const t = i / 34;
      return [0.18 + 0.282 * t, 0.016 * Math.sin(2 * pi * t) - 0.009 * t];
    });
    const skin = [
      ...fold,
      ...[...fold].reverse().map(([x, y]) => [x, y - 0.017]),
      fold[0],
    ];
    add(
      new T.LatheGeometry(
        skin.map(([x, y]) => new T.Vector2(x, y)),
        76,
      ),
      seal,
      bx,
      diaphragmY,
      0,
    );
    rim(dark, bx, diaphragmY - 0.015, 0, 0.457, 0.014, "y");
    boost("membrane", 2.29);
    // Only the flexible web follows the hub. The perimeter is clamped.
    flex(
      "y",
      (_, x, y, z) =>
        -drop *
        (1 - T.MathUtils.smoothstep(Math.hypot(x - bx, z), 0.209, 0.438)),
    );
    rod(bright, resting.pin + pinLength / 2, pinY, 0, 0.019, pinLength);
    rod(brass, resting.pin + 0.008, pinY, 0, 0.036, 0.016);
    boost("boostPin", 1.405);
    // The small control spring bears on the pivoting lever from the left.
    const springLeft = -0.479,
      springRight = noseX - 0.032;
    const leverTurns = spring(
      steel,
      (springLeft + springRight) / 2,
      pinY,
      0,
      0.045,
      springRight - springLeft - 0.018,
      0.009,
      "x",
      7,
    );
    boost("leverSpring", 1.397);
    flex("x", (i) => (compensatorAt(1).pin - resting.pin) * leverTurns(i)!);
    rod(dark, -0.53, pinY, 0, 0.079, 0.102, "x", 6);
    rim(brass, -0.486, pinY, 0, 0.078, 0.009);
    boost("plug", 1.393);
    rod(bright, boostPivot.x, boostPivot.y, 0, 0.034, 0.398, "z");
    for (const sign of sides)
      rod(
        steel,
        boostPivot.x,
        boostPivot.y,
        sign * 0.207,
        0.053,
        0.037,
        "z",
        6,
      );
    boost("boostPivot", 1.37);
    rod(brass, noseX, pinY, 0, 0.032, 0.074, "z");
    sleeve(steel, boostPivot.x, boostPivot.y, 0, 0.074, 0.035, 0.319, "z");
    block(steel, -0.149, 1.354, 0, 0.046, 0.175, 0.046, 0.01);
    const finger = new T.Shape();
    finger.moveTo(-0.155, 1.304);
    finger.lineTo(-0.162, 1.249);
    finger.lineTo(0.096, 1.035);
    finger.lineTo(0.105, 0.939);
    finger.lineTo(shoeX - 0.006, 0.939);
    finger.lineTo(shoeX - 0.006, 1.089);
    finger.lineTo(-0.11, 1.302);
    finger.closePath();
    add(
      new T.ExtrudeGeometry(finger, {
        depth: 0.037,
        bevelThickness: 0.006,
        bevelSize: 0.006,
        bevelSegments: 2,
      }),
      steel,
      0,
      0,
      contactZ - 0.0185,
    );
    boost("boostLever", 1.36);

    // Enclose the diaphragm spring in the assembled cover.
    sleeve(cast, 0.09, 1.832, 0, 0.465, 0.431, 0.358, "y");
    rim(green, 0.09, 1.657, 0, 0.461, 0.025, "y");
    boost("boostCup", 1.67);
    for (const sign of sides)
      for (const side of sides) {
        rod(
          steel,
          0.09 + 0.362 * sign,
          2.079,
          0.362 * side,
          0.054,
          0.102,
          "y",
          6,
        );
      }
    if (inspection) group("boost", -1.62, 2.93, 0, "capScrews");
    sleeve(green, 0.09, 2.051, 0, 0.55, 0.421, 0.119, "y");
    rim(bright, 0.09, 2.059, 0, 0.545, 0.024, "y");
    add(
      new T.SphereGeometry(0.501, 40, 18, 0, tau, 0, pi / 2).scale(1, 0.367, 1),
      cast,
      0.09,
      2.106,
      0,
    );
    rim(steel, 0.09, 2.109, 0, 0.51, 0.014, "y");
    sleeve(bright, 0.09, 2.279, 0, 0.133, 0.085, 0.031, "y");
    rod(steel, 0.09, 2.306, 0, 0.11, 0.117, "y", 6);
    sleeve(bright, 0.359, 2.331, 0, 0.049, 0.029, 0.087);
    rim(steel, 0.387, 2.331, 0, 0.049, 0.008);
    rod(steel, 0.226, 2.331, 0, 0.042, 0.26);
    boost("cap", 2.93);

    rod(brass, 1.222, 0.757, 0, 0.123, 0.253, "y");
    rod(steel, 1.222, 0.863, 0, 0.186, 0.142, "y", 6);
    rod(dark, 1.222, 1.067, 0, 0.151, 0.294, "y");
    rim(bright, 1.222, 1.186, 0, 0.147, 0.022, "y");
    rod(brass, 1.222, 1.271, 0, 0.049, 0.166, "y");
    rod(bright, 1.222, 1.291, 0, 0.075, 0.059, "y", 6);
    group("solenoid", 2.52, 1.228, 0, "coil");
    rod(steel, 1.222, 0.61, 0, 0.076, 0.161, "y");
    if (inspection) group("solenoid", 2.52, 0.623, 0, "shutoff");
    spring(bright, 1.222, 0.738, 0, 0.057, 0.179, 0.013, "y", 5);
    group("solenoid", 2.52, 0.623, 0, "shutSpring");
  }
  const lineMaterial = new T.LineDashedMaterial({
    color: 0x64857e,
    dashSize: 0.074,
    gapSize: 0.064,
    transparent: true,
    opacity: 0.66,
  });
  const lines = new T.LineSegments(new T.BufferGeometry(), lineMaterial);
  root.add(lines);
  const axis = new T.BufferAttribute(new Float32Array(24), 3);
  lines.geometry.setAttribute("position", axis);
  lines.frustumCulled = false;
  function update(
    solo: boolean,
    amount: number,
    selected: boolean,
    active: PumpId | null,
    focus: PumpId | null,
    visualStation = 0,
  ) {
    root.scale.setScalar(solo ? 1 : 0.122);
    if (solo) root.position.set(0, 0, 0);
    else
      root.position.set(
        -1.57 - 0.45 * amount,
        0.865 + 0.7 * amount,
        0.402 + 1.22 * amount,
      );
    for (const { mesh, id, travel } of tracks) {
      mesh.position.copy(travel).multiplyScalar(solo ? amount : 0);
      mesh.visible = !focus || focus === id;
      mesh.material.emissive.setHex(
        solo
          ? !focus && active === id && (!visualStation || id !== "delivery" || mesh.userData.visualStation === visualStation)
            ? 0xb53f04
            : 0
          : selected
            ? 0xdb590e
            : 0,
      );
    }
    lines.visible = solo && !focus && amount > 0.12;
    if (lines.visible) {
      const t = amount;
      axis.setXYZ(0, -1.44 - 5.62 * t, 0, 0).setXYZ(1, 1.75 + 2.52 * t, 0, 0);
      axis
        .setXYZ(2, 1.222 + 2.52 * t, 0.735, 0)
        .setXYZ(3, 1.222 + 2.52 * t, 0.738 + 1.23 * t, 0);
      axis
        .setXYZ(4, 0.09 - 1.62 * t, 1.29 + 1.34 * t, 0)
        .setXYZ(5, 0.09 - 1.62 * t, 2.08 + 2.59 * t, 0);
      axis
        .setXYZ(6, tx - 0.61 * t, -0.67, 0)
        .setXYZ(7, tx - 0.61 * t, -0.839 - 0.57 * t, 1.31 * t);
      axis.needsUpdate = true;
      lines.computeLineDistances();
    }
  }
  return {
    root,
    tracks,
    update,
    dispose() {
      for (const { mesh } of tracks) {
        mesh.material.dispose();
        mesh.geometry.dispose();
      }
      lines.geometry.dispose();
      lineMaterial.dispose();
    },
  };
}
