import * as T from "three";
import { machining, tau } from "./machining";

// LU-2 circuit, LU-8 pump and pickup, LU-15 cooler, LU-20 piston sprays.
export function makeOil() {
  const {
    tracks,
    put,
    group,
    box,
    sleeve,
    turn,
    plate,
    hole,
    tube,
    path,
    radial,
    fasteners,
  } = machining("oil");
  const pan = new T.Shape();
  pan.moveTo(-3.11, 0);
  pan.lineTo(-2.952, -0.488);
  pan.lineTo(-0.41, -0.488);
  pan.lineTo(0.082, -1.119);
  pan.lineTo(2.921, -1.119);
  pan.lineTo(3.12, 0);
  // Draw an open pressed sump. The two end walls close the profile
  // without a solid lid crossing the pickup tube.
  pan.lineTo(3.056, 0);
  pan.lineTo(2.857, -1.057);
  pan.lineTo(0.108, -1.057);
  pan.lineTo(-0.384, -0.425);
  pan.lineTo(-2.902, -0.425);
  pan.lineTo(-3.045, 0);
  pan.closePath();
  plate(pan, "oxide", 0, -0.955, 0, 1.412, "z", 0.009);
  const side = new T.Shape();
  side.moveTo(-3.11, 0);
  side.lineTo(-2.952, -0.488);
  side.lineTo(-0.41, -0.488);
  side.lineTo(0.082, -1.119);
  side.lineTo(2.921, -1.119);
  side.lineTo(3.12, 0);
  side.closePath();
  for (const sign of [-1, 1]) {
    plate(side, "oxide", 0, -0.955, sign * 0.719, 0.043, "z", 0.018);
    box("oxide", 0, -0.957, sign * 0.744, 6.41, 0.105, 0.156, 0.026);
    box("oxide", sign * 3.115, -0.957, 0, 0.167, 0.105, 1.418, 0.026);
  }
  for (const s of [-1, 1])
    for (let k = 0; k < 14; k++) {
      const x = (k - 6.5) * 0.458;
      sleeve("steel", x, -1.026, 0.063, 0, 0.076, "y", s * 0.758, 6);
      if (k > 7) box("oxide", x, -1.579, s * 0.757, 0.164, 0.804, 0.061, 0.03);
    }
  group("pan", -1.743);
  sleeve("copper", 2.252, -2.138, 0.139, 0.071, 0.025);
  sleeve("steel", 2.252, -2.175, 0.098, 0, 0.19, "y", 0, 6);
  group("plug", -2.014);
  tube("steel", 0.098, [
    [-2.16, -0.637, 0],
    [-2.081, -1.1, 0],
    [-0.072, -1.164, 0],
    [0.828, -1.314, 0],
    [1.058, -1.694, 0],
  ]);
  box("steel", -2.16, -0.619, 0, 0.562, 0.075, 0.36);
  turn("steel", 1.058, -1.774, [
    [0.1, 0.18],
    [0.217, 0.154],
    [0.476, -0.029],
    [0.477, -0.096],
    [0.429, -0.105],
    [0.113, 0.095],
  ]);
  for (let i = -8; i <= 8; i++) {
    const d = 2 * Math.sqrt(0.188 - i * i * 0.0025);
    box("oxide", 1.058 + i * 0.05, -1.826, 0, 0.019, 0.016, d);
    box("oxide", 1.058, -1.836, i * 0.05, d, 0.016, 0.019);
  }
  group("pickup", -0.384, 0, 0.553);
  sleeve("copper", -2.16, -0.554, 0.175, 0.097, 0.023);
  group("gasket", -0.102);
  const face = new T.Shape();
  face.moveTo(-0.839, -0.842);
  face.lineTo(0.714, -0.842);
  face.lineTo(1.077, 0.441);
  face.lineTo(0.556, 1.008);
  face.lineTo(-0.718, 1.008);
  face.lineTo(-1.082, -0.022);
  face.closePath();
  hole(face, 0, 0, 0.678);
  plate(face, "casting", -2.17, 0.295, 0, 0.486, "z", 0.037);
  fasteners("z", -2.17, 0.295, 0.273, 0.793, 7, 0.086);
  box("casting", -2.777, -0.41, 0.051, 0.821, 0.329, 0.521, 0.065);
  group("housing", 0.52, -1.325, -0.97);
  // Offset gerotor. One additional pocket in the driven ring.
  for (const outer of [true, false]) {
    const contour = outer ? new T.Path() : new T.Shape(),
      r = outer ? 0.483 : 0.417;
    for (let j = 0; j <= 180; j++) {
      const a = (tau * j) / 180,
        rad = r + 0.067 * Math.cos(a * (outer ? 8 : 7));
      contour[j ? "lineTo" : "moveTo"](rad * Math.cos(a), rad * Math.sin(a));
    }
    const blank = outer ? new T.Shape() : (contour as T.Shape);
    if (outer) {
      blank.absarc(0, 0, 0.656, 0, tau, false);
      blank.holes.push(contour);
    } else hole(blank, 0, 0, 0.155);
    plate(
      blank,
      outer ? "steel" : "polished",
      outer ? -2.17 : -2.119,
      0.295,
      0.084,
      0.262,
    );
    group(
      outer ? "outer" : "drive",
      0.517,
      outer ? 0.779 : 2.221,
      outer ? 0.8 : 1.867,
    );
  }
  sleeve("polished", -2.801, -0.41, 0.126, 0.068, 0.479, "x", 0.108);
  sleeve("steel", -2.67, -0.41, 0.105, 0, 0.23, "x", 0.108);
  group("relief", -0.061, -0.727, 0.626);
  path(
    "steel",
    0.019,
    Array.from(
      { length: 160 },
      (_, k) =>
        new T.Vector3(
          -3.052 - k * 0.0035,
          -0.41 + 0.102 * Math.cos(k * 0.41),
          0.106 + 0.102 * Math.sin(k * 0.41),
        ),
    ),
    181,
  );
  sleeve("oxide", -3.657, -0.41, 0.165, 0, 0.145, "x", 0.106, 6);
  group("spring", -0.081, -0.947, 0.637);
  // Cooler plate stack and spin-on head
  for (let k = 0; k < 8; k++)
    box(
      k % 2 ? "steel" : "polished",
      1.344,
      0.762,
      0.02 + k * 0.061,
      2.524,
      0.73,
      0.054,
      0.022,
    );
  for (const x of [0.371, 2.311])
    sleeve("brass", x, 0.762, 0.152, 0.105, 0.62, "z", 0.23);
  group("cooler", 0.885, 0.159, -0.566);
  box("casting", 1.336, 0.719, 0.66, 2.999, 1.034, 0.326, 0.15);
  for (const s of [-1, 1])
    for (let i = 0; i < 6; i++) {
      const x = 0.095 + i * 0.495,
        y = 0.709 + s * 0.45;
      sleeve("casting", x, y, 0.121, 0.038, 0.315, "z", 0.674);
      sleeve("steel", x, y, 0.077, 0, 0.143, "z", 0.87, 6);
    }
  sleeve("steel", 2.091, 0.747, 0.45, 0.134, 0.271, "z", 0.966);
  group("cover", 0.369, 0.826, 0.557);
  for (const [i, id] of ["bypass", "check"].entries()) {
    const x = 0.23 + i * 0.574;
    sleeve("brass", x, 0.697, 0.126, 0.071, 0.546, "z", 0.939);
    sleeve("steel", x, 0.697, 0.158, 0, 0.119, "z", 1.212, 6);
    group(id, -0.419, i * 0.197 + 0.47, 1.057);
  }
  turn(
    "coating",
    2.091,
    0.747,
    [
      [0.414, -0.031],
      [0.44, 0.043],
      [0.44, 0.855],
      [0.405, 0.906],
      [0.274, 0.923],
      [0, 0.923],
      [0, 0.86],
      [0.372, 0.836],
      [0.389, 0.02],
    ],
    "z",
    1.101,
  );
  sleeve("steel", 2.091, 0.747, 0.451, 0.108, 0.048, "z", 1.108);
  sleeve("seal", 2.091, 0.747, 0.398, 0.348, 0.055, "z", 1.081);
  group("filter", 0.195, 1.32, 1.447);
  radial(48, (c, s, a) =>
    put(
      new T.BoxGeometry(0.176, 0.023, 0.676).rotateZ(a + 0.121),
      "brass",
      2.091 + c * 0.26,
      0.747 + s * 0.26,
      1.556,
    ),
  );
  for (const z of [1.211, 1.901])
    sleeve("steel", 2.091, 0.747, 0.36, 0.126, 0.053, "z", z);
  group("media", -0.647, 0.284, 1.85);
  sleeve("oxide", 2.091, 0.747, 0.148, 0.052, 0.152, "z", 1.163);
  sleeve("brass", 2.091, 0.747, 0.115, 0, 0.095, "z", 1.252);
  group("filterValve", -0.69, -0.363, 1.994);
  tube("copper", 0.061, [
    [-2.992, 0.436, -0.58],
    [0, 0.436, -0.58],
    [2.902, 0.436, -0.58],
  ]);
  for (let k = 0; k < 7; k++)
    sleeve("brass", k - 3, 0.289, 0.055, 0.035, 0.338, "y", -0.58, 14);
  group("gallery", 1.814, 0, -1.382);
  sleeve("brass", -1.682, 0.562, 0.08, 0, 0.218, "y", -0.58, 6);
  sleeve("oxide", -1.682, 0.813, 0.161, 0, 0.286, "y", -0.58);
  group("sender", 1.95, -0.326, -1.501);
  for (let j = 0; j < 6; j++) {
    const x = j - 2.5;
    sleeve("brass", x, 0.472, 0.096, 0.032, 0.23, "y", -0.58, 6);
    sleeve("steel", x, 0.605, 0.075, 0.026, 0.082, "y", -0.58);
  }
  group("jetValve", 2.042, 0, -0.922);
  for (let j = 0; j < 6; j++) {
    const x = j - 2.5;
    sleeve("brass", x, 0.653, 0.097, 0.043, 0.085, "y", -0.58);
    tube("copper", 0.035, [
      [x, 0.659, -0.58],
      [x + 0.223, 0.714, -0.549],
      [x + 0.246, 0.875, -0.266],
      [x + 0.172, 1.047, -0.107],
    ]);
  }
  group("jets", 2.329, 0, -0.52);
  tube("steel", 0.047, [
    [2.34, -1.521, 0.075],
    [2.813, 0.29, 0.732],
    [3.051, 1.565, 0.816],
  ]);
  put(new T.TorusGeometry(0.137, 0.04, 11, 32), "brass", 3.062, 1.719, 0.817);
  group("stick", 0.576, 1.418, 0);
  return tracks;
}
