import * as T from "three";
import { gearTools } from "./gearTools";
import { spiralTeeth } from "./axleModel";
import { tau } from "./machining";

export function makeRear() {
  const m = gearTools("rearDiff");
  const {
    tracks,
    group,
    turn,
    race,
    box,
    sleeve,
    fasteners,
    rollers,
    put,
    gear,
    shaft,
    slider,
    fork,
    teeth,
    spring,
    radial,
  } = m;
  const y = -0.244;
  turn(
    "casting",
    0,
    0,
    [
      [1.104, -0.116],
      [1.148, 0.031],
      [1.092, 0.108],
      [0.903, 0.112],
      [0.494, 0.637],
      [0.399, 1.328],
      [0.294, 1.326],
      [0.31, 0.636],
      [0.862, -0.111],
    ],
    "z",
    0,
    64,
  );
  sleeve("oxide", 0, y, 0.444, 0.317, 0.797, "z", 1.067);
  radial(12, (c, s, a) => {
    sleeve("polished", c * 1.024, s * 1.024, 0.078, 0.041, 0.208, "z");
    put(
      new T.BoxGeometry(0.68, 0.051, 0.085).rotateY(0.71).rotateZ(a),
      "casting",
      0.663 * c,
      0.663 * s,
      0.358,
    );
  });
  for (const s of [-1, 1]) {
    sleeve("casting", s * 0.515, 0.351, 0.169, 0.063, 0.25, "z", 0.449);
    sleeve("oxide", s * 0.515, 0.351, 0.097, 0.01, 0.048, "z", 0.58, 6);
  }
  group("housing", 1.816, -2.429, -2.182);
  sleeve("steel", 0, y, 0.145, 0, 1.524, "z", 1.092);
  turn(
    "oxide",
    0,
    y,
    [
      [0.099, 0.416],
      [0.169, 0.417],
      [0.252, 0.697],
      [0.092, 0.697],
    ],
    "z",
  );
  spiralTeeth(m, y, 12, false);
  for (let i = 0; i < 10; i++)
    sleeve("polished", 0, y, 0.152, 0.123, 0.012, "z", 1.631 + i * 0.025);
  group("pinion", -1.069, 1.435, 0.417);
  for (const [id, z, r, dx, dz] of [
    ["front", 1.292, 0.228, -0.327, 1.945],
    ["rear", 0.813, 0.267, 0.47, 1.104],
  ] as const) {
    rollers(0, y, z, r, "z");
    sleeve("steel", 0, y, r * 1.32, r * 1.059, 0.146, "z", z);
    group(id, -1.196, dx, dz);
  }
  sleeve("brass", 0, y, 0.264, 0.149, 0.049, "z", 0.723);
  group("depth", -1.164, 0.812, 0.913);
  sleeve("oxide", 0, y, 0.186, 0.146, 0.316, "z", 1.052);
  group("spacer", -1.206, 0.098, 1.489);
  sleeve("seal", 0, y, 0.336, 0.218, 0.145, "z", 1.473);
  sleeve("steel", 0, y, 0.403, 0.211, 0.037, "z", 1.564);
  group("seal", -1.202, -0.731, 2.356);
  sleeve("steel", 0, y, 0.477, 0.149, 0.134, "z", 1.769);
  sleeve("oxide", 0, y, 0.224, 0.141, 0.394, "z", 1.608);
  fasteners("z", 0, y, 1.861, 0.372, 4, 0.07);
  group("flange", -1.216, -1.322, 2.993);
  sleeve("polished", 0, y, 0.228, 0.143, 0.034, "z", 1.871);
  sleeve("steel", 0, y, 0.193, 0.128, 0.149, "z", 1.969, 6);
  group("nut", -1.207, -1.78, 3.606);
  turn(
    "oxide",
    0,
    0,
    [
      [0.423, -0.398],
      [0.876, -0.398],
      [0.887, -0.302],
      [0.581, -0.211],
      [0.423, -0.211],
    ],
    "x",
    0,
    64,
  );
  spiralTeeth(m, y, 46, true);
  race(-0.277, 0, 0.716, 0.416, 0.201, "oxide");
  group("ring", 0.047, -1.416);
  fasteners("x", -0.154, 0, 0, 0.521, 12, 0.048);
  radial(12, (c, s) =>
    race(-0.29, c * 0.521, 0.026, 0, 0.263, "steel", s * 0.521, 12),
  );
  group("bolts", 0.048, -0.993);
  for (const s of [-1, 1]) {
    race(s * 0.382, 0, 0.462, 0.123, 0.108, "oxide");
    race(s * 0.541, 0, 0.202, 0.117, 0.26, "steel");
    box("oxide", 0, s * 0.389, 0, 0.731, 0.176, 0.227, 0.076);
  }
  race(-0.378, 0, 0.566, 0.369, 0.087, "steel");
  fasteners("x", 0.448, 0, 0, 0.382, 8, 0.041);
  group("case", 1.305, -0.114, -0.923);
  for (const s of [-1, 1]) {
    const x = s * 0.618;
    rollers(x, 0, 0, 0.298, "x", s);
    group("cones", 0.069, s * 2.019);
    race(x, 0, 0.393, 0.333, 0.176);
    group("cups", 0.069, s * 2.446);
    turn(
      "casting",
      x,
      0,
      [
        [0.396, -0.112],
        [0.508, -0.112],
        [0.508, 0.112],
        [0.396, 0.112],
      ],
      "x",
      0,
      28,
      Math.PI,
      Math.PI,
    );
    for (const h of [-1, 1]) {
      box("casting", x, 0.05, h * 0.449, 0.211, 0.157, 0.178);
      sleeve("steel", x, 0.184, 0.074, 0, 0.36, "y", h * 0.455, 6);
      sleeve("polished", x, 0.134, 0.093, 0.03, 0.046, "y", h * 0.455);
    }
    group("caps", 1.011, s * 2.083, -0.496);
    teeth(s * 0.784, 0, 0.389, 0.272, 0.086, 16, 0, "oxide");
    for (let i = 0; i < 4; i++)
      race(s * (0.716 + i * 0.016), 0, 0.399, 0.335, 0.009, "polished");
    box("steel", s * 0.784, 0.403, 0, 0.167, 0.104, 0.127);
    group("adjust", 0.064, s * 2.732);
    race(s * 0.761, 0, 0.391, 0.296, 0.065, "steel");
    group("plates", 0.061, s * 3.112);
    gear("steel", s * 0.214, 0, 0, 0.219, 0.107, 0.143, 16, "x");
    race(s * 0.285, 0, 0.187, 0.108, 0.062, "oxide");
    group(s === -1 ? "left" : "right", 0.053, s * 0.421);
    race(s * 0.341, 0, 0.265, 0.102, 0.032, "brass");
    group("washers", 0.073, s * 0.664);
    shaft(s * 0.848, 0, 0.105, 1.359);
    group("axle", -1.366, s * 2.491, 0.24);
    for (let i = 0; i < 3; i++) {
      const u = s * (0.284 + i * 0.04);
      gear("steel", u, 0, 0, 0.287, 0.112, 0.019, 12, "x");
      race(u + s * 0.02, 0, 0.287, 0.131, 0.018, "copper");
    }
    race(s * 0.263, 0, 0.29, 0.124, 0.018, "copper");
    group("clutches", -0.909, s * 0.457, 0.177);
    race(s * 0.397, 0, 0.283, 0.119, 0.024, "steel");
    group("shims", -0.917, s * 0.838, 0.182);
    spring(0, 0.084 * s, 0, 0.067, 0.294);
    race(0.155 * s, 0, 0.173, 0.021, 0.035, "steel");
    group("springs", -0.95, 0, 0.162);
  }
  sleeve("polished", 0, 0, 0.051, 0, 0.838);
  race(0, 0.367, 0.017, 0, 0.242, "oxide");
  group("shaft", 0.067, 0);
  for (const s of [-1, 1]) {
    gear("steel", 0, 0.213 * s, 0, 0.176, 0.053, 0.129, 13, "y");
    sleeve("brass", 0, 0.303 * s, 0.132, 0.043, 0.022);
  }
  group("spiders", 0.035, 0);
  sleeve("polished", 0, 0, 0.048, 0, 0.839);
  sleeve("polished", 0, 0, 0.049, 0, 0.787, "z");
  group("cross", 1.2, 0.871, -0.496);
  for (const s of [-1, 1])
    gear("steel", 0, 0, 0.205 * s, 0.167, 0.051, 0.139, 13, "z");
  group("extra", 1.11, 0.924, -0.114);
  sleeve("polished", 0, 0, 0.05, 0, 0.712);
  sleeve("polished", 0, 0, 0.052, 0, 0.711, "z");
  race(0, 0, 0.161, 0.098, 0.146, "oxide");
  group("lsdSpider", -1.012, -1.708, 0.291);
  slider(0.774, 0, 0.312);
  teeth(0.639, 0, 0.291, 0.15, 0.085, 20);
  group("sleeve", 0.04, 0.678);
  fork(0.774, 0, 0.332);
  group("fork", 0.687, 0.886, -0.109);
  return tracks;
}

export function makeLocks() {
  const {
    tracks,
    group,
    box,
    put,
    race,
    sleeve,
    gear,
    fasteners,
    shaft,
    tube,
    radial,
  } = gearTools("locks");
  // Independent controls shown together as a bench layout. Internals of sealed
  // motors are left intact. Plugs illustrate function, not terminal numbering.
  function plug(x: number, y: number, z: number, n: number) {
    box("seal", x, y, z, 0.116 * n + 0.082, 0.191, 0.243, 0.022);
    box("oxide", x, y + 0.115, z, 0.135, 0.05, 0.169);
    for (let i = 0; i < n; i++)
      box(
        "brass",
        x + (i - (n - 1) / 2) * 0.111,
        y,
        z + 0.132,
        0.047,
        0.044,
        0.072,
      );
  }
  function contact(x: number, y: number, z = 0) {
    sleeve("polished", x, y - 0.113, 0.059, 0, 0.211, "y", z);
    for (let i = 0; i < 6; i++)
      sleeve("steel", x, y - 0.188 + i * 0.026, 0.087, 0.034, 0.014, "y", z);
    sleeve("copper", x, y - 0.033, 0.127, 0.03, 0.018, "y", z);
    sleeve("steel", x, y + 0.034, 0.143, 0, 0.129, "y", z, 6);
    sleeve("seal", x, y + 0.153, 0.091, 0, 0.118, "y", z);
    plug(x, y + 0.275, z, 2);
  }
  function actuator(x: number, y: number) {
    sleeve("casting", x, y, 0.408, 0.083, 0.338, "z", -0.072, 54);
    sleeve("steel", x, y, 0.349, 0.061, 0.064, "z", 0.127);
    sleeve("oxide", x, y, 0.247, 0.057, 0.095, "z", 0.185);
    sleeve("polished", x, y, 0.129, 0.053, 0.122, "z", 0.204);
    fasteners("z", x, y, 0.174, 0.314, 6, 0.038);
    box("casting", x + 0.21, y + 0.18, -0.101, 0.565, 0.492, 0.398, 0.088);
    race(x + 0.705, y + 0.234, 0.215, 0, 0.618, "oxide", -0.067);
    for (const s of [-1, 1])
      race(
        x + 0.718 + s * 0.274,
        y + 0.234,
        0.228,
        0.201,
        0.048,
        "steel",
        -0.067,
      );
    race(x + 1.034, y + 0.234, 0.183, 0, 0.054, "steel", -0.067);
    plug(x + 0.692, y - 0.026, 0.102, 4);
    for (const s of [-1, 1])
      sleeve(
        "casting",
        x + s * 0.373,
        y - 0.209,
        0.099,
        0.048,
        0.171,
        "z",
        -0.091,
      );
  }
  function rocker(x: number, y: number) {
    box("seal", x, y, 0, 0.458, 0.461, 0.51, 0.046);
    box("oxide", x, y, 0.251, 0.501, 0.5, 0.068, 0.043);
    box("seal", x, y, 0.355, 0.384, 0.389, 0.146, 0.058);
    for (const s of [-1, 1])
      box("polished", x, y + s * 0.085, 0.43, 0.195, 0.021, 0.009);
    box("polished", x, y, 0.43, 0.021, 0.17, 0.009);
    box("brass", x + 0.089, y + 0.138, 0.431, 0.06, 0.032, 0.011);
  }
  rocker(-2.28, 0.957);
  group("button", 0.622, -0.718);
  contact(-1.695, 0.902);
  group("range", 0.672, -0.431);
  box("oxide", -1.031, 0.947, 0, 0.69, 0.568, 0.451, 0.049);
  plug(-1.031, 0.823, 0.266, 4);
  box("steel", -1.031, 1.084, 0.226, 0.513, 0.137, 0.018);
  group("relay", 0.618, -0.207);
  actuator(0.25, 1);
  group("motor", 0.586, 0.573);
  contact(1.821, 0.911);
  group("position", 0.613, 1.067);
  box("seal", -2.401, 0.018, 0, 0.732, 0.717, 0.443, 0.069);
  sleeve("oxide", -2.401, 0.018, 0.276, 0, 0.192, "z", 0.275, 48);
  radial(26, (c, s) =>
    sleeve(
      "seal",
      -2.401 + c * 0.266,
      0.018 + s * 0.266,
      0.023,
      0,
      0.159,
      "z",
      0.294,
      10,
    ),
  );
  box("casting", -2.401, 0.175, 0.38, 0.026, 0.173, 0.011);
  for (let i = 0; i < 3; i++)
    put(
      new T.SphereGeometry(0.023, 12, 8),
      "brass",
      -2.401 + 0.327 * Math.sin(((i - 1) * tau) / 10),
      0.018 + 0.327 * Math.cos(((i - 1) * tau) / 10),
      0.229,
    );
  group("knob", 0, -0.529);
  box("steel", -1.088, 0, 0, 1.303, 0.669, 0.488, 0.057);
  box("oxide", -1.088, 0, 0.229, 1.19, 0.529, 0.101);
  for (const s of [-1, 1]) {
    plug(-1.088 + s * 0.275, -0.066, 0.328, 3);
    sleeve("steel", -1.088 + s * 0.71, 0.231, 0.13, 0.062, 0.086, "z");
  }
  for (let i = 0; i < 6; i++)
    box("casting", -1.56 + i * 0.191, 0.011, -0.255, 0.067, 0.609, 0.05);
  group("ecu", 0.02, -0.263);
  contact(-0.091, -0.065);
  group("speed", 0.03, -0.049);
  tube("seal", 0.063, [
    [0.307, 0.025, 0],
    [0.743, 0.13, 0],
    [1.184, -0.139, 0],
    [1.822, 0.028, 0],
  ]);
  for (const s of [-1, 1]) {
    tube(s === 1 ? "coating" : "copper", 0.021, [
      [1.523, -0.026, 0],
      [1.845, s * 0.149, 0.021],
      [2.056, s * 0.217, 0.004],
    ]);
    plug(2.163, s * 0.216, 0.017, 3);
  }
  plug(0.344, 0.077, 0, 4);
  group("loom", 0.078, 0.271);
  actuator(-2.054, -1.18);
  group("rear", -0.221, -0.61);
  shaft(-1.457, -1.164, 0.066, 1.201);
  sleeve("steel", -0.966, -1.169, 0.09, 0, 0.317, "y", 0, 6);
  group("shaft", -0.438, 0.153);
  sleeve("casting", -1.006, -1.138, 0.297, 0, 0.061, "z", 0.266);
  fasteners("z", -1.006, -1.138, 0.301, 0.23, 3, 0.039);
  group("cover", -0.957, 0.733);
  box("oxide", -1.807, -1.576, 0, 1.633, 0.077, 0.761, 0.034);
  for (const s of [-1, 1])
    box("oxide", -1.807, -1.476, s * 0.358, 1.634, 0.215, 0.062, 0.019);
  group("guard", -0.822, -0.604);
  tube("seal", 0.041, [
    [-1.91, -1.211, -0.154],
    [-1.883, -0.691, -0.17],
    [-1.517, -0.59, -0.166],
    [-1.386, -0.676, -0.166],
  ]);
  group("tube", -0.029, 0.117);
  contact(-0.469, -0.98);
  group("rearSwitch", -0.184, 0.479);
  actuator(0.693, -1.188);
  group("front", -0.238, 0.657);
  gear("steel", 0.693, -1.188, 0.338, 0.149, 0.046, 0.183, 12);
  sleeve("polished", 0.693, -1.188, 0.064, 0, 0.239, "z", 0.348);
  group("pinion", -0.504, 0.331, 0.748);
  contact(2.076, -1.166);
  group("frontSwitch", -0.32, 1.036);
  box("seal", 2.494, 0.109, 0, 0.728, 0.316, 0.241);
  for (const s of [-1, 0, 1])
    sleeve(
      s === 0 ? "coating" : "copper",
      2.494 + s * 0.221,
      0.112,
      0.093,
      0,
      0.058,
      "z",
      0.138,
    );
  group("lamps", 0.122, 0.914);
  return tracks;
}
