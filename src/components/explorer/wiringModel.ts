import * as T from "three";
import { gearTools } from "./gearTools";
import { tau, type Finish } from "./machining";

// Diagram colours distinguish paths in this model. They are deliberately
// independent of the installed insulation colours and connector pin numbers.
export function wiring(id: string) {
  const m = gearTools(id);
  const { box, sleeve, put, race, tube } = m;
  function plug(x: number, y: number, z: number, f: Finish = "ivory", n = 3) {
    const w = 0.11 * n + 0.088;
    for (const s of [-1, 1]) {
      box(f, x, y + s * 0.109, z, 0.35, 0.044, w);
      box(f, x, y, z + s * (w / 2 - 0.019), 0.35, 0.19, 0.041);
    }
    box(f, x - 0.146, y, z, 0.071, 0.184, w - 0.044);
    for (let i = 0; i < n; i++) {
      const h = z + (i - (n - 1) / 2) * 0.11;
      if (i) box(f, x, y, h - 0.055, 0.291, 0.19, 0.019);
      box("brass", x + 0.007, y, h, 0.238, 0.016, 0.051);
      race(x - 0.185, y, 0.051, 0.019, 0.071, "seal", h, 12);
    }
    box(f, x - 0.04, y + 0.158, z, 0.238, 0.045, 0.122);
    box(f, x + 0.066, y + 0.177, z, 0.045, 0.055, 0.118);
  }
  function strap(x: number, y: number, z: number) {
    sleeve("copper", x, y, 0.13, 0.071, 0.039, "y", z);
    race(x - 0.181, y, 0.076, 0.035, 0.187, "steel", z, 8);
  }
  function relay(x: number, y: number, z: number, f: Finish = "resin") {
    box(f, x, y, z, 0.377, 0.446, 0.329, 0.038);
    box("oxide", x, y - 0.213, z, 0.409, 0.057, 0.359);
    box("steel", x, y + 0.224, z, 0.231, 0.006, 0.141);
    for (const s of [-1, 1])
      for (const j of [-1, 1])
        box(
          "brass",
          x + 0.099 * s,
          y - 0.309,
          z + 0.076 * j,
          0.066,
          0.171,
          0.026,
        );
  }
  function conduit(
    points: [number, number, number][],
    r: number,
    count: number,
  ) {
    tube("seal", r, points);
    const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count,
        p = path.getPointAt(t),
        g = new T.TorusGeometry(r, r * 0.129, 6, 18);
      g.applyQuaternion(
        new T.Quaternion().setFromUnitVectors(
          new T.Vector3(0, 0, 1),
          path.getTangentAt(t),
        ),
      );
      put(g, "resin", p.x, p.y, p.z);
    }
  }
  return { ...m, plug, relay, strap, conduit };
}

export function makeHarness() {
  const { tracks, group, race, tube, box, plug, strap, conduit, put, sleeve } =
    wiring("harness");
  const colours: Finish[] = ["live", "ivory", "slate", "amber", "seal"];
  const pts: [number, number, number][] = [
    [-2.64, 0, 0],
    [-1.83, 0.051, 0.058],
    [-0.687, 0.011, 0.011],
    [0.061, -0.09, 0.017],
    [1.196, -0.066, 0.105],
    [2.109, 0.052, 0.156],
  ];
  for (let i = 0; i < 5; i++)
    tube(
      colours[i],
      0.041,
      pts.map(([x, y, z]) => [
        x,
        y + 0.072 * Math.sin((i * tau) / 5),
        z + 0.072 * Math.cos((i * tau) / 5),
      ]),
    );
  for (const u of [-2.328, -1.092, -0.54, 0.23, 0.975, 1.875])
    race(
      u,
      u < -0.4 ? 0.017 : -0.047,
      0.129,
      0.085,
      0.105,
      "seal",
      u > 1 ? 0.117 : 0.032,
    );
  group("trunk", 0.11);
  conduit(pts, 0.124, 96);
  group("wrap", 0.61);
  for (const x of [-2.24, -0.703, 1.097]) {
    race(x, 0, 0.17, 0.132, 0.116, "resin");
    box("resin", x, -0.167, 0, 0.138, 0.074, 0.163);
    sleeve("seal", x, -0.225, 0.062, 0, 0.152);
    for (let i = 0; i < 3; i++)
      sleeve("resin", x, -0.256 + 0.028 * i, 0.093, 0.04, 0.015);
  }
  group("clips", -0.157);
  for (let i = 0; i < 5; i++)
    race(
      -1.758 + i * 0.06,
      0.038,
      0.225 - 0.012 * i,
      0.107,
      0.044,
      "seal",
      0.04,
    );
  for (const s of [-1, 1])
    race(-1.839 + s * 0.058, 0.038, 0.347, 0.148, 0.066, "seal", 0.04);
  group("grommet", 0.123, -0.199);
  conduit(
    [
      [-2.502, 0, 0],
      [-2.686, 0.343, 0.106],
      [-2.533, 0.877, 0.029],
      [-2.11, 0.989, 0.086],
    ],
    0.075,
    35,
  );
  plug(-1.961, 0.989, 0.086, "ivory", 4);
  group("dash", 0.96, -0.173);
  tube("seal", 0.027, [
    [-2.49, 0.861, 0],
    [-2.389, 1.183, 0.014],
    [-1.89, 1.276, 0.036],
    [-1.564, 1.276, 0.036],
  ]);
  race(-1.481, 1.276, 0.155, 0, 0.197, "resin");
  race(-1.363, 1.276, 0.122, 0, 0.07, "amber");
  group("lamp", 1.129, 0.566);
  tube("seal", 0.059, [
    [-2.419, 0.412, 0],
    [-2.021, 0.499, 0],
    [-1.637, 0.534, 0],
  ]);
  strap(-1.414, 0.531, 0);
  group("earth", 0.769, -0.228);
  tube("seal", 0.081, [
    [0.622, 0.02, 0],
    [0.61, 0.557, 0.051],
    [1.113, 0.913, 0.008],
    [1.652, 0.968, 0],
  ]);
  strap(1.85, 0.965, 0);
  race(1.502, 0.953, 0.098, 0.06, 0.228, "live");
  group("charge", 1.104, 0.807);
  for (const [id, x, y, f] of [
    ["reg", 1.107, 0.637, "slate"],
    ["stop", -0.198, 0.682, "seal"],
    ["trigger", -0.919, -0.753, "resin"],
  ] as const) {
    tube("seal", 0.049, [
      [x - 0.451, 0, 0],
      [x - 0.457, 0.61 * y, 0.048],
      [x - 0.344, y, 0.014],
      [x - 0.092, y, 0],
    ]);
    plug(x, y, 0, f, id === "reg" ? 3 : 1);
    group(id, Math.sign(y) * 0.886, id === "reg" ? 0.18 : 0);
  }
  tube("seal", 0.068, [
    [1.116, 0, 0],
    [1.341, -0.273, 0.123],
    [1.88, -0.622, 0.147],
    [2.452, -0.627, 0.148],
  ]);
  strap(2.679, -0.631, 0.146);
  group("glow", -0.442);
  // Magnified connector study below the trunk. Three independent wire
  // terminations share the same terminal, seal and crimp graph targets.
  const y = -1.17;
  for (let i = 0; i < 3; i++) {
    const z = (i - 1) * 0.219;
    tube(colours[i], 0.071, [
      [0.539, y, z],
      [1.097, y, z],
      [1.358, y + i * 0.037, z * 1.32],
      [1.711, y + i * 0.061, z * 1.673],
    ]);
    for (let j = 0; j < 7; j++)
      race(
        0.509,
        y + 0.027 * Math.cos((j * tau) / 7),
        0.011,
        0,
        0.198,
        "copper",
        z + 0.027 * Math.sin((j * tau) / 7),
        9,
      );
    group("wire", -0.651, 0.702, z * 0.99);
    for (let j = 0; j < 4; j++)
      race(0.482 + 0.056 * j, y, 0.097, 0.051, 0.042, "coating", z);
    group("seal", -0.651, 0.263, z * 0.99);
    for (const u of [0.273, 0.374])
      race(u, y, 0.072, 0.042, 0.091, "brass", z, 8);
    box("brass", 0.176, y - 0.058, z, 0.348, 0.021, 0.102);
    group("crimp", -0.65, 0.135, z * 0.99);
    for (const s of [-1, 1]) {
      box("brass", 0.028, y + 0.069 * s, z, 0.269, 0.019, 0.136);
      box("brass", 0.028, y, z + s * 0.067, 0.261, 0.137, 0.021);
    }
    put(
      new T.BoxGeometry(0.156, 0.02, 0.089).rotateZ(0.276),
      "steel",
      0.049,
      y + 0.082,
      z,
    );
    group("terminal", -0.65, -0.228, z * 0.99);
  }
  for (const s of [-1, 1]) {
    box("ivory", 0.162, y + s * 0.147, 0, 0.674, 0.067, 0.792);
    box("ivory", 0.162, y, s * 0.369, 0.674, 0.286, 0.066);
    box("ivory", 0.148, y, 0.113 * s, 0.65, 0.25, 0.023);
  }
  box("ivory", 0.137, y + 0.211, 0, 0.396, 0.053, 0.194);
  box("ivory", 0.292, y + 0.243, 0, 0.086, 0.062, 0.182);
  group("shell", -0.627, -1.448);
  box("amber", 0.107, y - 0.131, 0, 0.085, 0.067, 0.714);
  for (const s of [-1, 1])
    box("amber", 0.107, y, 0.307 * s, 0.061, 0.267, 0.064);
  group("lock", -1.397, -1.438);
  box("resin", -0.428, y, 0, 0.454, 0.372, 0.782, 0.051);
  for (let i = -1; i <= 1; i++)
    box("brass", -0.132, y, 0.221 * i, 0.363, 0.035, 0.079);
  box("resin", -0.344, y + 0.199, 0, 0.448, 0.077, 0.29);
  group("mate", -0.634, -2.164);
  return tracks;
}

export function makeBattery() {
  const { group, tracks, box, sleeve, tube, put, race, strap } =
    wiring("battery");
  box("oxide", 0, -0.613, 0, 2.852, 0.087, 1.476);
  for (const s of [-1, 1])
    box("oxide", 0, -0.55, s * 0.704, 2.857, 0.122, 0.061);
  group("tray", -1.21, -0.93);
  box("resin", 0, -0.464, 0, 2.577, 0.141, 1.251);
  for (const j of [-1, 1]) {
    box("resin", 0, 0, 0.582 * j, 2.591, 1.017, 0.092);
    box("resin", 1.253 * j, 0, 0, 0.089, 1.013, 1.187);
    for (let i = 0; i < 11; i++)
      box("resin", -1.14 + i * 0.227, -0.074, 0.626 * j, 0.042, 0.844, 0.031);
  }
  for (let i = 0; i < 5; i++)
    box("resin", -0.836 + i * 0.418, 0, 0, 0.036, 0.95, 1.18);
  group("case", -0.882, -0.931);
  for (let i = 0; i < 6; i++) {
    const x = -1.039 + i * 0.416;
    for (let j = -2; j < 3; j++) {
      box(
        j % 2 ? "steel" : "oxide",
        x + j * 0.067,
        -0.024,
        0,
        0.052,
        0.677,
        0.916,
      );
      box(
        "steel",
        x + j * 0.067,
        0.354,
        j % 2 ? 0.285 : -0.285,
        0.04,
        0.091,
        0.077,
      );
    }
  }
  group("plates", 0.278, -0.929);
  for (let i = 0; i < 6; i++)
    for (const j of [-1.5, -0.5, 0.5, 1.5])
      box("ivory", -1.039 + i * 0.416 + j * 0.067, 0, 0, 0.011, 0.664, 0.931);
  group("separators", -0.155, 2.682);
  for (let i = 0; i < 5; i++)
    box(
      "steel",
      -0.839 + i * 0.416,
      0.401,
      i % 2 ? 0.285 : -0.285,
      0.391,
      0.089,
      0.104,
    );
  group("bridges", 0.579, -0.929);
  box("resin", 0, 0.543, 0, 2.649, 0.133, 1.311, 0.036);
  box("seal", 0, 0.612, 0.034, 2.526, 0.032, 0.358);
  group("lid", 0.843, -0.929);
  for (let i = 0; i < 6; i++) {
    const x = -1.05 + i * 0.42;
    sleeve("resin", x, 0.666, 0.138, 0, 0.105, "y", 0, 18);
    box("steel", x, 0.714, 0, 0.161, 0.016, 0.033);
  }
  group("caps", 1.146, -0.929);
  for (const s of [-1, 1]) {
    const x = 1.05 * s;
    sleeve(s > 0 ? "live" : "resin", x, 0.624, 0.167, 0, 0.077, "y", 0.412);
    put(
      new T.CylinderGeometry(0.083, 0.107, 0.161, 32),
      "casting",
      x,
      0.723,
      0.412,
    );
  }
  group("posts", 1.154, -0.931);
  for (const s of [-1, 1]) {
    const x = 1.05 * s;
    sleeve("steel", x, 0.723, 0.151, 0.094, 0.103, "y", 0.412);
    box("steel", x + 0.15 * s, 0.724, 0.412, 0.162, 0.107, 0.181);
    sleeve("polished", x + 0.165 * s, 0.724, 0.048, 0, 0.237, "z", 0.412, 6);
    group(s > 0 ? "positive" : "negative", 1.491, -0.901 + s * 0.227);
  }
  box("live", 1.05, 0.833, 0.412, 0.388, 0.149, 0.331, 0.042);
  box("ivory", 1.05, 0.909, 0.412, 0.125, 0.011, 0.03);
  box("ivory", 1.05, 0.909, 0.412, 0.03, 0.011, 0.125);
  group("boot", 1.716, -0.454);
  for (const s of [-1, 1]) {
    tube("seal", 0.069, [
      [1.264 * s, 0.715, 0.412],
      [1.577 * s, 0.745, 0.306],
      [1.775 * s, 0.535, 0.056],
      [1.76 * s, -0.32, -0.109],
      [1.942 * s, -0.471, -0.131],
      [2.219 * s, -0.472, -0.132],
    ]);
    race(1.371 * s, 0.729, 0.087, 0.047, 0.162, s > 0 ? "live" : "resin", 0.38);
    sleeve("copper", 2.263 * s, -0.477, 0.122, 0.067, 0.039, "y", -0.133);
    group(s > 0 ? "feed" : "ground", 0.857, -0.92 + 0.264 * s);
  }
  for (let i = 0; i < 9; i++)
    tube("copper", 0.012, [
      [-1.546, 0.717, 0.301],
      [-1.741, 0.416, 0.569 + i * 0.023],
      [-1.94, 0.115, 0.642 + i * 0.023],
      [-2.126, 0.018, 0.709],
    ]);
  strap(-1.508, 0.719, 0.276);
  strap(-2.126, 0.018, 0.709);
  group("bond", -1.487, 4.743, 0.12);
  box("oxide", 0, 0.799, 0, 0.158, 0.066, 1.535);
  group("clamp", 1.396, 2.782);
  for (const s of [-1, 1]) {
    tube("steel", 0.029, [
      [0, 0.942, s * 0.733],
      [0, -0.51, s * 0.733],
      [0, -0.628, s * 0.739],
      [0, -0.636, s * 0.595],
    ]);
    sleeve("steel", 0, 0.874, 0.071, 0.025, 0.084, "y", s * 0.729, 6);
  }
  group("hooks", 1.281, 2.782);
  return tracks;
}
