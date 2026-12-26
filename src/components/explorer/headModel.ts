import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { applyFinish, finishes, hardware } from "./surfaces";
import type { Track } from "./model";

// RM172E EM-19/20, 54, 59–61, 74. X follows the single cam from the
// belt end. Group by station so isolating a pair never renumbers a valve.
const palette = {
  casting: 0xbdbab0,
  polished: 0xe6e4da,
  steel: 0x919ba1,
  oxide: 0x39434a,
  brass: 0xc19653,
  copper: 0xae6435,
  seal: 0x292b28,
  coating: 0x295a56,
};
type Finish = keyof typeof palette;
type Point = [number, number];
const tau = Math.PI * 2;
export function makeHead(): Track[] {
  const tracks: Track[] = [];
  let pieces: T.BufferGeometry[] = [];
  const put = (
    g: T.BufferGeometry,
    finish: Finish,
    x: number,
    y: number,
    z = 0,
  ) => {
    const geo = g.index ? g.toNonIndexed() : g;
    if (geo !== g) g.dispose();
    geo.deleteAttribute("uv");
    geo.translate(x, y, z);
    const count = geo.attributes.position.count;
    const color = new T.Color(palette[finish]),
      rgb = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) color.toArray(rgb, i * 3);
    geo.setAttribute("color", new T.BufferAttribute(rgb, 3));
    applyFinish(geo, finishes[finish]);
    pieces.push(geo);
  };
  function group(name: string, dy = 0, dx = 0, dz = 0, station = 0) {
    const g = mergeGeometries(pieces);
    pieces.forEach((p) => p.dispose());
    pieces = [];
    g.computeBoundingBox();
    const mesh = new T.Mesh(g, hardware(true));
    mesh.name = name;
    mesh.userData.assembly = "valvetrain";
    mesh.userData.station = station;
    tracks.push({ mesh, view: "detail", travel: new T.Vector3(dx, dy, dz) });
  }
  function box(
    m: Finish,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0.012,
  ) {
    put(new RoundedBoxGeometry(w, h, d, 1, r), m, x, y, z);
  }
  function turn(
    m: Finish,
    x: number,
    y: number,
    profile: Point[],
    axis = "y",
    z = 0,
    segments = 36,
    start = 0,
    sweep = tau,
  ) {
    const points = [...profile, profile[0]].map(
      ([r, h]) => new T.Vector2(r, h),
    );
    const g = new T.LatheGeometry(points, segments, start, sweep);
    if (axis === "x") g.rotateZ(-Math.PI / 2);
    if (axis === "z") g.rotateX(Math.PI / 2);
    put(g, m, x, y, z);
  }
  function sleeve(
    m: Finish,
    x: number,
    y: number,
    r: number,
    b: number,
    w: number,
    axis = "y",
    z = 0,
    n = 30,
  ) {
    const h = w / 2,
      k = Math.min(w * 0.105, (r - b) * 0.14, 0.009);
    turn(
      m,
      x,
      y,
      [
        [b, -h],
        [r - k, -h],
        [r, -h + k],
        [r, h - k],
        [r - k, h],
        [b, h],
      ],
      axis,
      z,
      n,
    );
  }
  function disc(
    m: Finish,
    x: number,
    y: number,
    r: number,
    w: number,
    z = 0,
    n = 20,
  ) {
    put(new T.CylinderGeometry(r, r, w, n), m, x, y, z);
  }
  function path(m: Finish, r: number, points: T.Vector3[], n: number) {
    put(
      new T.TubeGeometry(new T.CatmullRomCurve3(points), n, r, 9, false),
      m,
      0,
      0,
    );
  }
  const cylinders = Array.from({ length: 6 }, (_, i) => (i - 2.5) * 1.12);
  const stations = cylinders.flatMap((x) => [x - 0.253, x + 0.253]);
  const boltX = Array.from({ length: 13 }, (_, i) => (i - 6) * 0.56);
  const sides = [-1, 1];
  function deck(gasket: boolean) {
    const shape = new T.Shape();
    shape.moveTo(-3.54, -1.014);
    shape.lineTo(3.48, -1.014);
    shape.quadraticCurveTo(3.6, -1.014, 3.6, -0.86);
    shape.lineTo(3.6, 0.851);
    shape.lineTo(3.45, 1.014);
    shape.lineTo(-3.45, 1.014);
    shape.lineTo(-3.59, 0.868);
    shape.lineTo(-3.59, -0.913);
    shape.closePath();
    function hole(x: number, z: number, r: number) {
      const p = new T.Path();
      p.absarc(x, z, r, 0, tau, true);
      shape.holes.push(p);
    }
    if (gasket) for (const x of cylinders) hole(x, 0, 0.49);
    else for (const x of stations) hole(x, 0, 0.09);
    for (const s of sides) {
      for (const x of boltX) hole(x, 0.809 * s, 0.059);
      for (const x of cylinders) {
        hole(x, 0.637 * s, 0.053);
        hole(x + 0.206, 0.676 * s, 0.034);
      }
    }
    put(
      new T.ExtrudeGeometry(shape, {
        depth: gasket ? 0.027 : 0.662,
        curveSegments: 10,
        bevelEnabled: false,
      }).rotateX(-Math.PI / 2),
      gasket ? "oxide" : "casting",
      0,
      gasket ? -0.029 : 0,
    );
  }
  deck(true);
  for (const x of cylinders)
    sleeve("steel", x, -0.015, 0.522, 0.49, 0.034, "y", 0, 54);
  group("gasket", -2.24, 0, 0.364);
  deck(false);
  for (const side of sides) {
    for (const y of [0.036, 0.598])
      box("steel", 0, y, side * 1.01, 6.904, 0.052, 0.064, 0.011);
    for (const x of cylinders) {
      box("casting", x, 0.33, side * 1.013, 0.756, 0.46, 0.143, 0.051);
      sleeve("steel", x, 0.341, 0.218, 0.155, 0.076, "z", side * 1.107);
      sleeve("oxide", x, 0.341, 0.155, 0, 0.015, "z", side * 1.087);
      for (const sign of sides) {
        sleeve(
          "steel",
          x + sign * 0.284,
          0.345,
          0.061,
          0.027,
          0.052,
          "z",
          side * 1.097,
          16,
        );
        sleeve(
          "oxide",
          x + sign * 0.284,
          0.345,
          0.028,
          0,
          0.108,
          "z",
          side * 1.145,
          12,
        );
      }
      box("casting", x - 0.478, 0.329, side * 1.01, 0.064, 0.57, 0.094, 0.023);
    }
  }
  for (const x of stations) {
    sleeve("steel", x, 0.025, 0.216, 0.087, 0.055);
    sleeve("casting", x, 0.675, 0.203, 0.091, 0.042);
  }
  // End saddles and narrow webs between lifter bores support the seven caps.
  const journals = Array.from({ length: 7 }, (_, i) => (i - 3) * 1.12);
  const yCam = 1.573;
  for (const x of journals) {
    box("casting", x, 0.954, 0, 0.16, 0.616, 1.14, 0.035);
    box("casting", x, 1.338, 0, 0.187, 0.195, 0.912, 0.036);
    for (const z of [-0.298, 0.298]) {
      box("casting", x, 1.494, z, 0.192, 0.158, 0.255, 0.018);
      sleeve("oxide", x, 1.574, 0.044, 0, 0.005, "y", z, 18);
    }
  }
  group("casting");
  for (const x of boltX)
    for (const s of sides) {
      const z = 0.809 * s;
      disc("steel", x, 0.308, 0.048, 0.796, z, 14);
      disc("polished", x, 0.684, 0.094, 0.038, z);
      disc("oxide", x, 0.749, 0.082, 0.099, z, 12);
      disc("steel", x, 0.801, 0.057, 0.008, z, 12);
      for (let k = 0; k < 6; k++)
        disc("oxide", x, -0.073 + k * 0.023, 0.052, 0.012, z, 12);
    }
  group("bolts", 1.058, 0, 0);
  // Six runners and a common intake gallery on the far side.
  for (const x of cylinders) {
    sleeve("casting", x, 0.342, 0.253, 0.161, 0.078, "z", -1.182);
    path(
      "casting",
      0.166,
      [
        new T.Vector3(x, 0.34, -1.207),
        new T.Vector3(x, 0.34, -1.34),
        new T.Vector3(x, 0.515, -1.52),
      ],
      16,
    );
    for (const s of sides)
      sleeve("steel", x + s * 0.278, 0.344, 0.062, 0, 0.053, "z", -1.199, 6);
  }
  box("casting", 0.055, 0.616, -1.575, 6.543, 0.483, 0.504, 0.108);
  box("steel", 0.052, 0.85, -1.575, 6.22, 0.044, 0.093);
  sleeve("casting", -3.301, 0.616, 0.245, 0.182, 0.217, "x", -1.575);
  sleeve("steel", -3.409, 0.616, 0.265, 0.182, 0.055, "x", -1.575);
  group("inlet", 0.18, 0, -0.721);
  // Cam nose and bearing surfaces are integral to the shaft. This is a
  // static reference pose, with clearance between every lobe and shim.
  sleeve("oxide", -0.122, yCam, 0.098, 0, 7.218, "x");
  for (const [i, x] of journals.entries())
    sleeve("polished", x, yCam, i === 0 ? 0.161 : 0.136, 0, 0.202, "x");
  for (const [i, x] of stations.entries()) {
    const shape = new T.Shape();
    const phase =
      (i % 2 === 0 ? -1 : 1) * (0.41 + 0.13 * (Math.floor(i / 2) % 3));
    for (let k = 0; k <= 54; k++) {
      const angle = (tau * k) / 54;
      const r =
        0.211 + 0.101 * Math.pow(Math.max(0, Math.cos(angle - phase)), 3);
      const p = Math.sin(angle) * r,
        q = Math.cos(angle) * r;
      if (k === 0) shape.moveTo(p, q);
      else shape.lineTo(p, q);
    }
    shape.closePath();
    put(
      new T.ExtrudeGeometry(shape, {
        depth: 0.152,
        bevelSize: 0.009,
        bevelThickness: 0.01,
        bevelSegments: 2,
      }).rotateY(Math.PI / 2),
      "steel",
      x - 0.076,
      yCam,
    );
    sleeve("polished", x - 0.105, yCam, 0.111, 0, 0.035, "x");
  }
  sleeve("steel", -3.658, yCam, 0.123, 0, 0.325, "x");
  sleeve("polished", -3.801, yCam, 0.136, 0.058, 0.097, "x");
  group("cam", 2.39);
  for (const x of journals) {
    const r = x === journals[0] ? 0.174 : 0.139;
    const block = new T.Shape();
    block.moveTo(-0.429, 0);
    block.lineTo(-r, 0);
    block.absarc(0, 0, r, Math.PI, 0, true);
    block.lineTo(0.429, 0);
    block.lineTo(0.429, 0.124);
    block.lineTo(0.245, 0.143);
    block.quadraticCurveTo(0, 0.412, -0.245, 0.143);
    block.lineTo(-0.429, 0.124);
    block.closePath();
    put(
      new T.ExtrudeGeometry(block, {
        depth: 0.147,
        bevelThickness: 0.01,
        bevelSize: 0.009,
        bevelSegments: 2,
      }).rotateY(Math.PI / 2),
      "casting",
      x - 0.0735,
      yCam,
    );
    for (const z of [-0.311, 0.311]) {
      disc("casting", x, 1.654, 0.105, 0.149, z);
      disc("polished", x, 1.735, 0.092, 0.025, z);
      disc("oxide", x, 1.788, 0.073, 0.084, z, 6);
      disc("steel", x, 1.836, 0.041, 0.012, z, 12);
    }
  }
  group("caps", 2.92);
  for (const side of sides) {
    turn(
      "brass",
      -3.36,
      yCam,
      [
        [0.161, -0.078],
        [0.175, -0.078],
        [0.175, 0.078],
        [0.161, 0.078],
      ],
      "x",
      0,
      30,
      side === 1 ? Math.PI : 0,
      Math.PI,
    );
    group("bearings", 2.39 + side * 0.312, -0.179);
  }
  turn(
    "steel",
    -3.517,
    yCam,
    [
      [0.123, -0.024],
      [0.242, -0.024],
      [0.242, 0.024],
      [0.123, 0.024],
    ],
    "x",
    0,
    40,
    -0.18,
    Math.PI + 0.36,
  );
  group("thrust", 2.39, -0.626);
  sleeve("casting", -3.634, yCam, 0.295, 0.163, 0.153, "x");
  sleeve("seal", -3.694, yCam, 0.174, 0.123, 0.113, "x");
  sleeve("steel", -3.746, yCam, 0.181, 0.141, 0.02, "x");
  group("camSeal", 2.39, -1.077);
  for (const [j, x] of stations.entries()) {
    const intake = j % 2 === 0,
      n = 1 + Math.floor(j / 2);
    const stack = (name: string, y: number, z = 0) => group(name, y, 0, z, n);
    const r = intake ? 0.207 : 0.179;
    turn(intake ? "polished" : "steel", x, 0, [
      [0, -0.01],
      [r - 0.022, -0.01],
      [r, 0.007],
      [r, 0.031],
      [r - 0.031, 0.063],
      [0.07, 0.105],
      [0.045, 0.148],
      [0.039, 0.217],
      [0.039, 1.153],
      [0.032, 1.162],
      [0.032, 1.187],
      [0.039, 1.197],
      [0.039, 1.224],
      [0, 1.224],
    ]);
    disc("oxide", x, -0.009, r * 0.642, 0.009);
    stack((intake ? "intake" : "exhaust") + n, -1.313);
    sleeve("brass", x, 0.451, 0.086, 0.041, 0.645);
    sleeve("steel", x, 0.715, 0.092, 0.047, 0.019);
    stack("guides", 0.585);
    sleeve("steel", x, 0.707, 0.179, 0.096, 0.022);
    stack("seats", 0.765);
    sleeve("coating", x, 0.792, 0.095, 0.041, 0.11);
    sleeve("seal", x, 0.85, 0.068, 0.039, 0.02);
    sleeve("polished", x, 0.796, 0.097, 0.086, 0.043);
    stack("seals", 0.831);
    const points = Array.from({ length: 113 }, (_, k) => {
      const t = k / 112,
        angle = t * tau * 6.35;
      return new T.Vector3(
        x + 0.134 * Math.sin(angle),
        0.741 + 0.359 * t,
        0.134 * Math.cos(angle),
      );
    });
    path("oxide", 0.022, points, 149);
    for (const y of [0.741, 1.1])
      put(
        new T.TorusGeometry(0.134, 0.021, 8, 34).rotateX(Math.PI / 2),
        "steel",
        x,
        y,
      );
    stack("springs", 1.082);
    turn("steel", x, 0, [
      [0.051, 1.072],
      [0.108, 1.072],
      [0.114, 1.12],
      [0.163, 1.12],
      [0.165, 1.157],
      [0.069, 1.177],
    ]);
    stack("retainers", 1.318);
    for (const side of sides) {
      turn(
        "polished",
        x,
        0,
        [
          [0.038, 1.105],
          [0.056, 1.105],
          [0.071, 1.191],
          [0.039, 1.191],
          [0.033, 1.181],
          [0.033, 1.164],
          [0.038, 1.156],
        ],
        "y",
        0,
        16,
        side === 1 ? 0.035 : Math.PI + 0.035,
        Math.PI - 0.07,
      );
      stack("keepers", 1.486, side * 0.076);
    }
    turn("steel", x, 0, [
      [0.169, 1.142],
      [0.187, 1.142],
      [0.188, 1.316],
      [0.165, 1.316],
      [0.165, 1.294],
      [0, 1.294],
      [0, 1.224],
      [0.169, 1.224],
    ]);
    sleeve("polished", x, 1.179, 0.189, 0.176, 0.033);
    stack("lifters", 1.714);
    sleeve("polished", x, 1.322, 0.162, 0, 0.055);
    stack("shims", 1.987);
  }
  return tracks;
}
