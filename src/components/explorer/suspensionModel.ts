import * as T from "three";
import { machining, tau } from "./machining";

// SA-67 and SA-145. Representative corner plus one transverse bar and
// lateral rod. The arms project along X, the axle spans Z.
export function makeFrontRide() {
  return ride(false);
}
export function makeRearRide() {
  return ride(true);
}
function ride(rear: boolean) {
  const { tracks, group, box, sleeve, turn, tube, plate, put, hole } =
    machining(rear ? "rearRide" : "frontRide");
  const x = -1.21;
  function bush(u: number, y: number, z: number, r: number) {
    sleeve("steel", u, y, r, 0.887 * r, 0.34, "z", z);
    sleeve("seal", u, y, 0.9 * r, r * 0.368, 0.321, "z", z);
    sleeve("polished", u, y, r * 0.393, r * 0.245, 0.403, "z", z);
  }
  function bolt(u: number, y: number, z: number) {
    sleeve("polished", u, y, 0.053, 0, 0.642, "z", z);
    for (const s of [-1, 1]) {
      sleeve("steel", u, y, 0.122, 0.052, 0.027, "z", z + s * 0.225);
      sleeve("oxide", u, y, 0.093, 0.045, 0.077, "z", z + s * 0.273, 6);
    }
    for (let i = 0; i < 6; i++)
      sleeve("steel", u, y, 0.06, 0, 0.009, "z", z + 0.299 + i * 0.013);
  }
  // Formed cups and a short reduced-pitch turn at both spring ends.
  for (const s of [-1, 1]) {
    const y = 0.366 + s * 1.078;
    turn(
      "oxide",
      x,
      y,
      [
        [0.144, -0.076],
        [0.374, -0.076],
        [0.514, -0.023],
        [0.543, 0.094],
        [0.505, 0.095],
        [0.471, 0.026],
        [0.298, 0.014],
        [0.26, 0.127],
        [0.144, 0.127],
      ].map(([a, b]) => [a, b * -s] as [number, number]),
      "y",
      0,
      56,
    );
    sleeve("steel", x, y + 0.098 * s, 0.31, 0.149, 0.049);
    group(s === 1 ? "tower" : "seat", s === 1 ? 1.273 : -0.621, -1.94);
  }
  if (rear) {
    sleeve("seal", x, 1.339, 0.467, 0.284, 0.092);
    sleeve("oxide", x, 1.28, 0.384, 0.319, 0.064);
    group("pad", 1.028, -1.94);
  }
  turn("seal", x, 1.149, [
    [0.053, -0.293],
    [0.115, -0.293],
    [0.16, -0.24],
    [0.183, -0.107],
    [0.15, -0.075],
    [0.192, -0.04],
    [0.202, 0.131],
    [0.221, 0.146],
    [0.221, 0.243],
    [0.054, 0.243],
  ]);
  sleeve("steel", x, 1.405, 0.222, 0.054, 0.058);
  sleeve("polished", x, 1.497, 0.05, 0, 0.226);
  group("stop", 0.694, -1.94);
  const points = Array.from({ length: 221 }, (_, i) => {
    const t = i / 220,
      a = t * tau * (rear ? 8.33 : 7.39),
      r = (rear ? 0.41 : 0.399) - 0.034 * Math.pow(Math.abs(2 * t - 1), 6);
    return new T.Vector3(
      x + r * Math.cos(a),
      -0.602 + (rear ? 1.805 : 1.888) * (t - 0.088 * Math.sin(t * tau)),
      r * Math.sin(a),
    );
  });
  const curve = new T.CatmullRomCurve3(points);
  put(
    new T.TubeGeometry(curve, 242, rear ? 0.061 : 0.067, 15, false),
    "oxide",
    0,
    0,
  );
  for (const t of [0, 1])
    put(
      new T.SphereGeometry(0.063, 12, 9),
      "steel",
      ...points[220 * t].toArray(),
    );
  for (const t of [0.319, 0.336])
    put(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(
          Array.from({ length: 7 }, (_, i) => curve.getPoint(t + 0.002 * i)),
        ),
        10,
        0.068,
        14,
      ),
      "brass",
      0,
      0,
    );
  group("coil", -0.166, -1.94);
  const sh = -0.364;
  turn(
    "coating",
    sh,
    -0.046,
    [
      [0.059, -0.706],
      [0.129, -0.673],
      [0.151, -0.607],
      [0.151, 0.577],
      [0.146, 0.614],
      [0.109, 0.643],
      [0.059, 0.643],
    ],
    "y",
    0,
    48,
  );
  sleeve("oxide", sh, 0.565, 0.164, 0.065, 0.119);
  sleeve("polished", sh, 0.623, 0.119, 0.059, 0.024);
  for (const y of [-0.607, 0.478]) sleeve("oxide", sh, y, 0.157, 0.135, 0.034);
  if (rear) sleeve("oxide", sh, -0.819, 0.147, 0.098, 0.275, "z");
  else sleeve("steel", sh, -0.862, 0.049, 0, 0.443);
  group("shock", -0.141, -1.663);
  sleeve("polished", sh, 1.008, 0.059, 0, 1.008);
  sleeve("steel", sh, 1.575, 0.042, 0, 0.391);
  for (let i = 0; i < 10; i++)
    sleeve("oxide", sh, 1.6 + 0.018 * i, 0.045, 0.038, 0.008);
  turn("oxide", sh, 1.147, [
    [0.175, -0.231],
    [0.193, -0.231],
    [0.193, 0.208],
    [0.139, 0.26],
    [0.055, 0.26],
    [0.055, 0.232],
    [0.175, 0.186],
  ]);
  group("rod", 0.368, -1.663);
  for (const s of [-1, 1]) {
    sleeve("seal", sh, 1.499 + s * 0.084, 0.15, 0.052, 0.112);
    sleeve("steel", sh, 1.499 + s * 0.158, 0.17, 0.046, 0.036);
    if (rear) {
      sleeve("seal", sh, -0.819, 0.101, 0.048, 0.148, "z", s * 0.091);
      sleeve("steel", sh, -0.819, 0.137, 0.044, 0.036, "z", s * 0.191);
    } else {
      sleeve("seal", sh, -0.828 + s * 0.081, 0.135, 0.049, 0.115);
      sleeve("polished", sh, -0.828 + s * 0.155, 0.149, 0.046, 0.028);
    }
  }
  if (rear) bolt(sh, -0.819, 0);
  else sleeve("oxide", sh, -1.036, 0.087, 0.042, 0.089, "y", 0, 6);
  group("foot", -0.761, -1.661);
  box("oxide", sh, 1.5, 0, 0.457, 0.05, 0.353);
  sleeve("steel", sh, 1.712, 0.09, 0.042, 0.095, "y", 0, 6);
  group("top", 1.046, -1.661);
  // The rear arms each have two pivots. The front leading arm has three.
  const eyes = rear ? ["upper", "lower"] : ["arm"];
  for (const id of eyes) {
    const upper = id === "upper",
      y = upper ? -0.181 : -0.882,
      z = 0.149;
    const p = upper ? -0.833 : rear ? -1.267 : -1.631,
      q = upper ? 1.225 : 1.794;
    const xs = rear ? [p, q] : [p, p + 0.834, q];
    const shape = new T.Shape();
    shape.moveTo(p, y + 0.22);
    shape.bezierCurveTo(p - 0.299, y + 0.22, p - 0.299, y - 0.22, p, y - 0.22);
    shape.lineTo(p + 0.497, y - 0.17);
    shape.lineTo(q - 0.5, y - 0.122);
    shape.lineTo(q, y - 0.22);
    shape.bezierCurveTo(q + 0.299, y - 0.22, q + 0.299, y + 0.22, q, y + 0.22);
    shape.lineTo(q - 0.474, y + 0.113);
    shape.lineTo(p + (rear ? 0.482 : 1.09), y + 0.148);
    shape.closePath();
    for (const u of xs) hole(shape, u, y, 0.155);
    if (rear)
      box("oxide", (q + p) / 2, y, z, q - p - 0.331, 0.146, 0.157, 0.055);
    else {
      plate(shape, "oxide", 0, 0, z, 0.174, "z", 0.016);
      box("steel", 0.432, y, z + 0.083, 1.65, 0.074, 0.046);
    }
    for (const u of xs) sleeve("oxide", u, y, 0.237, 0.15, 0.302, "z", z);
    const rise = upper ? 1.18 : rear ? 0.319 : 1.324;
    group(id, rise, 1.197);
    for (const u of xs) {
      bush(u, y, z, 0.15);
      group(
        rear ? id + "Eyes" : u === q ? "frameEye" : "axleEyes",
        rise - 0.187,
        1.286,
        0.758,
      );
      bolt(u, y, z);
      group("pins", rise - 0.437, 1.334, 1.481);
    }
  }
  const ly = -0.492;
  tube("oxide", 0.091, [
    [-1.951, ly, -0.512],
    [-0.862, ly, -0.512],
    [-0.192, ly + 0.122, -0.512],
    [1.829, ly + 0.122, -0.512],
  ]);
  for (const s of [-1, 1]) {
    const u = s < 0 ? -2.093 : 1.993,
      v = ly + (s < 0 ? 0 : 0.122);
    sleeve("oxide", u, v, 0.218, 0.143, 0.27, "z", -0.512);
  }
  group("lateral", -1.624, 1.367, -0.156);
  for (const s of [-1, 1]) {
    const u = s < 0 ? -2.093 : 1.993,
      v = ly + (s < 0 ? 0 : 0.122);
    bush(u, v, -0.512, 0.141);
    bolt(u, v, -0.512);
    group(
      rear ? "lateralEyes" : s < 0 ? "lateralAxle" : "lateralFrame",
      -1.636,
      1.38 + s * 0.499,
      0.319,
    );
  }
  tube("oxide", 0.086, [
    [-1.766, -0.367, 1.122],
    [-1.744, -0.263, 0.286],
    [-1.602, -0.065, -0.234],
    [-1.114, 0.028, -0.28],
    [1.114, 0.028, -0.28],
    [1.602, -0.065, -0.234],
    [1.744, -0.263, 0.286],
    [1.766, -0.367, 1.122],
  ]);
  for (const s of [-1, 1])
    sleeve("oxide", s * 1.766, -0.368, 0.145, 0.052, 0.104, "y", 1.122);
  group("bar", 2.106, 1.341, -0.762);
  for (const s of [-1, 1]) {
    const u = 1.097 * s;
    sleeve("seal", u, 0.021, 0.166, 0.082, 0.288, "x", -0.28);
    turn(
      "steel",
      u,
      0.021,
      [
        [0.166, -0.139],
        [0.204, -0.139],
        [0.204, 0.139],
        [0.166, 0.139],
      ],
      "x",
      -0.28,
      30,
      Math.PI,
      Math.PI,
    );
    for (const j of [-1, 1]) {
      box("steel", u, 0.029, -0.28 + j * 0.246, 0.282, 0.046, 0.159);
      sleeve("polished", u, 0.106, 0.059, 0, 0.146, "y", -0.28 + j * 0.26, 6);
    }
  }
  group("mounts", 2.644, 1.339, -0.762);
  for (const s of [-1, 1]) {
    const u = s * 1.766;
    sleeve("steel", u, -0.247, 0.044, 0, 0.749, "y", 1.122);
    for (const sign of [-1, 1]) {
      sleeve("seal", u, -0.368 + sign * 0.104, 0.119, 0.04, 0.104, "y", 1.122);
      sleeve(
        "polished",
        u,
        -0.368 + sign * 0.178,
        0.135,
        0.041,
        0.036,
        "y",
        1.122,
      );
      sleeve(
        "steel",
        u,
        -0.365 + sign * 0.223,
        0.07,
        0.032,
        0.08,
        "y",
        1.122,
        6,
      );
    }
    group("links", 2.127, 1.34 + s * 0.49, -0.662);
  }
  return tracks;
}
