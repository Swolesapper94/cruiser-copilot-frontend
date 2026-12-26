import * as T from "three";
import { gearTools } from "./gearTools";
import { tau } from "./machining";

// Both diesel drives are gear driven. Their cam tracks, vane paths and
// outlet plumbing differ. Cut away part of the housing to expose the rotors.
export function makeSteerPump() {
  return vanePump(false);
}
export function makeVacuum() {
  return vanePump(true);
}
function vanePump(vac: boolean) {
  const {
    tracks,
    group,
    race,
    put,
    turn,
    radial,
    tube,
    sleeve,
    teeth,
    fasteners,
    cage,
    spring,
  } = gearTools(vac ? "vacuum" : "steerPump");
  const y = vac ? -0.114 : 0;
  teeth(-1.05, y, 0.733, 0.556, 0.279, 36, 0.485);
  race(-1.05, y, 0.559, 0.112, 0.167, "oxide");
  race(-1.05, y, 0.22, 0.114, 0.327, "steel");
  for (const s of [-1, 1])
    race(-1.05 + s * 0.086, y, 0.498, 0.475, 0.014, "polished");
  group(vac ? "gear" : "drive", 0, -1.297);
  race(-1.304, y, 0.19, 0.097, 0.143, "steel", 0, 6);
  race(-1.215, y, 0.214, 0.108, 0.028, "oxide");
  if (!vac) group("nut", 0, -1.819);
  const key = new T.Shape();
  key.absarc(0, 0, 0.107, Math.PI, tau);
  key.closePath();
  put(
    new T.ExtrudeGeometry(key, { depth: 0.051, bevelEnabled: false }),
    "polished",
    -1.051,
    y + 0.141,
    -0.0255,
  );
  group("key", vac ? 0 : 0.736, -1.893, 0.067);
  turn(
    "casting",
    0,
    y,
    [
      [0.153, -0.902],
      [0.294, -0.902],
      [0.372, -0.671],
      [0.436, -0.491],
      [0.749, -0.435],
      [0.749, -0.294],
      [0.148, -0.294],
    ],
    "x",
  );
  race(-0.47, y, 0.692, 0.418, 0.04, "steel");
  radial(6, (c, s, a) => {
    put(
      new T.BoxGeometry(0.275, 0.213, 0.059).rotateX(a),
      "casting",
      -0.564,
      y + 0.443 * c,
      0.443 * s,
    );
  });
  radial(3, (c, s) => {
    race(-0.357, s * 0.712, 0.134, 0.068, 0.159, "casting", c * 0.712);
  });
  const r = vac ? 0.585 : 0.608;
  turn(
    "casting",
    0,
    0,
    [
      [r, -0.3],
      [0.722, -0.3],
      [0.749, -0.257],
      [0.749, 0.267],
      [0.693, 0.309],
      [r, 0.309],
    ],
    "x",
    0,
    52,
    0.312,
    4.4,
  );
  for (const j of [-1, 1]) race(j * 0.221, 0, 0.77, 0.747, 0.039, "casting");
  group(vac ? "case" : "front", -0.019, -0.834);
  if (vac) race(-0.483, y, 0.582, 0.541, 0.033, "seal");
  else {
    race(-0.854, y, 0.255, 0.115, 0.076, "seal");
    race(-0.894, y, 0.187, 0.153, 0.018, "brass");
  }
  group(vac ? "mount" : "seal", 0, -1.218);
  cage(-0.64, y, 0.288, 0.22, true);
  if (!vac) group("bearing", 0, -1.04);
  for (const u of [-0.78, -0.51])
    turn(
      "oxide",
      u,
      y,
      [
        [0.219, -0.015],
        [0.296, -0.015],
        [0.296, 0.015],
        [0.219, 0.015],
      ],
      "x",
      0,
      43,
      0.18,
      5.88,
    );
  group(vac ? "bearing" : "clips", 0.955, -1.061);
  race(-0.467, y, 0.115, 0, 1.88, "polished");
  teeth(0.042, y, 0.128, 0.112, 0.4, 18);
  for (let i = 0; i < 12; i++)
    race(-1.394 + i * 0.014, y, 0.121, 0.107, 0.006, "steel");
  group("shaft", -0.875, -0.222, 0.453);
  const n = vac ? 3 : 10,
    rr = vac ? 0.414 : 0.385;
  race(0, y, 0.232, 0.132, 0.392, "oxide");
  radial(n, (_, s, a) =>
    turn(
      "steel",
      0,
      y,
      [
        [0.215, -0.204],
        [rr, -0.204],
        [rr, 0.204],
        [0.215, 0.204],
      ],
      "x",
      0,
      21,
      a + 0.059,
      tau / n - 0.118,
    ),
  );
  group("rotor", 0, 0.054);
  radial(n, (c, s, a) => {
    const reach = vac
        ? Math.sqrt(r * r - y * y * c * c) + y * s
        : 0.509 + 0.038 * Math.cos(2 * a),
      p = reach - 0.091;
    put(
      new T.BoxGeometry(0.399, 0.037, 0.19).rotateX(a),
      "polished",
      0,
      y - s * p,
      c * p,
    );
    group(vac ? "blades" : "vanes", -0.225 * s, 0.573, 0.225 * c);
  });
  if (!vac) {
    const cam = new T.Shape(),
      inner = new T.Path();
    cam.absarc(0, 0, 0.612, 0, tau);
    inner.absellipse(0, 0, 0.547, 0.471, 0, tau, true);
    cam.holes.push(inner);
    const m = new T.ExtrudeGeometry(cam, {
      depth: 0.431,
      bevelEnabled: false,
      curveSegments: 42,
    });
    put(m.translate(0, 0, -0.215).rotateY(Math.PI / 2), "steel", 0, 0);
    group("cam", 0.032, 1.264);
    race(0.095, 0.56, 0.041, 0, 0.616, "polished");
    group("dowel", 0.334, 1.509);
    race(0.265, 0, 0.591, 0.137, 0.103, "casting");
    for (const a of [0.523, 3.665])
      turn(
        "oxide",
        0.316,
        0,
        [
          [0.277, 0],
          [0.369, 0],
          [0.369, 0.007],
          [0.277, 0.007],
        ],
        "x",
        0,
        26,
        a,
        1.92,
      );
    race(0.319, 0, 0.201, 0.145, 0.025, "polished");
    group("plate", 0.003, 1.835);
    spring(0.409, 0, 0, 0.153, 0.193);
    group("spring", 0, 2.276);
  } else {
    for (const s of [-1, 1]) race(0.291, 0.531 * s, 0.042, 0, 0.242, "steel");
    group("cover", 0, 1.882);
  }
  race(0.308, 0, 0.693, 0.657, 0.039, "seal");
  if (!vac) race(0.312, 0, 0.252, 0.219, 0.031, "seal");
  group(vac ? "seal" : "joint", 0, vac ? 1.27 : 2.554);
  race(0.414, 0, 0.744, 0.12, 0.187, "casting");
  race(0.511, 0, 0.517, 0, vac ? 0.05 : 0.202, "casting");
  race(vac ? 0.538 : 0.617, 0, 0.265, 0.224, 0.019, "steel");
  radial(3, (c, s) =>
    race(0.41, s * 0.712, 0.119, 0.051, 0.199, "casting", c * 0.712),
  );
  fasteners("x", 0.521, 0, 0, 0.712, 3, 0.093);
  group(vac ? "cover" : "rear", 0, vac ? 1.882 : 3.061);
  if (vac) {
    sleeve("brass", -0.018, 0.861, 0.155, 0.047, 0.32, "y", 0, 6);
    for (let i = 0; i < 4; i++)
      sleeve("steel", -0.018, 1.032 + i * 0.059, 0.103, 0.069, 0.047);
    group("check", 0.597, -0.781);
    tube("seal", 0.108, [
      [-0.018, 1.153, 0],
      [0.069, 1.485, 0],
      [0.613, 1.661, 0.235],
      [1.366, 1.681, 0.293],
    ]);
    sleeve("steel", -0.018, 1.244, 0.128, 0.08, 0.086);
    group("hose", 0.943, -0.693);
    tube("steel", 0.046, [
      [0.439, -0.55, 0.532],
      [0.41, -0.807, 0.574],
      [0.147, -0.866, 0.666],
      [-0.388, -0.803, 0.727],
      [-0.761, -1.187, 0.728],
    ]);
    for (const [u, v, z] of [
      [0.439, -0.55, 0.532],
      [-0.761, -1.187, 0.728],
    ]) {
      sleeve("steel", u, v, 0.141, 0.065, 0.123, "z", z);
      sleeve("copper", u, v, 0.117, 0.063, 0.014, "z", z + 0.072);
      sleeve("steel", u, v, 0.088, 0, 0.077, "z", z + 0.115, 6);
    }
    group("oil", -0.618, 1.823);
  } else {
    turn("oxide", -1.183, 1.655, [
      [0.063, -0.442],
      [0.365, -0.396],
      [0.429, -0.329],
      [0.448, 0.29],
      [0.462, 0.354],
      [0.423, 0.397],
      [0.39, 0.369],
      [0.389, -0.301],
      [0.063, -0.349],
    ]);
    sleeve("steel", -1.183, 1.898, 0.46, 0.431, 0.099);
    sleeve("seal", -1.183, 2.048, 0.431, 0, 0.072);
    sleeve("brass", -1.183, 2.121, 0.108, 0, 0.091, "y", 0, 8);
    group("tank", 0.116, -1.423);
    tube("seal", 0.111, [
      [-1.183, 1.299, 0],
      [-1.078, 0.905, 0],
      [-0.54, 0.921, 0.125],
      [-0.109, 0.881, 0.166],
      [-0.109, 0.599, 0.166],
    ]);
    for (const [x, h, z] of [
      [-1.18, 1.19, 0],
      [-0.109, 0.692, 0.166],
    ])
      sleeve("steel", x, h, 0.131, 0.102, 0.083, "y", z);
    group("inlet", 0.619, -0.771);
    race(0.036, 0.673, 0.2, 0.134, 0.953, "casting", -0.25);
    group("front", -0.019, -0.834);
    race(0.063, 0.673, 0.092, 0.025, 0.487, "polished", -0.25);
    for (const p of [-0.158, -0.084, 0.177, 0.263])
      race(p, 0.673, 0.133, 0.088, 0.054, "steel", -0.25);
    group("valve", 0.684, 0.47, -0.112);
    spring(-0.311, 0.673, -0.25, 0.094, 0.285);
    group("bias", 0.685, 0.125, -0.112);
    race(0.528, 0.673, 0.192, 0, 0.146, "steel", -0.25, 6);
    race(0.442, 0.673, 0.164, 0.123, 0.041, "seal", -0.25);
    group("plug", 0.687, 0.766, -0.112);
    sleeve("steel", 0.264, 0.861, 0.139, 0.062, 0.277, "y", -0.25, 6);
    tube("steel", 0.063, [
      [0.264, 0.976, -0.25],
      [0.301, 1.213, -0.25],
      [0.738, 1.316, -0.203],
      [0.939, 1.265, 0.11],
    ]);
    tube("seal", 0.097, [
      [0.939, 1.265, 0.11],
      [1.093, 1.195, 0.462],
      [1.646, 0.977, 0.436],
      [2.106, 0.921, 0.239],
    ]);
    for (let i = 0; i < 5; i++)
      sleeve(
        "steel",
        0.923 + i * 0.017,
        1.265 - i * 0.005,
        0.123,
        0.069,
        0.045,
        "z",
        0.069 + i * 0.051,
      );
    group("outlet", 1.125, 1.176);
  }
  return tracks;
}

export function makeSteerBox() {
  const {
    tracks,
    group,
    shell,
    race,
    teeth,
    put,
    turn,
    tube,
    box,
    sleeve,
    spring,
    radial,
  } = gearTools("steerBox");
  shell(-0.099, 0, 0.509, 1.764);
  sleeve("casting", 0.19, -0.108, 0.362, 0.29, 1.047, "y", 0.61);
  for (const s of [-1, 1])
    sleeve("casting", 0.19 + s * 0.414, 0.107, 0.116, 0.06, 0.252, "y", 0.61);
  group("housing", 0.029, -1.44);
  teeth(-1.433, 0, 0.12, 0.045, 0.435, 24);
  race(-1.019, 0, 0.161, 0.042, 0.593, "polished");
  for (let i = 0; i < 4; i++) {
    race(-1.182 + i * 0.128, 0, 0.3, 0.159, 0.08);
    race(-1.215 + i * 0.128, 0, 0.306, 0.286, 0.026, "seal");
  }
  group("rotary", 0, -2.14);
  sleeve("steel", -0.83, 0.565, 0.114, 0.057, 0.271, "y", 0, 6);
  tube("oxide", 0.056, [
    [-0.83, 0.688, 0],
    [-0.973, 0.892, 0.104],
    [-1.35, 0.934, 0.226],
    [-1.755, 0.924, 0.338],
  ]);
  group("return", 0.686, -1.546);
  race(0.017, 0, 0.114, 0, 1.471, "polished");
  const helix = (t: number, r: number): [number, number, number] => [
    -0.601 + t * 1.234,
    r * Math.cos(7 * t * tau),
    r * Math.sin(7 * t * tau),
  ];
  tube(
    "steel",
    0.039,
    Array.from({ length: 141 }, (_, i) => helix(i / 140, 0.135)),
  );
  group("worm", 1.194, -0.113);
  for (let i = 0; i < 116; i++)
    put(
      new T.SphereGeometry(0.036, 12, 9),
      "polished",
      ...helix((i + 0.5) / 116, 0.184),
    );
  tube("brass", 0.054, [
    [-0.56, 0.168, 0],
    [-0.483, 0.404, 0],
    [-0.212, 0.454, 0],
    [0.369, 0.451, 0],
    [0.533, 0.385, 0],
    [0.551, 0.164, 0],
  ]);
  group("balls", 1.733, -0.059);
  race(0.029, 0, 0.373, 0.207, 1.011);
  for (let i = 0; i < 5; i++)
    box("polished", -0.281 + 0.156 * i, 0, 0.387, 0.09, 0.335, 0.115);
  group("piston", 0.027, 0.765);
  for (const s of [-1, 1]) {
    race(0.043 + s * 0.434, 0, 0.411, 0.367, 0.049, "seal");
    race(0.043 + s * 0.398, 0, 0.412, 0.369, 0.025, "brass");
  }
  group("rings", 0.038, 1.336);
  const x = 0.19,
    z = 0.661;
  sleeve("polished", x, -0.201, 0.137, 0, 1.336, "y", z);
  sleeve("oxide", x, 0, 0.227, 0.132, 0.351, "y", z);
  for (let i = -2; i <= 2; i++) {
    const a = i * 0.471;
    put(
      new T.BoxGeometry(0.107, 0.321, 0.152).rotateY(-a),
      "steel",
      x + 0.27 * Math.sin(a),
      0,
      z - 0.27 * Math.cos(a),
    );
  }
  radial(25, (c, s) =>
    sleeve(
      "steel",
      x + c * 0.136,
      -0.74,
      0.014,
      0,
      0.249,
      "y",
      z + s * 0.136,
      8,
    ),
  );
  group("sector", 0.107, 2.194);
  for (const s of [-1, 1]) {
    sleeve("steel", x, s * 0.348, 0.223, 0.204, 0.204, "y", z);
    radial(18, (a, b) =>
      sleeve(
        "polished",
        x + 0.171 * a,
        s * 0.348,
        0.029,
        0,
        0.175,
        "y",
        z + 0.171 * b,
        10,
      ),
    );
    group("bearings", 0.107 + s * 0.237, 2.194);
  }
  for (let i = 0; i < 3; i++)
    sleeve(
      i === 1 ? "steel" : "seal",
      x,
      -0.5 - i * 0.043,
      0.24,
      0.14,
      0.036,
      "y",
      z,
    );
  group("seals", -0.365, 2.194);
  sleeve("casting", x, 0.511, 0.373, 0.066, 0.128, "y", z);
  sleeve("seal", x, 0.431, 0.297, 0.265, 0.023, "y", z);
  radial(4, (c, s) =>
    sleeve("steel", x + 0.28 * c, 0.603, 0.065, 0, 0.085, "y", z + 0.28 * s, 6),
  );
  group("cover", 0.579, 2.194);
  sleeve("steel", x, 0.646, 0.063, 0, 0.382, "y", z);
  sleeve("oxide", x, 0.681, 0.128, 0.063, 0.127, "y", z, 6);
  group("adjust", 0.959, 2.194);
  race(-0.878, 0.18, 0.097, 0, 0.259, "polished", 0.355);
  spring(-1.134, 0.18, 0.355, 0.082, 0.213);
  group("plunger", 1.112, -1.627, 0.593);
  race(-1.208, 0.29, 0.178, 0.057, 0.431, "oxide", 0.33);
  race(-1.001, 0.29, 0.188, 0.077, 0.106, "brass", 0.33, 6);
  box("seal", -1.425, 0.438, 0.33, 0.174, 0.224, 0.162);
  group("solenoid", 1.726, -1.433);
  box("casting", -1.627, 0.99, -0.118, 0.709, 0.409, 0.428, 0.049);
  for (let i = 0; i < 9; i++)
    box("steel", -1.927 + i * 0.074, 1.214, -0.118, 0.034, 0.059, 0.377);
  for (const c of [-1, 1]) {
    box("seal", -1.627 + c * 0.16, 0.974, 0.11, 0.222, 0.185, 0.15);
    for (let i = 0; i < 4; i++)
      box(
        "brass",
        -1.702 + c * 0.16 + i * 0.052,
        0.974,
        0.19,
        0.019,
        0.063,
        0.027,
      );
  }
  group("ecu", 1.488, 0.194);
  turn("steel", 0, 1.17, [
    [0.061, -0.262],
    [0.097, -0.262],
    [0.097, -0.094],
    [0.152, -0.094],
    [0.152, 0.064],
    [0.117, 0.064],
    [0.117, 0.234],
    [0.06, 0.234],
  ]);
  tube("seal", 0.031, [
    [0, 1.397, 0],
    [-0.153, 1.515, 0.066],
    [-0.577, 1.43, 0.038],
    [-0.968, 1.079, 0.082],
  ]);
  group("speed", 1.526, 0.612);
  sleeve("oxide", x, -0.818, 0.238, 0.145, 0.148, "y", z);
  tube("oxide", 0.108, [
    [x, -0.818, z + 0.142],
    [x + 0.05, -0.872, z + 0.426],
    [x + 0.111, -1.031, z + 0.661],
    [x + 0.13, -1.054, z + 0.861],
  ]);
  sleeve("oxide", x + 0.13, -1.055, 0.146, 0.062, 0.121, "y", z + 0.922);
  group("pitman", -0.579, 2.197);
  for (const [id, a, b, y, h, d] of [
    ["relay", -1.89, 0.321, -1.267, 1.581, -0.336],
    ["tie", -1.931, 1.914, -1.334, -0.737, -2.011],
  ] as const) {
    race((a + b) / 2, y, 0.073, 0.041, b - a - 0.202, "oxide", h);
    group(id, d, 0.773);
    for (const s of [-1, 1]) {
      const u = s < 0 ? a : b;
      sleeve("steel", u, y, 0.142, 0.073, 0.168, "y", h);
      sleeve("seal", u, y + 0.097, 0.121, 0.065, 0.081, "y", h);
      sleeve("polished", u, y + 0.127, 0.06, 0, 0.353, "y", h);
      group("joints", d, 0.773 + s * 0.364);
      sleeve("steel", u, y + 0.293, 0.102, 0.056, 0.078, "y", h, 6);
      tube("brass", 0.012, [
        [u - 0.131, y + 0.348, h],
        [u + 0.13, y + 0.348, h],
        [u + 0.16, y + 0.314, h],
        [u + 0.094, y + 0.28, h],
      ]);
      group("retainers", d + 0.103, 0.773 + s * 0.364);
      race(u - 0.322 * s, y, 0.112, 0.067, 0.111, "steel", h);
      box("steel", u - 0.322 * s, y + 0.099, h, 0.082, 0.076, 0.079);
      group("clamps", d, 0.766 + s * 0.116);
    }
  }
  race(-0.107, -1.167, 0.135, 0.046, 1.451, "oxide", 0.439);
  race(0.601, -1.167, 0.146, 0.05, 0.066, "steel", 0.439);
  race(0.936, -1.167, 0.056, 0, 0.857, "polished", 0.439);
  group("damper", -1.243, -1.376);
  for (const u of [-0.916, 1.445]) {
    sleeve("oxide", u, -1.167, 0.155, 0.089, 0.171, "y", 0.439);
    sleeve("seal", u, -1.167, 0.092, 0.046, 0.192, "y", 0.439);
  }
  group("hinge", -1.243, -1.376);
  return tracks;
}
