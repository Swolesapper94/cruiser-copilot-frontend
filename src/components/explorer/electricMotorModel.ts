import * as T from "three";
import { gearTools } from "./gearTools";
import { tau } from "./machining";

// Parallel shafts in the starter. X is the drive axis in both machines.
// Tooth counts, winding pitches and separation distances are illustrative.
export function makeStarter() {
  const {
    tracks,
    group,
    race,
    put,
    teeth,
    cage,
    tube,
    box,
    radial,
    spring,
    turn,
    fasteners,
  } = gearTools("starter");
  const y = 0.685,
    h = -0.49;
  race(-0.176, y, 0.539, 0.438, 1.411, "oxide");
  for (const s of [-1, 1])
    race(-0.177 + s * 0.654, y, 0.551, 0.441, 0.057, "steel");
  radial(4, (c, s, a) => {
    put(
      new T.BoxGeometry(0.811, 0.104, 0.267).rotateX(a),
      "steel",
      -0.083,
      y + c * 0.415,
      s * 0.415,
    );
    for (let j = 0; j < 4; j++)
      turn(
        "copper",
        -0.079,
        y,
        [
          [0.404, -0.465 + j * 0.019],
          [0.46, -0.465 + j * 0.019],
          [0.46, 0.465 - j * 0.019],
          [0.404, 0.465 - j * 0.019],
        ],
        "x",
        0,
        12,
        a + 1.13,
        0.86,
      );
  });
  group("field", 0.582, -0.311, -0.271);
  race(-0.041, y, 0.086, 0, 1.914, "polished");
  race(-0.028, y, 0.296, 0.085, 0.743, "steel");
  radial(20, (c, s, a) =>
    put(
      new T.BoxGeometry(0.765, 0.053, 0.069).rotateX(a),
      "oxide",
      -0.028,
      y + c * 0.296,
      s * 0.296,
    ),
  );
  teeth(0.804, y, 0.155, 0.078, 0.196, 12);
  box("amber", 0.346, y + 0.238, 0, 0.011, 0.077, 0.028, 0.003);
  group("armature", 0.087, 0.292, 0.934);
  radial(20, (c, s, a) => {
    const point = (
      x: number,
      b: number,
      r: number,
    ): [number, number, number] => [
      x,
      y + Math.cos(a + b) * r,
      Math.sin(a + b) * r,
    ];
    tube("copper", 0.024, [
      point(-0.74, 0.62, 0.124),
      point(-0.51, 0.22, 0.257),
      point(-0.368, 0, 0.301),
      point(0.32, 0, 0.301),
      point(0.457, 0.284, 0.263),
      point(0.513, 0.863, 0.155),
      point(0.459, 1.422, 0.259),
      point(0.31, 1.69, 0.289),
    ]);
  });
  group("windings", -0.418, -0.121, 2.124);
  race(-0.676, y, 0.144, 0.079, 0.246, "resin");
  radial(28, (_, s, a) =>
    turn(
      "copper",
      -0.676,
      y,
      [
        [0.139, -0.133],
        [0.185, -0.133],
        [0.185, 0.133],
        [0.139, 0.133],
      ],
      "x",
      0,
      5,
      a,
      0.204,
    ),
  );
  group("commutator", 0.087, -0.015, 0.934);
  for (const j of [-1, 1]) {
    cage(j < 0 ? -0.932 : 0.59, y, 0.143, 0.143, true);
    group(j < 0 ? "rear" : "front", 0.087, j < 0 ? -0.379 : 0.78, 0.934);
  }
  race(-0.819, y, 0.415, 0.205, 0.063, "resin");
  radial(4, (c, s, a) =>
    put(
      new T.BoxGeometry(0.197, 0.184, 0.154).rotateX(a),
      "brass",
      -0.672,
      y + c * 0.316,
      s * 0.316,
    ),
  );
  group("brushes", 0.412, -1.356);
  radial(4, (c, s, a) => {
    put(
      new T.BoxGeometry(0.124, 0.157, 0.107).rotateX(a),
      "seal",
      -0.671,
      y + c * 0.259,
      s * 0.259,
    );
    tube("copper", 0.019, [
      [-0.628, y + c * 0.29, 0.29 * s],
      [-0.484, y + c * 0.374, 0.374 * s],
      [-0.551, y + c * 0.397, 0.39 * s + 0.111],
    ]);
    group("carbon", 0.431 + 0.247 * c, -1.088, 0.247 * s);
    put(
      new T.TorusGeometry(0.069, 0.014, 8, 20, 4.95)
        .rotateY(Math.PI / 2)
        .rotateX(a),
      "steel",
      -0.641,
      y + c * 0.397,
      s * 0.397,
    );
    group("springs", 0.429 + 0.456 * c, -1.214, 0.454 * s);
  });
  turn(
    "casting",
    -1.01,
    y,
    [
      [0.092, -0.171],
      [0.212, -0.171],
      [0.334, -0.079],
      [0.506, 0.027],
      [0.543, 0.065],
      [0.543, 0.124],
      [0.429, 0.124],
      [0.191, -0.089],
      [0.092, -0.104],
    ],
    "x",
  );
  race(-1.178, y, 0.159, 0.062, 0.042, "seal");
  for (const s of [-1, 1])
    race(-1.104, y + s * 0.298, 0.068, 0, 0.123, "steel", 0, 6);
  group("cap", 0.438, -1.964);
  for (const s of [-1, 1]) {
    race(-0.096, y, 0.024, 0, 1.962, "polished", s * 0.49);
    race(-1.053, y, 0.07, 0, 0.081, "steel", s * 0.49, 6);
    race(-0.983, y, 0.079, 0.02, 0.023, "seal", s * 0.49);
  }
  group("bolts", 1.676, -0.76);
  const iy = 0.261;
  teeth(0.804, iy, 0.266, 0.096, 0.186, 20, 0, "steel", 0, false, 0.5);
  box("amber", 0.902, iy + 0.19, 0, 0.008, 0.071, 0.024, 0.003);
  group("idler", 0.204, 1.361, 0.154);
  cage(0.804, iy, 0.079, 0.158);
  group("rollers", 0.431, 1.662, 0.639);
  race(0.689, iy, 0.216, 0.071, 0.021, "steel");
  group("washer", 0.22, 1.149);
  race(0.539, h, 0.087, 0, 1.654, "polished");
  teeth(1.208, h, 0.12, 0.083, 0.447, 13);
  group("shaft", -1.253, 0.136);
  race(0.634, h, 0.325, 0.128, 0.389, "oxide");
  teeth(0.804, h, 0.481, 0.311, 0.202, 36);
  for (const u of [0.456, 0.521, 0.881])
    race(u, h, 0.344, 0.11, 0.052, "steel");
  box("amber", 0.913, h + 0.399, 0, 0.009, 0.085, 0.028, 0.003);
  group("clutch", -0.45, 0.439);
  spring(0.283, h, 0, 0.169, 0.283);
  group("spring", -0.369, -0.054);
  turn(
    "casting",
    0.991,
    h,
    [
      [0.134, -0.072],
      [0.546, -0.072],
      [0.611, -0.044],
      [0.611, 0.051],
      [0.38, 0.128],
      [0.256, 0.214],
      [0.223, 0.411],
      [0.121, 0.411],
    ],
    "x",
  );
  race(0.995, y, 0.541, 0.162, 0.154, "casting");
  box("casting", 0.98, 0.137, 0, 0.143, 0.58, 0.811, 0.059);
  for (const s of [-1, 1]) {
    race(1.004, h, 0.154, 0.074, 0.189, "casting", s * 0.644);
    box("casting", 1.016, h, s * 0.521, 0.126, 0.23, 0.223);
  }
  fasteners("x", 1.068, y, 0, 0.423, 3, 0.052);
  for (let i = 0; i < 6; i++)
    put(
      new T.BoxGeometry(0.149, 0.265, 0.043).rotateX((i * tau) / 6),
      "casting",
      1.118,
      h + 0.353 * Math.cos((i * tau) / 6),
      0.353 * Math.sin((i * tau) / 6),
    );
  race(0.719, y, 0.533, 0.464, 0.411, "casting");
  turn(
    "casting",
    0,
    h,
    [
      [0.23, -0.189],
      [0.394, -0.189],
      [0.424, 0.267],
      [0.559, 0.488],
      [0.56, 0.943],
      [0.508, 0.943],
      [0.508, 0.517],
      [0.335, 0.307],
      [0.221, 0.245],
    ],
    "x",
  );
  for (const s of [-1, 1]) {
    box("casting", 0.775, 0.129, s * 0.284, 0.473, 0.476, 0.129, 0.044);
    race(0.429, h, 0.098, 0.042, 0.842, "casting", s * 0.437);
    race(0.006, h, 0.077, 0, 0.115, "steel", s * 0.437, 6);
  }
  group("nose", 0.166, 2.31, -0.473);
  spring(1.202, h, 0, 0.145, 0.246);
  group("buffer", -0.703, 1.131, 0.764);
  race(1.337, h, 0.176, 0.095, 0.041, "steel");
  group("retainer", -0.702, 1.336, 0.764);
  teeth(1.478, h, 0.233, 0.104, 0.224, 11, 0.046);
  group("pinion", -0.702, 1.644, 0.764);
  race(1.623, h, 0.169, 0.086, 0.066, "steel");
  turn(
    "oxide",
    1.671,
    h,
    [
      [0.079, -0.014],
      [0.132, -0.014],
      [0.132, 0.014],
      [0.079, 0.014],
    ],
    "x",
    0,
    30,
    0.186,
    5.891,
  );
  group("collar", -0.702, 1.907, 0.764);
  race(-0.654, h, 0.401, 0.231, 0.938, "steel");
  for (const s of [-1, 1])
    race(-0.654 + s * 0.453, h, 0.423, 0.194, 0.073, "oxide");
  race(-1.219, h, 0.358, 0.107, 0.218, "resin");
  fasteners("x", -1.365, h, 0, 0.272, 3, 0.039);
  group("switch", -0.452, -1.395);
  for (const s of [-1, 1]) {
    const z = 0.192 * s;
    race(-1.126, h, 0.082, 0, 0.518, "copper", z);
    race(-1.077, h, 0.104, 0, 0.091, "brass", z, 6);
  }
  group("contacts", -0.342, -1.783, 0.031);
  race(-0.979, h, 0.271, 0.08, 0.043, "copper");
  group("contacts", -0.342, -1.783, 0.031);
  tracks.at(-1)!.mesh.userData.drive = "bridge";
  race(-1.404, h, 0.105, 0.05, 0.128, "brass", 0.192, 6);
  for (let i = 0; i < 6; i++)
    race(-1.481 - i * 0.019, h, 0.065, 0, 0.012, "copper", 0.192);
  group("b", -0.354, -2.074, 0.276);
  box("resin", -1.385, h + 0.156, -0.209, 0.162, 0.124, 0.139);
  box("brass", -1.508, h + 0.156, -0.209, 0.167, 0.024, 0.075);
  group("s", -0.089, -2.055, -0.176);
  race(-0.672, h, 0.176, 0, 0.573, "polished");
  race(-0.412, h, 0.087, 0, 0.427, "steel");
  group("plunger", -0.477, -1.001);
  spring(-0.227, h, 0, 0.137, 0.406);
  group("return", -0.452, -0.819);
  put(new T.SphereGeometry(0.083, 20, 14), "polished", -0.145, h, 0);
  group("ball", -0.442, -0.517);
  return tracks;
}

export function makeAlternator() {
  const {
    group,
    tracks,
    radial,
    race,
    turn,
    box,
    put,
    cage,
    tube,
    spring,
    fasteners,
  } = gearTools("alternator");
  for (const s of [-1, 1]) {
    const x = s * 0.416;
    race(x, 0, 0.752, 0.692, 0.328, "casting");
    race(x + s * 0.171, 0, 0.757, 0.625, 0.068, "casting");
    race(x + s * 0.204, 0, 0.312, 0.183, 0.112, "casting");
    radial(14, (c, sn, a) => {
      put(
        new T.BoxGeometry(0.094, 0.398, 0.063).rotateX(a + 0.139),
        "casting",
        x + s * 0.173,
        c * 0.469,
        0.469 * sn,
      );
      put(
        new T.BoxGeometry(0.284, 0.062, 0.044).rotateX(a),
        "casting",
        x,
        0.749 * c,
        0.749 * sn,
      );
    });
    for (const side of [-1, 1]) {
      race(x, -0.57, 0.126, 0.069, 0.312, "casting", side * 0.57);
      race(x + s * 0.17, -0.57, 0.092, 0.056, 0.021, "polished", side * 0.57);
    }
    race(x, 0.817, 0.155, 0.084, 0.21, "casting");
    if (s === 1) fasteners("x", 0.663, 0, 0, 0.688, 4, 0.063);
    group(s < 0 ? "frame" : "end", 0.214, s < 0 ? -1.711 : 1.319);
    cage(x + s * 0.185, 0, 0.168, 0.149, true);
    group(s < 0 ? "front" : "rear", -0.682, s < 0 ? -1.457 : 1.297, 0.233);
  }
  race(-0.499, 0, 0.292, 0.131, 0.027, "steel");
  fasteners("x", -0.478, 0, 0, 0.235, 4, 0.037);
  group("retainer", -0.697, -1.209, 0.257);
  turn(
    "steel",
    -0.838,
    0,
    [
      [0.088, -0.185],
      [0.412, -0.185],
      [0.416, -0.152],
      [0.292, -0.111],
      [0.292, -0.068],
      [0.416, -0.025],
      [0.416, 0.022],
      [0.292, 0.069],
      [0.292, 0.11],
      [0.416, 0.151],
      [0.412, 0.183],
      [0.088, 0.183],
    ],
    "x",
  );
  race(-0.837, 0, 0.157, 0.087, 0.414, "oxide");
  // Witness mark on the face keeps a turned, otherwise symmetric pulley legible.
  box("amber", -1.0266, 0.332, 0, 0.008, 0.108, 0.024, 0.002);
  box("amber", -0.651, 0.332, 0, 0.008, 0.108, 0.028, 0.002);
  group("pulley", 0.167, -2.387);
  race(-1.112, 0, 0.169, 0.072, 0.098, "steel", 0, 6);
  race(-1.049, 0, 0.186, 0.082, 0.024, "polished");
  group("nut", 0.17, -2.672);
  for (const x of [-0.932, -0.748]) {
    turn(
      "seal",
      x,
      0,
      [
        [0.313, -0.034],
        [0.395, -0.055],
        [0.395, 0.055],
        [0.313, 0.034],
      ],
      "x",
      0,
      32,
      -Math.PI,
      Math.PI,
    );
    for (const z of [-0.352, 0.352])
      box("seal", x, -0.559, z, 0.103, 1.137, 0.08, 0.01);
  }
  group("belts", -0.828, -2.369);
  // Small printed registration bars follow arc length around the two belts.
  for (let i = 0; i < 5; i++) {
    for (const x of [-0.932, -0.748])
      for (const k of [0, 0.029])
        box("ivory", x, 0.396, k, 0.084, 0.006, 0.011, 0.002);
    group("belts", -0.828, -2.369);
    tracks.at(-1)!.mesh.userData.drive = "belt";
    tracks.at(-1)!.mesh.userData.spacing = i / 5;
  }
  race(0, 0, 0.718, 0.559, 0.504, "oxide");
  for (let j = 0; j < 11; j++)
    race(-0.239 + j * 0.047, 0, 0.733, 0.703, 0.019, "steel");
  radial(24, (c, s, a) =>
    put(
      new T.BoxGeometry(0.487, 0.07, 0.086).rotateX(a),
      "steel",
      0,
      0.535 * c,
      0.535 * s,
    ),
  );
  group("stator", 0.36, -1.114);
  radial(24, (_, s, a) => {
    for (const k of [0, 0.031]) {
      const p = (x: number, b: number, r: number): [number, number, number] => [
        x,
        r * Math.cos(a + b),
        r * Math.sin(a + b),
      ];
      tube("copper", 0.021, [
        p(-0.312, -0.03, 0.55 + k),
        p(0.231, 0, 0.55 + k),
        p(0.341, 0.086, 0.54 + k),
        p(0.378, 0.231, 0.529 + k),
        p(0.323, 0.449, 0.533 + k),
        p(0.231, 0.524, 0.55 + k),
        p(-0.229, 0.524, 0.55 + k),
        p(-0.336, 0.393, 0.54 + k),
        p(-0.361, 0.18, 0.54 + k),
        p(-0.312, -0.03, 0.55 + k),
      ]);
    }
  });
  group("windings", 1.081, 0.237);
  race(0, 0, 0.091, 0, 2.28, "polished");
  for (const s of [-1, 1]) {
    race(s * 0.297, 0, 0.433, 0.086, 0.107, "steel");
    radial(6, (_, sn, a) => {
      const angle = a + (s > 0 ? 0 : tau / 12);
      const sh = new T.Shape();
      sh.moveTo(s * 0.32, -0.143);
      sh.lineTo(s * 0.32, 0.143);
      sh.lineTo(-s * 0.232, 0.051);
      sh.lineTo(-s * 0.232, -0.051);
      sh.closePath();
      const g = new T.ExtrudeGeometry(sh, {
        depth: 0.121,
        bevelSize: 0.011,
        bevelThickness: 0.008,
        bevelSegments: 2,
      });
      put(g.translate(0, 0, 0.334).rotateX(angle), "steel", 0, 0);
      put(
        new T.BoxGeometry(0.077, 0.187, 0.028).rotateX(angle + 0.218),
        "casting",
        s * 0.389,
        0.287 * Math.cos(angle),
        0.287 * Math.sin(angle),
      );
    });
  }
  box("amber", -0.354, 0.394, 0, 0.012, 0.056, 0.043, 0.003);
  box("amber", 0.355, 0.369, 0, 0.014, 0.094, 0.044, 0.003);
  group("rotor", -0.539, 0.081, 0.242);
  for (let i = 0; i < 11; i++)
    race(-0.203 + i * 0.041, 0, 0.313, 0.194, 0.037, "copper");
  group("field", -1.378, 0.328, 0.355);
  for (const s of [-1, 1])
    race(0.872 + 0.058 * s, 0, 0.15, 0.09, 0.092, "copper");
  group("rings", -0.51, 0.724, 0.243);
  for (const s of [-1, 1]) {
    race(0.684, 0.366, 0.074, 0.031, 0.101, "seal", 0.408 * s);
    race(0.684, -0.417, 0.074, 0.031, 0.101, "seal", 0.37 * s);
  }
  group("insulators", 0.241, 1.655);
  race(0.707, 0, 0.658, 0.49, 0.029, "seal");
  group("seal", 0.2, 1.843);
  const arc = (x: number, r: number, b: number, w: number) =>
    turn(
      "casting",
      x,
      0,
      [
        [b, -w],
        [r, -w],
        [r, w],
        [b, w],
      ],
      "x",
      0,
      54,
      -0.52,
      4.18,
    );
  arc(0.766, 0.655, 0.372, 0.069);
  for (let i = 0; i < 24; i++) {
    const a = -0.515 + i * 0.18;
    put(
      new T.BoxGeometry(0.112, 0.061, 0.204).rotateX(a),
      "steel",
      0.866,
      -0.528 * Math.sin(a),
      0.528 * Math.cos(a),
    );
  }
  group("rectifier", 0.24, 2.134);
  for (let i = 0; i < 8; i++) {
    const a = -0.233 + i * 0.497;
    race(
      0.811,
      -0.536 * Math.sin(a),
      0.079,
      0,
      0.092,
      "oxide",
      0.536 * Math.cos(a),
    );
    race(
      0.866,
      -0.536 * Math.sin(a),
      0.049,
      0,
      0.027,
      "copper",
      0.536 * Math.cos(a),
    );
  }
  group("diodes", 0.272, 2.551);
  box("resin", 0.799, 0.411, 0, 0.179, 0.361, 0.583, 0.048);
  for (let i = 0; i < 8; i++)
    box("casting", 0.908, 0.399, -0.211 + i * 0.061, 0.091, 0.224, 0.033);
  group("regulator", 1.284, 1.296);
  for (const [k, z] of [
    ["sense", -0.112],
    ["ign", 0],
    ["lamp", 0.112],
  ] as const) {
    box("brass", 0.829, 0.662, z, 0.088, 0.181, 0.027);
    group(k, 1.358, 1.294, z * 1.2);
  }
  box("resin", 0.861, 0.237, 0, 0.238, 0.201, 0.233);
  group("holder", -0.981, 1.651);
  box("ivory", 0.872, 0.212, 0, 0.221, 0.201, 0.136);
  for (const s of [-1, 1])
    box("seal", 0.872 + s * 0.054, 0.131, 0, 0.073, 0.115, 0.08);
  group("brushA", -1.345, 1.62);
  for (const s of [-1, 1]) {
    spring(0.872 + s * 0.052, 0.319, 0, 0.032, 0.123, "y");
    group("springs", -1.227, 2.037);
    box("seal", 0.872 + s * 0.052, 0.182, 0, 0.072, 0.149, 0.077);
    group("brushB", -1.575, 2.037);
  }
  box("oxide", 0.991, 0.223, 0, 0.05, 0.26, 0.261);
  group("shield", -1.142, 1.282, 0.194);
  race(0.805, 0, 0.059, 0, 0.502, "brass", 0.621);
  race(1.067, 0, 0.116, 0.046, 0.079, "steel", 0.621, 6);
  group("output", 0.031, 2.918, 0.433);
  race(0.971, 0, 0.126, 0.058, 0.138, "resin", 0.621);
  group("bush", -0.219, 3.115, 0.424);
  box("resin", 0.811, 0.178, -0.559, 0.113, 0.228, 0.163);
  tube("seal", 0.018, [
    [0.815, 0.211, -0.552],
    [0.958, 0.37, -0.283],
    [1.042, 0.388, 0.421],
    [1.056, 0, 0.627],
  ]);
  group("condenser", 0.946, 2.221, -0.147);
  race(0.838, 0, 0.727, 0.688, 0.385, "steel");
  race(1.021, 0, 0.699, 0.507, 0.048, "casting");
  race(1.021, 0, 0.364, 0.243, 0.049, "casting");
  radial(16, (c, s, a) =>
    put(
      new T.BoxGeometry(0.048, 0.211, 0.048).rotateX(a),
      "casting",
      1.02,
      0.436 * c,
      0.436 * s,
    ),
  );
  fasteners("x", 1.064, 0, 0, 0.621, 3, 0.072);
  group("cover", 0.24, 3.334);
  return tracks;
}
