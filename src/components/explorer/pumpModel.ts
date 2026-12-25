import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { outlets, type PumpId } from "./pumpParts";

// RM172E FU-30..32, 41..45 and 49..58. Local +X runs from drive to head.
// Unitless. Motions group mating parts for visibility, not service sequence.

const pi = Math.PI,
  tau = 2 * pi;
const cast = 0x8c9e9d,
  bright = 0xd6dfdc,
  steel = 0x586f78,
  dark = 0x273e46,
  seal = 0x14272d,
  brass = 0xd7a456,
  bronze = 0xa36c33,
  green = 0x34645f;
const sides = [-1, 1];

export function makePump() {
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
    batch.push(geo);
  }
  function group(id: PumpId, x: number, y = 0, z = 0) {
    const geometry = mergeGeometries(batch);
    for (const g of batch) g.dispose();
    batch = [];
    const mesh = new T.Mesh(
      geometry,
      new T.MeshStandardMaterial({
        vertexColors: true,
        metalness: 0.31,
        roughness: 0.52,
      }),
    );
    mesh.name = id;
    root.add(mesh);
    tracks.push({ mesh, id, travel: new T.Vector3(x, y, z) });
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
    const positions: number[] = [];
    const count = cam ? 96 : 48;
    for (let i = 0; i <= count; i++) {
      const a = (tau * i) / count;
      const lift = cam ? 0.035 * (1 + Math.cos(6 * a)) : 0;
      for (const [dx, r] of [
        [-width / 2 - lift, outer],
        [width / 2, outer],
        [width / 2, inner],
        [-width / 2 - lift, inner],
      ]) {
        positions.push(x + dx, r * Math.cos(a), r * Math.sin(a));
      }
    }
    const idx: number[] = [];
    for (let i = 0; i < count; i++)
      for (let j = 0; j < 4; j++) {
        const a = i * 4 + j,
          b = i * 4 + ((j + 1) % 4);
        idx.push(a, a + 4, b, b, a + 4, b + 4);
      }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    const flat = g.setIndex(idx).toNonIndexed();
    flat.computeVertexNormals();
    add(flat, c, 0, 0, 0);
    g.dispose();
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
    add(g, c, x, y, z);
  }
  function gear(x: number, y: number, r: number, n: number) {
    rod(steel, x, y, 0, r, 0.19);
    rod(bright, x + 0.098, y, 0, r * 0.86, 0.022);
    rod(dark, x + 0.115, y, 0, r * 0.55, 0.023);
    for (let i = 0; i < n; i++) {
      const a = (tau * i) / n;
      block(
        cast,
        x,
        y + r * Math.cos(a),
        r * Math.sin(a),
        0.18,
        0.077,
        (pi * r) / n,
        0.008,
        a,
      );
    }
  }
  const bolts = (x: number, r: number) => {
    for (const y of sides)
      for (const z of sides) {
        rod(bright, x, r * y, r * z, 0.072, 0.07, "x", 6);
        rod(seal, x + 0.036, r * y, r * z, 0.038, 0.009, "x", 6);
      }
  };

  // Casting, front flange, open governor well and transverse timer bore.
  ring(cast, -0.26, 0.68, 0.59, 2.18);
  ring(steel, -1.42, 0.46, 0.15, 0.24);
  ring(bright, -1.57, 0.37, 0.16, 0.08);
  ring(seal, -1.61, 0.27, 0.14, 0.04);
  ring(cast, -1.32, 0.73, 0.22, 0.14);
  ring(bright, 0.81, 0.72, 0.59, 0.09);
  ring(dark, 0.865, 0.68, 0.585, 0.022);
  for (const sign of sides) {
    block(cast, -1.32, 0.03, 0.725 * sign, 0.14, 0.38, 0.36, 0.064);
    rod(dark, -1.32, 0.03, 0.786 * sign, 0.085, 0.155);
    block(cast, -0.12, 0.62, 0.48 * sign, 1.79, 0.83, 0.16, 0.055);
    block(bright, -0.12, 1.045, 0.48 * sign, 1.96, 0.12, 0.22);
    block(cast, -0.12, -0.18, 0.63 * sign, 1.77, 0.15, 0.095);
    for (const x of [-0.94, 0.7])
      rod(dark, x, 1.11, 0.48 * sign, 0.055, 0.013, "y");
    block(cast, 0.75, 0.515 * sign, 0, 0.2, 0.27, 1.3);
    rod(cast, -0.385, -0.83, sign * 0.555, 0.241, 0.19, "z");
    rod(dark, -0.385, -0.83, sign * 0.66, 0.173, 0.03, "z");
  }
  for (const x of [-0.948, 0.707]) block(cast, x, 0.745, 0, 0.14, 0.61, 0.86);
  rod(cast, -0.385, -0.818, 0, 0.225, 1.1, "z");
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
  group("body", -5.62);

  // Shaft with key, governor gear and coupling dogs.
  rod(steel, -1.373, 0, 0, 0.132, 1.75);
  rod(bright, -2.18, 0, 0, 0.094, 0.36);
  for (let i = 0; i < 8; i++) rod(steel, -2.34 + 0.019 * i, 0, 0, 0.106, 0.009);
  block(brass, -1.91, 0.126, 0, 0.274, 0.068, 0.071, 0.009);
  for (const x of [-1.58, -1.25, -0.96, -0.58])
    rod(bright, x, 0, 0, 0.159, 0.069);
  gear(-0.806, 0, 0.386, 23);
  for (const y of sides) block(steel, -0.482, y * 0.124, 0, 0.206, 0.127, 0.19);
  group("shaft", -1.62);

  // Eccentric liner and four blades in the rotor, FU-49.
  ring(steel, -1.106, 0.492, 0.414, 0.202);
  batch[0].translate(0, 0.039, 0);
  ring(brass, -1.106, 0.348, 0.165, 0.178);
  for (let i = 0; i < 4; i++) {
    const a = (i * pi) / 2;
    const extension = 0.414 + 0.039 * Math.cos(a);
    const mid = (extension + 0.196) / 2;
    block(
      dark,
      -1.1,
      mid * Math.cos(a),
      mid * Math.sin(a),
      0.198,
      extension - 0.196,
      0.056,
      0.005,
      a,
    );
  }
  group("feed", -2.43);
  ring(bright, -0.975, 0.48, 0.177, 0.065);
  for (const z of sides) rod(dark, -0.934, 0, z * 0.377, 0.046, 0.04, "x", 6);
  group("feed", -2.086);

  ring(steel, -0.439, 0.565, 0.314, 0.16);
  rim(bright, -0.52, 0, 0, 0.498, 0.034);
  // Two opposed pairs on 60-degree cam stations, FU-51.
  for (const a of [0, pi / 3, pi, (4 * pi) / 3]) {
    const y = Math.cos(a),
      z = Math.sin(a);
    add(
      new T.CylinderGeometry(0.105, 0.105, 0.223, 28).rotateX(a),
      bright,
      -0.315,
      y * 0.427,
      z * 0.427,
    );
    for (const d of [0.298, 0.558])
      add(
        new T.CylinderGeometry(0.112, 0.112, 0.025, 24).rotateX(a),
        bronze,
        -0.315,
        y * d,
        z * d,
      );
  }
  rod(brass, -0.416, -0.667, 0, 0.049, 0.362, "y");
  group("rollers", -0.61);

  for (const a of [0, pi / 2])
    block(bronze, -0.266, 0, 0, 0.093, 0.548, 0.133, 0.018, a);
  ring(steel, -0.108, 0.552, 0.125, 0.128, true);
  rim(bright, -0.043, 0, 0, 0.487, 0.029);
  rod(brass, -0.028, 0, 0, 0.237, 0.071);
  rod(bright, 0.018, 0.148, 0, 0.033, 0.101);
  group("cam", 0.39);

  rod(bright, 0.689, 0, 0, 0.086, 1.265);
  rod(steel, 0.069, 0, 0, 0.201, 0.119);
  block(cast, 0.153, 0, 0, 0.072, 0.336, 0.976, 0.035);
  for (const x of [0.226, 0.299, 0.872, 1.138])
    rod(steel, x, 0, 0, 0.096, 0.03);
  rod(brass, 0.49, 0, 0, 0.166, 0.224);
  rim(bronze, 0.39, 0, 0, 0.166, 0.014);
  rod(dark, 0.446, 0.161, 0, 0.039, 0.02, "y");
  for (const z of sides) {
    rod(bright, 0.626, 0, 0.356 * z, 0.046, 0.418);
    for (const x of [0.199, 0.792]) rod(steel, x, 0, 0.356 * z, 0.145, 0.056);
    spring(steel, 0.49, 0, 0.356 * z, 0.112, 0.53, 0.025);
  }
  group("plunger", 1.3);

  block(steel, 1.202, 0, 0, 0.687, 1.326, 1.32, 0.104);
  rod(cast, 0.856, 0, 0, 0.578, 0.16);
  rim(seal, 0.865, 0, 0, 0.571, 0.038);
  block(cast, 1.21, 0.624, 0, 0.56, 0.232, 0.71, 0.049);
  rod(seal, 1.222, 0.738, 0, 0.163, 0.027, "y");
  block(cast, 1.215, 0.005, 0, 0.676, 1.225, 1.254, 0.098);
  bolts(1.567, 0.515);
  for (const { y, z } of outlets) {
    rod(bright, 1.556, y, z, 0.146, 0.035);
    rod(seal, 1.577, y, z, 0.099, 0.017);
  }
  // Central head plug and plug bolt, retained separately from the six ports.
  rod(dark, 1.584, 0, 0, 0.267, 0.116);
  rod(bright, 1.649, 0, 0, 0.234, 0.107, "x", 6);
  rod(steel, 1.716, 0, 0, 0.138, 0.038);
  rod(brass, 1.761, 0, 0, 0.099, 0.059, "x", 6);
  group("head", 2.52);

  for (const { y, z } of outlets) {
    rod(bronze, 1.602, y, z, 0.117, 0.044);
    rod(bright, 1.65, y, z, 0.074, 0.086);
    rod(steel, 1.711, y, z, 0.046, 0.092);
    spring(dark, 1.814, y, z, 0.059, 0.189, 0.013, "x", 5);
    rod(bright, 1.925, y, z, 0.072, 0.029);
  }
  group("delivery", 3.33);
  for (const { y, z } of outlets) {
    rod(brass, 1.731, y, z, 0.116, 0.289);
    rod(bright, 1.704, y, z, 0.14, 0.112, "x", 6);
    rod(steel, 1.926, y, z, 0.091, 0.202);
    for (let i = 0; i < 6; i++)
      rod(bright, 1.915 + i * 0.023, y, z, 0.103, 0.013);
    rod(brass, 2.066, y, z, 0.084, 0.072);
    rod(seal, 2.104, y, z, 0.049, 0.009);
  }
  group("delivery", 4.48);

  rod(cast, -0.399, -0.839, -0.163, 0.15, 0.736, "z");
  for (const z of [-0.497, -0.319, 0.052, 0.18])
    rim(steel, -0.399, -0.839, z, 0.153, 0.02, "z");
  rod(dark, -0.399, -0.69, 0, 0.07, 0.035, "y");
  spring(steel, -0.399, -0.839, 0.409, 0.116, 0.36, 0.023, "z");
  for (const z of sides) {
    block(steel, -0.399, -0.839, z * 0.694, 0.566, 0.34, 0.084, 0.04);
    rod(cast, -0.399, -0.839, z * 0.764, 0.179, 0.126, "z");
    rod(brass, -0.399, -0.839, z * 0.844, 0.093, 0.072, "z", 6);
  }
  group("timer", -0.61, -0.57, 1.31);

  // Governor gear meshes with the shaft gear. Sleeve drives the metering link.
  rod(bright, -0.432, 0.753, 0, 0.069, 1.271);
  gear(-0.806, 0.753, 0.312, 18);
  rod(dark, -0.631, 0.753, 0, 0.312, 0.119);
  for (let i = 0; i < 4; i++) {
    const a = (i * pi) / 2;
    block(
      cast,
      -0.462,
      0.753 + 0.209 * Math.cos(a),
      0.209 * Math.sin(a),
      0.253,
      0.144,
      0.161,
      0.027,
      a,
    );
  }
  rod(brass, -0.16, 0.753, 0, 0.128, 0.458);
  rod(bright, -0.315, 0.753, 0, 0.212, 0.055);
  rod(steel, 0.081, 0.753, 0, 0.167, 0.068);
  block(dark, 0.242, 0.691, 0, 0.118, 0.65, 0.26);
  block(steel, 0.348, 0.371, 0, 0.326, 0.117, 0.159);
  rod(brass, 0.446, 0.236, 0, 0.04, 0.201, "y");
  rod(bright, 0.248, 0.569, 0, 0.083, 0.465, "z");
  group("governor", -1.62, 1.01);

  block(green, -0.119, 1.179, 0, 1.962, 0.167, 1.178, 0.076);
  block(cast, -0.119, 1.275, 0, 1.876, 0.13, 1.073, 0.065);
  block(steel, 0.09, 1.396, 0, 1.212, 0.191, 1.035, 0.073);
  rod(green, 0.09, 1.543, 0, 0.543, 0.169, "y");
  rod(dark, 0.09, 1.638, 0, 0.476, 0.05, "y");
  for (const x of [-0.939, 0.693])
    for (const z of sides) rod(bright, x, 1.346, 0.45 * z, 0.056, 0.13, "y", 6);
  rod(brass, -0.729, 1.447, 0, 0.116, 0.239, "y");
  block(steel, -0.729, 1.557, 0.304, 0.171, 0.058, 0.81);
  rod(bright, -0.729, 1.614, 0.63, 0.055, 0.118, "y");
  group("boost", -1.62, 1.342);
  rod(brass, 0.09, 1.595, 0, 0.059, 0.773, "y");
  spring(bright, 0.09, 1.76, 0, 0.189, 0.312, 0.026, "y", 5);
  rod(seal, 0.09, 1.939, 0, 0.449, 0.064, "y");
  rod(brass, 0.09, 1.981, 0, 0.246, 0.052, "y");
  group("boost", -1.62, 1.875);
  // Enclose the diaphragm spring in the assembled cover.
  rod(cast, 0.09, 1.832, 0, 0.465, 0.358, "y");
  rim(green, 0.09, 1.657, 0, 0.461, 0.025, "y");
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
  rod(green, 0.09, 2.051, 0, 0.55, 0.119, "y");
  rim(bright, 0.09, 2.059, 0, 0.545, 0.024, "y");
  add(
    new T.SphereGeometry(0.501, 40, 18, 0, tau, 0, pi / 2).scale(1, 0.367, 1),
    cast,
    0.09,
    2.106,
    0,
  );
  rod(brass, 0.09, 2.292, 0, 0.11, 0.149, "y", 6);
  rod(steel, 0.226, 2.331, 0, 0.042, 0.26);
  group("boost", -1.62, 2.59);

  rod(brass, 1.222, 0.757, 0, 0.123, 0.253, "y");
  rod(steel, 1.222, 0.863, 0, 0.186, 0.142, "y", 6);
  rod(dark, 1.222, 1.067, 0, 0.151, 0.294, "y");
  rim(bright, 1.222, 1.186, 0, 0.147, 0.022, "y");
  rod(brass, 1.222, 1.271, 0, 0.049, 0.166, "y");
  rod(bright, 1.222, 1.291, 0, 0.075, 0.059, "y", 6);
  group("solenoid", 2.52, 1.228);
  rod(steel, 1.222, 0.61, 0, 0.076, 0.161, "y");
  spring(bright, 1.222, 0.738, 0, 0.057, 0.179, 0.013, "y", 5);
  group("solenoid", 2.52, 0.623);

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
          ? !focus && active === id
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
        .setXYZ(6, -0.4 - 0.61 * t, -0.67, 0)
        .setXYZ(7, -0.4 - 0.61 * t, -0.839 - 0.57 * t, 1.31 * t);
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
