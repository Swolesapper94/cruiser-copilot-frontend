import * as T from "three";
import { gearTools } from "./gearTools";

// MT-12/13 and MT-27. Selected parts travel off their own axis for inspection.
export function makeManual() {
  const {
    tracks,
    group,
    shell,
    shaft,
    cage,
    wheel,
    slider,
    sync,
    teeth,
    box,
    race,
    put,
    radial,
    fork,
    spring,
    plate,
    hole,
    gear,
    fasteners,
  } = gearTools("manual");
  shell(-0.48, -0.39, 1.036, 2.94);
  box("casting", -0.92, 0.65, -0.26, 1.03, 0.12, 0.42, 0.043);
  fasteners("x", 1.04, -0.39, 0, 0.983, 12, 0.048);
  group("case", 2.179, -3.167, -1.688);
  shaft(-2.04, 0, 0.129, 1.45);
  wheel(-1.49, 0, 0.381, 0.247, 0.128, 1, 34);
  teeth(-1.324, 0, 0.31, 0.189, 0.067, 38);
  group("input", 0, -1.73);
  cage(-1.775, 0, 0.216, 0.169, true);
  group("front", 0, -2.32);
  cage(-1.287, 0, 0.091, 0.19);
  group("pilot", 0, -1.55);
  shaft(0.51, 0, 0.132, 3.75);
  for (const x of [-1.092, 0.066, 1.607]) teeth(x, 0, 0.17, 0.129, 0.185, 24);
  group("output", -0.994, 1.18, 0.265);
  const gears = [
    [-0.716, 0.458, -0.866, "third"],
    [-0.319, 0.528, -0.511, "second"],
    [0.518, 0.607, 0.62, "first"],
    [1.25, 0.354, 1.218, "fifth"],
  ] as const;
  for (const [x, r, dx, id] of gears) {
    wheel(x, 0, r, 0.235, 0.179, 1, Math.round(68 * (0.878 - r)));
    box("amber", x + 0.081, r * 0.625, 0, 0.012, r * 0.17, 0.023, 0.003);
    const s = id === "third" || id === "first" ? -1 : 1;
    teeth(x + s * 0.151, 0, 0.312, 0.205, 0.05, 39);
    race(x + s * 0.156, 0, 0.26, 0.182, 0.1, "polished");
    group(id, 0, dx);
    cage(x, 0, 0.156, 0.218);
    group("needles", 0.833, dx, -0.039);
    tracks.at(-1)!.mesh.userData.gear = id;
  }
  for (const [x, dx, id] of [
    [-1.244, -1.183, "fourth"],
    [-0.927, -1.008, "ring3"],
    [-0.124, -0.27, "ring2"],
    [0.307, 0.329, "ring1"],
    [1.453, 1.451, "ring5"],
  ] as const) {
    sync(x, 0);
    group(id, 0.075, dx);
  }
  for (const [x, dx, id] of [
    [-1.094, -1.117, "hub2"],
    [0.084, 0.027, "hub1"],
    [1.612, 1.802, "hub3"],
  ] as const) {
    teeth(x, 0, 0.295, 0.167, 0.153, 32, 0, "oxide");
    race(x, 0, 0.212, 0.165, 0.217, "steel");
    if (id === "hub1") {
      group(id, 0, dx);
      radial(3, (c, s, a) =>
        put(
          new T.BoxGeometry(0.184, 0.049, 0.079).rotateX(a),
          "polished",
          x,
          c * 0.28,
          s * 0.28,
        ),
      );
      for (const s of [-1, 1])
        race(x + s * 0.094, 0, 0.27, 0.245, 0.018, "copper");
      group("keys", 0.834, -0.082);
    }
    if (id !== "hub1") group(id, 0, dx);
    slider(x, 0);
    group(id === "hub1" ? "sleeve1" : id, id === "hub1" ? 1.619 : 0, dx);
    tracks.at(-1)!.mesh.userData.drive = "sleeve";
  }
  const shape = new T.Shape();
  shape.moveTo(-0.709, -1.26);
  shape.lineTo(0.709, -1.26);
  shape.lineTo(0.709, 0.16);
  shape.quadraticCurveTo(0, 1.144, -0.709, 0.16);
  shape.closePath();
  hole(shape, 0, 0, 0.345);
  hole(shape, 0, -0.879, 0.308);
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++)
      hole(shape, s * 0.61, -1.125 + i * 0.399, 0.048);
  plate(shape, "casting", 0.963, 0, 0, 0.127, "x");
  for (const y of [0, -0.879]) race(0.963, y, 0.391, 0.336, 0.164, "steel");
  group("plate", 1.817, 2.884, -0.79);
  cage(0.793, 0, 0.238, 0.17, true);
  group("rear", 0, 0.913);
  const cy = -0.88;
  shaft(-0.094, cy, 0.134, 3.798);
  wheel(-1.489, cy, 0.5, 0.236, 0.13, -1);
  for (const [x, r] of gears) wheel(x, cy, 0.878 - r, 0.234, 0.134, -1);
  group("counter", -0.924, -1.284, 0.11);
  for (const s of [-1, 1]) {
    cage(-0.116 + s * 1.737, cy, 0.194, 0.182, true);
    group("lays", -0.924, -1.284 + s * 0.387, 0.11);
  }
  wheel(1.997, cy, 0.377, 0.211, 0.142, -1);
  sync(1.827, cy, 0.292);
  group("reverse", -0.944, 0.631);
  slider(1.671, cy, 0.297);
  group("hub4", -0.944, 0.267);
  shaft(1.86, -0.426, 0.422, 0.725);
  wheel(1.962, -0.426, 0.288, 0.184, 0.136);
  group("idler", -1.626, 1.591, 0.4);
  for (const [i, x] of [-1.094, 0.084, 1.612].entries()) {
    fork(x, 0, 0.401);
    group("forks", 1.772, 0.442, -0.08);
    tracks.at(-1)!.mesh.userData.drive = ["hub2", "hub1", "hub3"][i];
  }
  for (let i = 0; i < 3; i++)
    race(0.116, 0.601, 0.049, 0, 3.856, "polished", 0.115 * i);
  group("forks", 1.772, 0.442, -0.08);
  for (let i = 0; i < 3; i++) {
    const x = 0.26 * i;
    spring(x, 0.756, 0, 0.057, 0.207, "y");
    put(new T.SphereGeometry(0.055, 14, 9), "polished", x, 0.599);
    race(x, 0.599, 0.034, 0, 0.198, "steel", 0.148);
  }
  group("detent", 2.48, 1.391);
  race(-2.08, cy, 0.376, 0.267, 0.175, "casting");
  gear("oxide", -2.076, cy, 0, 0.238, 0.097, 0.135, 9, "x");
  fasteners("x", -1.981, cy, 0, 0.318, 6, 0.037);
  group("pump", -1.045, -2.054);
  return tracks;
}

// AT-3 through AT-7. A cutaway exposes the nested runners and reaction members.
export function makeAutomatic() {
  const {
    tracks,
    group,
    shaft,
    race,
    box,
    turn,
    radial,
    put,
    teeth,
    gear,
    fasteners,
    pack,
    shell,
    cage,
    tube,
  } = gearTools("automatic");
  function runner(x: number, r: number, n: number, hand: number) {
    turn(
      "steel",
      x,
      0,
      [
        [r * 0.34, -0.077],
        [r * 0.7, -0.15],
        [r * 0.97, -0.083],
        [r, 0],
        [r * 0.931, -0.055],
        [r * 0.68, -0.105],
        [r * 0.34, -0.045],
      ],
      "x",
      0,
      62,
    );
    radial(n, (_, s, a) => {
      const g = new T.BoxGeometry(0.139, r * 0.565, 0.014, 3, 7, 1),
        p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const h = p.getY(i) / (r * 0.565);
        p.setXYZ(
          i,
          p.getX(i) + 0.28 * h * h,
          r * 0.652 + p.getY(i),
          p.getZ(i) + hand * r * (0.32 * h + 0.055 * Math.cos(h * 5)),
        );
      }
      g.computeVertexNormals();
      put(g.rotateX(a), "polished", x, 0);
    });
    race(x, 0, 0.35 * r, 0.135, 0.194, "oxide");
  }
  turn(
    "oxide",
    -2.314,
    0,
    [
      [0.133, -0.322],
      [0.559, -0.311],
      [0.808, -0.224],
      [0.869, -0.097],
      [0.869, 0.228],
      [0.84, 0.228],
      [0.835, -0.069],
      [0.765, -0.178],
      [0.473, -0.236],
      [0.133, -0.236],
    ],
    "x",
    0,
    72,
  );
  runner(-2.398, 0.811, 38, 1);
  race(-2.125, 0, 0.881, 0.835, 0.049, "steel");
  fasteners("x", -2.566, 0, 0, 0.671, 6, 0.054);
  box("amber", -2.1, 0.86, 0, 0.009, 0.041, 0.035, 0.002);
  group("converter", 0, -2.629);
  race(-2.332, 0, 0.776, 0.286, 0.042, "steel");
  race(-2.309, 0, 0.749, 0.574, 0.023, "copper");
  for (const r of [0.589, 0.631, 0.691, 0.732])
    race(-2.295, 0, r, r - 0.009, 0.006, "brass");
  group("lockup", 0.124, -1.719);
  runner(-2.167, 0.741, 33, -1);
  box("amber", -2.156, 0.732, 0, 0.018, 0.035, 0.032, 0.002);
  group("turbine", 0.098, -1.173);
  runner(-1.99, 0.384, 17, 1);
  group("stator", 0.046, -0.939);
  race(-1.866, 0, 0.674, 0.416, 0.136, "casting");
  race(-1.866, 0, 0.419, 0.321, 0.112, "oxide");
  fasteners("x", -1.794, 0, 0, 0.581, 10, 0.043);
  group("pump", 1.534, -1.986, -0.233);
  teeth(-1.855, 0, 0.278, 0.142, 0.14, 13);
  group("pump", 1.534, -1.986, -0.233);
  tracks.at(-1)!.mesh.userData.drive = "impellerDrive";
  shaft(-1.49, 0, 0.119, 1.476);
  group("input", -1.144, -1.568);
  // Planet pins and split carriers stay indexed to their respective annuli.
  for (const [x, dx, id, ring, sun, planet] of [
    [-1.298, -0.637, "od", 101, 31, 35],
    [0.907, 0.808, "front", 75, 28, 23],
    [1.583, 1.521, "back", 83, 44, 20],
  ] as const) {
    const pitch = 0.501 / ring,
      R = planet * pitch,
      rs = sun * pitch;
    for (const s of [-1, 1]) {
      race(x + s * 0.129, 0, 0.409, rs + 0.019, 0.045, "steel");
      race(x + s * 0.155, 0, 0.42, 0.389, 0.02, "polished");
    }
    radial(3, (c, s) => {
      const y = (rs + R) * c,
        z = (rs + R) * s;
      teeth(x, y, R, R * 0.43, 0.194, planet, -0.145, "steel", z);
      race(x, y, R * 0.43, 0, 0.342, "polished", z);
      race(x + 0.168, y, R * 0.36, R * 0.18, 0.022, "brass", z);
    });
    group(id, 0, dx);
    teeth(x, 0, 0.565, 0.501, 0.217, ring, -0.145, "steel", 0, true);
    race(x, 0, 0.583, 0.562, 0.119, "oxide");
    group(
      id === "od" ? "annulus" : id === "front" ? "frontRing" : "backRing",
      1.325,
      id === "od" ? dx - 0.506 : dx,
      -0.242,
    );
    teeth(x, 0, rs, 0.104, 0.211, sun, 0.145, "polished");
    group(id === "od" ? "sun" : "shared", -0.958, dx);
  }
  race(1.24, 0, 0.123, 0.089, 0.767, "steel");
  group("shared", -0.958, 1.146);
  for (const [x, id, n, dx, dy] of [
    [-1.594, "c0", 3, -0.977, 0],
    [-1.26, "b0", 3, 0.301, 1.39],
    [-0.543, "c1", 6, -0.118, 0],
    [-0.13, "c2", 5, 0.201, 0],
    [0.281, "b2", 5, 0.455, 0.01],
    [1.583, "b3", 6, 2.249, 0.039],
  ] as const) {
    const r = id === "b3" || id === "b0" ? 0.677 : 0.54,
      w = n * 0.061;
    pack(x, 0, r, r - 0.172, n, w);
    race(x - w / 2 - 0.047, 0, r + 0.024, 0.168, 0.054, "oxide");
    fasteners("x", x - w / 2 - 0.021, 0, 0, 0.282, 8, 0.029);
    group(id, dy, dx);
  }
  for (const [x, dx, id] of [
    [-0.905, -0.397, "f0"],
    [1.247, 1.174, "f2"],
  ] as const) {
    cage(x, 0, 0.354, 0.179);
    race(x, 0, 0.431, 0.398, 0.19, "steel");
    race(x, 0, 0.31, 0.192, 0.194, "oxide");
    group(id, 0, dx);
  }
  shaft(0.08, 0, 0.107, 1.677);
  group("intermediate", -0.86, -0.027);
  shaft(1.942, 0, 0.112, 1.238);
  group("output", -0.938, 2.324);
  shell(0.139, 0, 0.764, 3.32);
  group("case", 2.421, 0.032, -2.066);
  race(2.155, 0, 0.28, 0.117, 0.305, "steel");
  for (const s of [-1, 1]) {
    box("oxide", 2.157, s * 0.281, 0, 0.201, 0.118, 0.271);
    race(2.17, s * 0.305, 0.054, 0, 0.242, "polished");
  }
  group("governor", 0.126, 2.914);
  box("casting", 0, -0.889, 0, 2.17, 0.191, 1.206, 0.079);
  for (let i = 0; i < 9; i++) {
    const x = -0.951 + i * 0.226,
      l = 0.339 + (i % 4) * 0.051;
    sleeveValve(x, l, i);
  }
  function sleeveValve(x: number, l: number, i: number) {
    const sign = i % 2 === 0 ? 1 : -1;
    for (const j of [-1, 1])
      box("steel", x + 0.073 * j, -0.76, 0.016, 0.026, 0.102, l * 2);
    box("casting", x, -0.76, sign * l, 0.164, 0.101, 0.036);
    for (let j = 0; j < 3; j++)
      box("oxide", x, -0.787, (j - 1) * 0.201, 0.116, 0.021, 0.041);
    gear("polished", x, -0.881, 0.612, 0.065, 0.017, 0.041, 8, "z");
  }
  group("valve", -1.004, -0.968, 0.499);
  for (const s of [-1, 1])
    for (const t of [-1, 1])
      race(0.341 * s, -0.739, 0.097, 0.048, 0.062, "seal", 0.289 * t);
  group("gaskets", -1.136, -2.691, 0.315);
  tube("oxide", 0.036, [
    [0.891, -0.79, 0.565],
    [1.268, -0.601, 0.721],
    [1.33, 0.343, 0.621],
    [1.712, 0.557, 0.318],
  ]);
  race(0.896, -0.784, 0.123, 0.034, 0.079, "brass", 0.578);
  group("cable", -1.085, 3.334);
  box("steel", 0, -1.014, 0, 1.334, 0.087, 0.854, 0.042);
  for (let i = 0; i < 22; i++)
    box("brass", -0.59 + i * 0.055, -0.951, 0, 0.021, 0.044, 0.69);
  group("strainer", -1.25, 0.995, 0.114);
  box("oxide", 0, -1.286, 0, 2.315, 0.085, 1.328, 0.04);
  for (const s of [-1, 1]) {
    box("oxide", 0, -1.16, 0.651 * s, 2.352, 0.244, 0.044);
    box("oxide", s * 1.148, -1.16, 0, 0.044, 0.244, 1.299);
    box("seal", s * 0.687, -1.232, 0, 0.282, 0.038, 0.209);
    for (let i = 0; i < 8; i++)
      race(-1.03 + i * 0.295, -1.034, 0.043, 0.022, 0.054, "steel", s * 0.694);
  }
  group("pan", -1.428, 2.249, 0.563);
  race(1.149, -0.622, 0.091, 0, 0.146, "brass", 0.539, 6);
  race(1.298, -0.622, 0.053, 0, 0.177, "seal", 0.539);
  group("sender", -1.419, 2.842);
  return tracks;
}
