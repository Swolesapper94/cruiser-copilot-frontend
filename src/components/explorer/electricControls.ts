import * as T from "three";
import { wiring } from "./wiringModel";

export function makeGlow() {
  const { tracks, group, sleeve, turn, plate, hole, spring } = wiring("glow");
  const bar = new T.Shape();
  bar.moveTo(-1.711, -0.101);
  bar.lineTo(1.711, -0.101);
  bar.lineTo(1.711, 0.101);
  bar.lineTo(-1.711, 0.101);
  bar.closePath();
  for (let i = 0; i < 6; i++) {
    const x = -1.55 + 0.62 * i;
    hole(bar, x, 0, 0.048);
    turn("steel", x, 0, [
      [0.037, -0.239],
      [0.077, -0.239],
      [0.098, -0.163],
      [0.098, 0.123],
      [0.123, 0.157],
      [0.117, 0.23],
      [0.075, 0.324],
      [0.059, 0.434],
      [0.037, 0.434],
    ]);
    sleeve("casting", x, 0.249, 0.146, 0.067, 0.158, "y", 0, 6);
    for (let j = 0; j < 10; j++)
      sleeve("polished", x, -0.151 + j * 0.029, 0.11, 0.09, 0.014);
    sleeve("seal", x, 0.441, 0.081, 0.034, 0.061);
    sleeve("brass", x, 0.536, 0.035, 0, 0.229);
    for (let j = 0; j < 7; j++)
      sleeve("steel", x, 0.529 + 0.018 * j, 0.039, 0.028, 0.008);
    sleeve("polished", x, -0.431, 0.051, 0, 0.436);
    sleeve("oxide", x, -0.635, 0.05, 0, 0.072);
    group("plug" + (i + 1), -0.49, -1.507);
    sleeve("steel", x, 0.556, 0.088, 0.036, 0.032);
    sleeve("brass", x, 0.607, 0.076, 0.029, 0.077, "y", 0, 6);
    group("nuts", 0.269, -1.507);
  }
  plate(bar, "copper", 0, 0.519, 0, 0.043, "y");
  group("rail", -0.123, -1.507);
  // Separate enlarged construction study, keeping all six stations intact.
  const x = 2.941;
  sleeve("brass", x, 0.836, 0.08, 0, 0.639);
  for (let j = 0; j < 10; j++)
    sleeve("steel", x, 0.849 + j * 0.031, 0.089, 0.077, 0.013);
  group("stem", 0.759, -1.817);
  sleeve("ivory", x, 0.714, 0.145, 0.079, 0.123);
  sleeve("seal", x, 0.621, 0.17, 0.075, 0.084);
  group("insulator", 0.498, -1.817);
  turn("casting", x, 0, [
    [0.092, -0.434],
    [0.193, -0.434],
    [0.193, 0.145],
    [0.246, 0.176],
    [0.24, 0.452],
    [0.16, 0.539],
    [0.157, 0.598],
    [0.092, 0.598],
  ]);
  sleeve("steel", x, 0.29, 0.313, 0.101, 0.263, "y", 0, 6);
  for (let i = 0; i < 12; i++)
    sleeve("polished", x, -0.386 + i * 0.042, 0.217, 0.181, 0.019);
  group("bodies", 0.21, -1.817);
  turn("steel", x, -0.469, [
    [0.104, -0.083],
    [0.136, -0.083],
    [0.194, -0.014],
    [0.194, 0.06],
    [0.104, 0.06],
  ]);
  group("seat", 0.046, -1.817);
  turn("polished", x, -0.874, [
    [0, -0.41],
    [0.073, -0.396],
    [0.111, -0.342],
    [0.111, 0.371],
    [0.091, 0.371],
    [0.091, -0.3],
    [0, -0.345],
  ]);
  sleeve("oxide", x, -1.225, 0.113, 0, 0.096);
  group("tips", -0.337, -1.817);
  spring(x, -0.866, 0, 0.063, 0.724, "y");
  sleeve("copper", x, -0.324, 0.032, 0, 0.436);
  group("element", -0.096, -1.192);
  return tracks;
}

export function makeStartControl() {
  const {
    group,
    tracks,
    race,
    box,
    plug,
    sleeve,
    tube,
    spring,
    fasteners,
    radial,
  } = wiring("startControl");
  const y = 0.466;
  race(-1.859, y, 0.296, 0.038, 0.879, "steel");
  race(-2.312, y, 0.354, 0.057, 0.094, "oxide");
  box("resin", -2.369, y, 0, 0.024, 0.211, 0.046);
  race(-1.368, y, 0.073, 0, 0.159, "polished", 0, 8);
  group("key", 0.731, -0.624);
  race(-1.177, y, 0.362, 0.088, 0.415, "resin");
  race(-1.007, y, 0.381, 0.336, 0.109, "ivory");
  fasteners("x", -0.954, y, 0, 0.291, 3, 0.047);
  group("switch", 0.731, -0.176);
  for (const s of [-1, 1]) {
    race(-0.996, y, 0.213, 0.063, 0.047, "copper");
    for (let i = 0; i < 2; i++)
      box("brass", -0.824, y + 0.163 * s, 0.187 * i, 0.315, 0.021, 0.084);
    group(s < 0 ? "start" : "run", 0.726 + s * 0.261, 0.317);
  }
  tube("seal", 0.057, [
    [-0.557, 0.422, 0],
    [-0.289, 0.326, 0.104],
    [-0.27, -0.128, 0.028],
    [0.335, -0.123, 0.136],
  ]);
  plug(0.413, -0.129, 0.137, "ivory", 2);
  group("manual", 0.926, 1.021);
  race(-1.167, -0.59, 0.446, 0.145, 0.206, "oxide", 0, 48);
  race(-1.167, -0.59, 0.316, 0.129, 0.243, "resin");
  race(-1.167, -0.59, 0.198, 0.096, 0.268, "brass");
  radial(6, (c, s) =>
    race(-1.051, -0.59 + c * 0.387, 0.039, 0, 0.051, "steel", 0.387 * s, 6),
  );
  tube("seal", 0.048, [
    [-1.149, -0.325, 0.337],
    [-1.007, -0.08, 0.222],
    [-0.58, -0.106, 0.082],
  ]);
  plug(-0.489, -0.105, 0.073, "resin", 4);
  group("neutral", -0.488, -0.419);
  race(1.131, 0.212, 0.216, 0, 0.441, "steel");
  for (let i = 0; i < 16; i++)
    race(0.939 + i * 0.025, 0.212, 0.266, 0.184, 0.021, "copper");
  group("coil", 0.044, -0.179);
  race(1.061, 0.212, 0.112, 0, 0.45, "polished");
  spring(1.387, 0.212, 0, 0.099, 0.21);
  group("armature", 0.051, 0.609);
  box("copper", 1.42, 0.217, 0, 0.075, 0.456, 0.165);
  for (const s of [-1, 1])
    race(1.498, 0.217 + s * 0.167, 0.073, 0, 0.124, "brass");
  group("contact", 0.048, 0.947);
  race(1.132, 0.212, 0.35, 0.296, 0.771, "oxide");
  race(0.749, 0.212, 0.35, 0, 0.069, "steel");
  race(1.502, 0.212, 0.369, 0.31, 0.076, "casting");
  group("cover", 0.915, 1.254);
  box("steel", 1.143, 0.227, -0.402, 0.251, 0.919, 0.069);
  for (const s of [-1, 1])
    sleeve("steel", 1.138, 0.227 + s * 0.48, 0.117, 0.058, 0.08, "z", -0.402);
  group("bracket", 1.018, 1.977);
  for (const s of [-1, 1]) {
    for (const j of [-1, 1]) {
      const z = j * 0.169;
      tube(j > 0 ? "seal" : "live", 0.037, [
        [1.55, 0.221, z],
        [1.71, 0.22 + 0.251 * s, z],
        [1.85, 0.22 + 0.612 * s, z * 1.45],
        [2.094, 0.214 + 0.658 * s, z * 1.81],
      ]);
      plug(2.182, 0.214 + 0.658 * s, z * 1.81, s > 0 ? "resin" : "ivory", 2);
    }
    group(
      s > 0 ? "plug12" : "plug24",
      s > 0 ? -1.529 : -0.764,
      s > 0 ? 0.318 : 1.498,
    );
  }
  return tracks;
}

export function makeChangeover() {
  const { group, tracks, box, sleeve, tube, plug, relay, race, fasteners } =
    wiring("changeover");
  box("resin", -1.399, -0.296, 0, 1.611, 1.022, 0.886, 0.064);
  box("seal", -1.399, 0.207, 0, 1.675, 0.135, 0.931);
  for (let i = 0; i < 6; i++)
    sleeve("oxide", -2.012 + i * 0.25, 0.289, 0.083, 0, 0.059);
  for (const s of [-1, 1])
    sleeve("steel", -1.398 + s * 0.608, 0.325, 0.079, 0, 0.183, "y", 0.301);
  group("second", -0.487, -0.841);
  for (const s of [-1, 1]) {
    tube("seal", 0.083, [
      [-1.398 + s * 0.608, 0.39, 0.297],
      [-1.338 + s * 0.618, 0.721, 0.29],
      [-0.589 + s * 0.396, 0.882, 0.129],
      [0.141 + s * 0.273, 0.707, 0.176],
      [0.22 + s * 0.239, 0.542, 0.199],
    ]);
    sleeve("copper", 0.22 + s * 0.239, 0.542, 0.152, 0.07, 0.052, "y", 0.199);
    sleeve(
      s < 0 ? "resin" : "live",
      -1.398 + s * 0.608,
      0.422,
      0.119,
      0.056,
      0.147,
      "y",
      0.301,
    );
  }
  group("cables", 0.609, -0.823);
  sleeve("steel", 0.232, -0.173, 0.474, 0.317, 0.786);
  sleeve("oxide", 0.232, 0.29, 0.51, 0.038, 0.243);
  sleeve("casting", 0.232, -0.596, 0.498, 0, 0.089);
  for (const s of [-1, 1])
    box("steel", 0.232 + s * 0.498, -0.565, 0, 0.291, 0.061, 0.218);
  group("relay", -0.456, -0.011);
  for (let j = 0; j < 12; j++)
    sleeve("copper", 0.232, -0.434 + j * 0.046, 0.281, 0.121, 0.043);
  group("coil", -1.426, -0.011);
  for (const s of [-1, 1])
    for (const j of [-1, 1]) {
      sleeve(
        "resin",
        0.232 + s * 0.239,
        0.413,
        0.11,
        0.069,
        0.156,
        "y",
        j * 0.192,
      );
      sleeve(
        "copper",
        0.232 + s * 0.239,
        0.553,
        0.056,
        0,
        0.245,
        "y",
        j * 0.192,
      );
      sleeve(
        "steel",
        0.232 + s * 0.239,
        0.599,
        0.101,
        0.042,
        0.08,
        "y",
        j * 0.192,
        6,
      );
    }
  group("studs", 0.048, 0.047);
  box("resin", 1.466, 0.417, 0, 0.592, 0.951, 0.835, 0.051);
  box("casting", 1.465, 0.899, 0, 0.319, 0.023, 0.529);
  fasteners("x", 1.782, 0.419, 0, 0.337, 4, 0.041);
  group("timer", 0.794, -0.128);
  plug(1.896, 0.445, 0, "ivory", 3);
  plug(1.896, 0.184, 0, "ivory", 4);
  group("socket", 0.797, 0.355);
  relay(1.363, -0.566, 0, "slate");
  group("hold", 0.069, 0.287);
  plug(1.348, -0.984, 0, "resin", 4);
  group("holder", -0.178, 0.287);
  race(-0.454, 0.138, 0.076, 0, 0.462, "live");
  for (const s of [-1, 1])
    race(-0.453 + 0.262 * s, 0.138, 0.08, 0.042, 0.061, "copper");
  group("stlink", 1.68, -0.448);
  return tracks;
}

export function makePreheat() {
  const { group, tracks, box, plug, relay, race, sleeve, tube } =
    wiring("preheat");
  for (const s of [-1, 1]) {
    box("resin", -1.512, 0.167, 0, 0.858, 0.901, 0.433, 0.055);
    box("oxide", -1.512, -0.237, 0, 0.901, 0.126, 0.449);
    box("steel", -1.512, 0.215, 0.219, 0.543, 0.287, 0.016);
    for (let i = 0; i < (s > 0 ? 5 : 3); i++)
      box("brass", -1.737 + 0.117 * i, -0.328, 0, 0.051, 0.229, 0.02);
    group(s > 0 ? "super" : "fixed", s * 0.918, -0.362);
  }
  plug(-1.429, -0.543, 0, "ivory", 4);
  group("connector", 0.571, 0.133);
  for (const [id, x, y, f] of [
    ["main", -0.331, 0.303, "resin"],
    ["sub", 0.435, 0.31, "slate"],
    ["single", 0.039, -0.674, "oxide"],
  ] as const) {
    relay(x, y, 0, f);
    for (const s of [-1, 1]) {
      sleeve("copper", x + 0.107 * s, y + 0.261, 0.038, 0, 0.141);
      sleeve("steel", x + 0.107 * s, y + 0.289, 0.062, 0.031, 0.048, "y", 0, 6);
    }
    group(id, y, x * 0.539);
  }
  sleeve("brass", 1.475, -0.209, 0.159, 0, 0.221, "y", 0, 6);
  for (let i = 0; i < 9; i++)
    sleeve("brass", 1.475, -0.53 + 0.029 * i, 0.105, 0, 0.025);
  sleeve("copper", 1.475, -0.581, 0.068, 0, 0.168);
  box("coating", 1.475, 0.077, 0, 0.239, 0.366, 0.219);
  group("sensor", 0.192, 0.706);
  race(1.434, 0.689, 0.16, 0, 0.203, "resin");
  race(1.56, 0.689, 0.136, 0, 0.131, "amber");
  tube("seal", 0.023, [
    [1.33, 0.716, 0],
    [1.135, 0.813, 0.024],
    [0.96, 0.992, 0],
  ]);
  group("indicator", 0.532, 0.599);
  race(0.691, 0.13, 0.061, 0, 0.381, "live");
  for (const s of [-1, 1])
    box("ivory", 0.7 + s * 0.217, 0.134, 0, 0.138, 0.178, 0.146);
  group("feedback", -0.794, 0.746);
  // ST-2 and ST-7 identify the two terminals on the No. 2 branch.
  // This is a schematic study, independent of the installed position.
  box("casting", 0.732, -0.641, 0, 0.48, 0.092, 0.229, 0.022);
  box("ivory", 0.732, -0.565, 0, 0.38, 0.094, 0.198, 0.024);
  for (const side of [-1, 1]) {
    const x = 0.732 + side * 0.12;
    sleeve("brass", x, -0.48, 0.031, 0, 0.168);
    sleeve("steel", x, -0.51, 0.072, 0.033, 0.023);
    sleeve("brass", x, -0.464, 0.055, 0.032, 0.06, "y", 0, 6);
  }
  group("resistor", -0.676, 0.5);
  return tracks;
}

export function makeDistribution() {
  const { tracks, box, group, sleeve, relay, tube } = wiring("distribution");
  // Functional comparison. The five relay envelopes follow 8401. Neither
  // terminal positions nor the illustrated colours encode ratings or pinouts.
  const tray = (x: number, w: number, d: number) => {
    box("resin", x, -0.215, 0, w, 0.13, d, 0.035);
    for (const s of [-1, 1]) {
      box("resin", x, 0.002, s * (d / 2 - 0.026), w, 0.38, 0.052, 0.012);
      box("resin", x + s * (w / 2 - 0.026), 0.002, 0, 0.052, 0.38, d, 0.012);
      box("oxide", x, 0.192, s * (d / 2 - 0.026), w, 0.033, 0.066);
      box("oxide", x + s * w * 0.39, 0.022, d / 2 + 0.028, 0.148, 0.17, 0.068);
      box("resin", x + s * w * 0.39, 0.119, d / 2 + 0.04, 0.148, 0.034, 0.084);
      sleeve("resin", x + s * (w / 2 + 0.094), -0.166, 0.129, 0.054, 0.07);
      sleeve("steel", x + s * (w / 2 + 0.094), -0.165, 0.074, 0.049, 0.074);
    }
  };
  tray(-1.27, 2.046, 1.116);
  for (const z of [-0.46, 0, 0.46])
    box("resin", -1.28, -0.04, z, 1.96, 0.244, 0.041);
  for (const x of [-1.79, -1.327, -0.86])
    box("resin", x, -0.052, 0, 0.041, 0.241, 0.94);
  group("block", -0.09, -0.427);
  // Separate relay cans, sockets and the moulded carrier.
  for (const [i, [x, z]] of [
    [-2.017, -0.226],
    [-1.556, -0.226],
    [-1.096, -0.226],
    [-2.017, 0.226],
    [-1.556, 0.226],
  ].entries()) {
    const round = i === 0 || i > 2;
    if (round) {
      sleeve("oxide", x, 0.167, 0.194, 0, 0.08, "y", z);
      sleeve(i === 3 ? "steel" : "slate", x, 0.37, 0.177, 0, 0.352, "y", z);
      sleeve("steel", x, 0.215, 0.187, 0, 0.022, "y", z);
      sleeve("oxide", x, 0.546, 0.164, 0, 0.012, "y", z);
      for (const a of [-1, 1])
        for (const b of [-1, 1])
          box(
            "brass",
            x + a * 0.094,
            0.056,
            z + b * 0.078,
            0.061,
            0.156,
            0.016,
          );
    } else {
      relay(x, 0.368, z, i === 1 ? "slate" : "resin");
      for (const side of [-1, 1])
        box("oxide", x + side * 0.148, 0.42, z + 0.17, 0.016, 0.248, 0.015);
    }
    group(round ? "canRelay" : "cubeRelay", 0.55, -0.527, z * 1.43);
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        const u = x + a * 0.094,
          v = z + b * 0.078;
        for (const s of [-1, 1]) {
          box("brass", u, 0.02, v + s * 0.022, 0.076, 0.125, 0.011);
          box("resin", u, 0.017, v + s * 0.05, 0.128, 0.161, 0.034);
        }
        box("copper", u, -0.062, v, 0.073, 0.028, 0.061);
      }
    group("sockets", 0.165, -0.47, z * 0.23);
  }
  box("resin", -1.27, 0.696, 0, 2.136, 0.086, 1.203, 0.042);
  for (const s of [-1, 1]) {
    box("resin", -1.27, 0.47, s * 0.577, 2.117, 0.41, 0.052);
    box("resin", -1.27 + s * 1.027, 0.47, 0, 0.064, 0.404, 1.13);
    box("oxide", -1.27, 0.729, s * 0.458, 1.945, 0.038, 0.039);
    box("resin", -1.27 + s * 0.793, 0.292, 0.606, 0.19, 0.157, 0.068);
  }
  box("oxide", -1.27, 0.746, 0, 1.337, 0.017, 0.51);
  for (const x of [-1.705, -1.415, -1.125, -0.835])
    box("resin", x, 0.758, 0, 0.243, 0.012, 0.39);
  group("cover", 0.88, -0.65, -1.82);
  box("copper", -0.795, -0.119, 0.223, 0.943, 0.053, 0.191);
  for (let i = 0; i < 3; i++) {
    const x = -1.096 + 0.293 * i;
    sleeve("brass", x, -0.046, 0.063, 0.024, 0.123, "y", 0.223, 12);
    sleeve("steel", x, -0.153, 0.078, 0.025, 0.022, "y", 0.223);
  }
  group("junction", -0.688, -0.427);
  for (const [i, key] of ["main", "am1", "glow"].entries()) {
    const x = -1.096 + i * 0.293,
      z = 0.223;
    for (const s of [-1, 1]) {
      box("brass", x + s * 0.069, 0.075, z, 0.051, 0.188, 0.035);
      box("resin", x + s * 0.108, 0.297, z, 0.04, 0.341, 0.252);
    }
    box("resin", x, 0.296, z - 0.114, 0.244, 0.34, 0.041);
    box("oxide", x, 0.144, z, 0.251, 0.056, 0.239);
    tube("copper", 0.012, [
      [x - 0.069, 0.16, z],
      [x - 0.069, 0.344, z],
      [x, 0.402, z],
      [x + 0.069, 0.344, z],
      [x + 0.069, 0.16, z],
    ]);
    box("ice", x, 0.469, z, 0.263, 0.032, 0.254);
    group(key, 0.601, -0.338, 0.354);
  }
  // AM2 identifies a switch feed. Keep it outside the fuse cavities.
  tube("seal", 0.049, [
    [-0.565, -0.18, -0.2],
    [-0.56, 0.14, -0.2],
    [-0.426, 0.235, -0.2],
  ]);
  sleeve("brass", -0.375, 0.235, 0.084, 0.043, 0.032, "z", -0.2);
  group("am2", 0.285, -0.265, -0.18);
  tray(1.258, 1.987, 0.876);
  for (let i = 0; i < 5; i++)
    box("resin", 0.373 + i * 0.44, 0.038, 0, 0.058, 0.334, 0.775);
  for (const s of [-1, 1])
    box("oxide", 1.253, 0.034, s * 0.162, 1.78, 0.316, 0.052);
  group("panel", -0.048, 0.445);
  for (const [i, key] of ["chg", "ign", "engine", "gauge"].entries()) {
    const x = 0.593 + 0.44 * i;
    for (const s of [-1, 1]) {
      const u = x + s * 0.107;
      for (const k of [-1, 1])
        box("brass", u, 0.006, k * 0.021, 0.096, 0.199, 0.014);
      box("copper", u, -0.181, 0, 0.075, 0.185, 0.018);
      group("bus", -0.451, 0.445);
    }
    for (const s of [-1, 1]) {
      const u = x + s * 0.107;
      box("steel", u, 0.132, 0, 0.071, 0.322, 0.024, 0.005);
      sleeve("steel", u, 0.387, 0.021, 0, 0.103, "y", 0, 16);
    }
    tube("polished", 0.009, [
      [x - 0.107, 0.289, 0],
      [x - 0.065, 0.321, 0],
      [x - 0.023, 0.24, 0],
      [x + 0.023, 0.24, 0],
      [x + 0.065, 0.321, 0],
      [x + 0.107, 0.289, 0],
    ]);
    group(key, 0.543, 0.445);
    // A separate translucent body keeps the metal bridge legible.
    const tone = (["amber", "ice", "live", "coating"] as const)[i];
    box(tone, x, 0.298, 0, 0.326, 0.214, 0.123, 0.016);
    box(tone, x, 0.407, 0, 0.374, 0.052, 0.154, 0.014);
    for (const s of [-1, 1])
      box(tone, x + s * 0.136, 0.264, 0, 0.056, 0.186, 0.142, 0.009);
    group(key, 0.543, 0.445);
    const mat = tracks.at(-1)!.mesh.material;
    mat.transparent = true;
    mat.opacity = 0.56;
    mat.depthWrite = false;
  }
  return tracks;
}
