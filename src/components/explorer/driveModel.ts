import * as T from "three";
import { machining } from "./machining";

// EM-32, 40, 42, 47. Front view. Separate the dry belt, gear housing
// and oil pump gear pair along the nose of the engine.
export function makeTiming() {
  const {
    tracks,
    gear,
    group,
    put,
    sleeve,
    turn,
    path,
    fasteners,
    box,
    plate,
    hole,
  } = machining("timing");
  const c = [-0.84, -1.13],
    i = [0.091, -0.721],
    p = [1.068, 0.26],
    o = [-1.776, -0.875],
    u = [-0.25, 2.48];
  function casting(front: boolean) {
    const shape = new T.Shape();
    shape.moveTo(-2.31, -0.73);
    shape.lineTo(-2.07, -1.38);
    shape.lineTo(-0.86, -1.74);
    shape.lineTo(0.84, -1.41);
    shape.lineTo(1.94, -0.07);
    shape.quadraticCurveTo(2.05, 1.3, 0.834, 1.213);
    shape.lineTo(-1.082, -0.046);
    shape.lineTo(-2.28, -0.28);
    shape.closePath();
    hole(shape, c[0], c[1], 0.24);
    hole(shape, p[0], p[1], 0.35);
    const z = front ? 0.44 : -0.23;
    plate(shape, front ? "oxide" : "casting", 0, 0, z, 0.109);
    for (const [x, y] of [c, p, o]) {
      sleeve(
        "casting",
        x,
        y,
        x === p[0] ? 0.464 : 0.34,
        x === p[0] ? 0.354 : 0.239,
        0.15,
        "z",
        z + 0.034,
      );
      if (front) fasteners("z", x, y, z + 0.139, x === p[0] ? 0.422 : 0.31, 6);
    }
    for (const [x, y] of [
      [-2.18, -0.54],
      [-1.93, -1.28],
      [-0.18, -1.45],
      [0.64, -1.3],
      [1.774, -0.074],
      [1.73, 0.684],
      [0.9, 1.056],
      [0.263, 0.72],
      [-0.5, 0.197],
    ]) {
      sleeve("casting", x, y, 0.11, 0.043, 0.206, "z", z);
      if (front) sleeve("steel", x, y, 0.074, 0, 0.073, "z", z + 0.14, 6);
    }
  }
  casting(false);
  group("case", 0.786, -4.606, -1.39);
  casting(true);
  group("cover", -2.262, 2.618, 1.982);
  for (const [key, [x, y], r, b, n] of [
    ["crankGear", c, 0.37, 0.145, 22],
    ["idler", i, 0.655, 0.204, 39],
    ["pumpGear", p, 0.727, 0.193, 44],
    ["pumpDrive", c, 0.471, 0.157, 28],
    ["oilGear", o, 0.495, 0.155, 29],
  ] as const) {
    const front = key === "pumpDrive" || key === "oilGear",
      z = front ? 0.258 : 0;
    gear(
      front ? "steel" : "oxide",
      x,
      y,
      z,
      r,
      b,
      0.18,
      n,
      "z",
      r > 0.59 ? 6 : 0,
    );
    sleeve("polished", x, y, b + 0.079, b, 0.224, "z", z);
    sleeve("steel", x, y, r * 0.87, r * 0.814, 0.204, "z", z);
    box("brass", x, y + r * 0.77, z + 0.117, 0.042, 0.095, 0.021);
    group(key, front ? -1.32 : 0.33, front ? -0.911 : 0, front ? 0.349 : 0);
  }
  box("polished", c[0], c[1] + 0.138, 0.125, 0.081, 0.067, 0.48);
  group("key", -0.401, 0.559, 0.185);
  sleeve("polished", i[0], i[1], 0.201, 0.062, 0.33, "z");
  group("shaft", 1.731, -1.381, -0.384);
  sleeve("steel", i[0], i[1], 0.284, 0.071, 0.065, "z", 0.147);
  fasteners("z", i[0], i[1], 0.202, 0.184, 2, 0.054);
  group("thrust", -0.508, 1.139, 0.456);
  sleeve("steel", p[0], p[1], 0.352, 0.191, 0.128, "z", -0.161);
  fasteners("z", p[0], p[1], -0.094, 0.264, 12, 0.035);
  group("pumpBearing", 1.121, -1.403, -0.432);
  for (const [key, [x, y], r, dx] of [
    ["frontSeal", c, 0.245, 1.403],
    ["pumpSeal", p, 0.35, 2.12],
  ] as const) {
    sleeve("seal", x, y, r, r * 0.682, 0.094, "z", 0.553);
    sleeve("brass", x, y, r * 0.797, r * 0.73, 0.064, "z", 0.581);
    group(key, -1.765, dx + 2.127, 2.956);
  }
  for (const [key, [x, y]] of [
    ["upper", u],
    ["lower", p],
  ] as const) {
    gear("steel", x, y, 0.857, 0.635, 0.134, 0.306, 36, "z", 6);
    sleeve("oxide", x, y, 0.236, 0.101, 0.341, "z", 0.857);
    sleeve("polished", x, y, 0.132, 0, 0.124, "z", 1.062, 6);
    group(key, 0.91, 2.008, 0.513);
  }
  // Equal-radius toothed pulleys share the two external belt tangents.
  const a = Math.atan2(u[1] - p[1], u[0] - p[0]),
    length = Math.hypot(u[1] - p[1], u[0] - p[0]);
  const belt = new T.Shape(),
    inside = new T.Path();
  function loop(shape: T.Path, r: number) {
    shape.absarc(p[0], p[1], r, a - 1.5 * Math.PI, a - 0.5 * Math.PI, false);
    shape.absarc(u[0], u[1], r, a - 0.5 * Math.PI, a + 0.5 * Math.PI, false);
    shape.closePath();
  }
  loop(belt, 0.716);
  loop(inside, 0.666);
  belt.holes.push(inside);
  plate(belt, "seal", 0, 0, 0.859, 0.235, "z", 0.002);
  for (const [x, y, begin] of [
    [p[0], p[1], a - 1.5 * Math.PI],
    [u[0], u[1], a - 0.5 * Math.PI],
  ]) {
    for (let k = 0; k < 18; k++) {
      const t = begin + ((k + 0.5) * Math.PI) / 18;
      put(
        new T.BoxGeometry(0.05, 0.047, 0.23).rotateZ(t),
        "oxide",
        x + 0.651 * Math.cos(t),
        y + 0.651 * Math.sin(t),
        0.859,
      );
    }
  }
  for (const s of [-1, 1])
    for (let k = 0; k < 24; k++) {
      const d = (length * (k + 0.5)) / 24;
      put(
        new T.BoxGeometry(0.048, 0.052, 0.228).rotateZ(a),
        "oxide",
        p[0] + d * Math.cos(a) + s * 0.649 * Math.sin(a),
        p[1] + d * Math.sin(a) - s * 0.649 * Math.cos(a),
        0.859,
      );
    }
  group("belt", 0.834, 4.668, 1.35);
  const rx = -0.424,
    ry = 0.875;
  sleeve("oxide", rx, ry, 0.281, 0.074, 0.32, "z", 0.853);
  sleeve("polished", rx, ry, 0.21, 0.133, 0.343, "z", 0.853);
  sleeve("steel", rx, ry, 0.1, 0, 0.127, "z", 1.065, 6);
  box("steel", rx, ry - 0.211, 0.627, 0.19, 0.57, 0.077);
  group("roller", 1.511, 1.561, 0.579);
  path(
    "steel",
    0.021,
    Array.from(
      { length: 132 },
      (_, i) =>
        new T.Vector3(
          rx + 0.076 * Math.cos(i * 0.62),
          ry - 0.428 - i * 0.0044,
          0.655 + 0.076 * Math.sin(i * 0.62),
        ),
    ),
    165,
  );
  group("spring", 1.436, 1.577, 0.663);
  const shield = new T.Shape();
  loop(shield, 0.815);
  plate(shield, "oxide", 0, 0, 1.193, 0.147);
  for (const [x, y] of [p, u]) {
    sleeve("oxide", x, y, 0.652, 0, 0.183, "z", 1.258);
    fasteners("z", x, y, 1.304, 0.717, 6);
  }
  group("shield", 0.584, 8.14, 2.865);
  for (let k = 0; k < 4; k++)
    turn(
      "oxide",
      c[0],
      c[1],
      [
        [0.161, -0.081],
        [0.702, -0.081],
        [0.702, -0.052],
        [0.63, -0.01],
        [0.63, 0.01],
        [0.702, 0.052],
        [0.702, 0.081],
        [0.161, 0.081],
      ],
      "z",
      0.729 + k * 0.162,
    );
  fasteners("z", c[0], c[1], 1.311, 0.431, 6, 0.088);
  group("damper", -1.05, 7.53, 2.712);
  return tracks;
}
