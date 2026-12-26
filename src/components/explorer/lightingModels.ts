import * as T from "three";
import { bench } from "./bodyTools";
export function headlamp() {
  const {
    tracks,
    part,
    ring,
    rim,
    box,
    coil,
    plug,
    turn,
    tube,
    prism,
    put,
    motor,
  } = bench("headlamp");
  rim("oxide", 1.95, 1.13, 0.44, 0.09);
  for (const s of [-1, 1]) {
    box("resin", s * 0.91, 0, -0.236, 0.51, 0.123, 0.062);
    ring("steel", 0.072, 0.07, 0.037, s * 1.11, 0, -0.24);
  }
  part("bucket", 0, 0, -0.18, -2.18, 0.34, -0.51);
  ring("ivory", 0.1, 0.15, 0.045);
  put(new T.SphereGeometry(0.065), "polished", 0, 0, 0.092);
  part("pivot", 0.8, -0.421, -0.35, -2.7, -0.54);
  for (const s of [-1, 1]) {
    ring("steel", 0.041, 0.61, 0, s * 0.3);
    ring("brass", 0.086, 0.089, 0, s * 0.3, 0, -0.31, "z", 6);
    coilAt(s);
  }
  function coilAt(s: number) {
    const path: Array<[number, number, number]> = [];
    for (let i = 0; i < 90; i++)
      path.push([
        s * 0.3 + 0.074 * Math.cos(i * 0.54),
        0.074 * Math.sin(i * 0.54),
        i * 0.004 - 0.184,
      ]);
    tube("steel", 0.013, path);
  }
  part("aim", 0, 0.44, -0.22, -2.4, 1.31, -0.82);
  turn(
    "polished",
    0,
    0,
    [
      [0.129, -0.25],
      [0.23, -0.21],
      [0.349, -0.145],
      [0.47, 0.016],
      [0.496, 0.156],
      [0.478, 0.162],
      [0.436, 0.019],
      [0.315, -0.124],
      [0.188, -0.201],
      [0.129, -0.22],
    ],
    "z",
    0,
    64,
  );
  ring("chrome", 0.49, 0.048, 0.46, 0, 0, 0.16);
  part("reflector", -0.33, 0, -0.025, -0.358, 0.39);
  ring("steel", 0.166, 0.028, 0.08);
  ring("brass", 0.11, 0.172, 0, 0, 0, -0.084);
  ring("glass", 0.082, 0.29, 0, 0, 0, 0.146);
  ring("oxide", 0.082, 0.034, 0, 0, 0, 0.295);
  coil(0.026, 7, 0.112, "copper");
  for (const s of [-1, 1])
    box("brass", s * 0.083, 0, -0.222, 0.027, 0.07, 0.132);
  part("lamp", -0.33, 0, -0.27, -0.39, -0.53, 0.15);
  tube("steel", 0.014, [
    [-0.17, -0.11, 0],
    [-0.176, 0.133, 0],
    [-0.081, 0.173, 0.023],
    [-0.05, -0.11, 0.02],
    [0.138, -0.148, 0],
    [0.17, 0.117, 0],
  ]);
  part("clip", -0.33, 0, -0.31, -0.9, -0.825);
  for (let i = 0; i < 4; i++)
    ring("seal", 0.278 - i * 0.038, 0.061, 0.116, 0, 0, -i * 0.048);
  part("boot", -0.33, 0, -0.421, -1.565, -0.94);
  plug(3, "resin");
  part("plug", -0.33, 0, -0.8, -2.32, -1.08);
  rim("seal", 1.79, 0.959, 0.046, 0.045);
  part("seal", 0, 0, 0.19, 1.63, 1.27, 0.49);
  prism(1.81, 0.97);
  ring("polished", 0.336, 0.137, 0.109, 0.467, 0, -0.196);
  ring("oxide", 0.104, 0.261, 0, 0.467, 0, -0.152);
  part("aero", 0, 0, 0.234, 2.379, 0.031, 1.36, 0.68);
  ring("polished", 0.344, 0.265, 0.271, 0, 0, -0.18);
  prism(0.826, 0.827);
  part("inner", 0.446, 0, 0.239, 1.58, -0.85, 1.13, 0.83);
  prism(0.826, 0.827);
  part("outer", -0.446, 0, 0.239, 2.647, -0.85, 1.13, 0.65);
  rim("resin", 2.023, 1.164, 0.138, 0.102);
  rim("steel", 1.966, 1.109, 0.022, 0.024, 0, 0, 0.075);
  part("bezel", 0, 0, 0.263, 4.673, 0.63, 1.59);
  motor(0.15, 0.28);
  part("level", 0.516, -0.314, -0.453, 0.247, -1.19, -0.41);
  return tracks;
}
export function bodyLamps() {
  const { tracks, part, ring, rim, panel, prism, plug, relay, put } =
    bench("bodyLamps");
  rim("resin", 1.01, 1.93, 0.41, 0.095);
  for (let i = -1; i <= 1; i++)
    ring("steel", 0.27, 0.14, 0.175, 0, i * 0.56, -0.183);
  part("housing", 0, 0, 0, -0.685, 0.03, -0.05);
  rim("seal", 0.989, 1.89, 0.07, 0.097);
  part("gasket", 0, 0, -0.241, -1.76, 0.21, -0.54);
  for (let i = -1; i <= 1; i++) {
    rim("polished", 0.847, 0.551, 0.3, 0.044, 0, i * 0.55);
    ring("polished", 0.26, 0.182, 0.214, 0, i * 0.55, -0.044);
  }
  part("divider", 0, 0, 0.115, 0.596, 0.06, 0.43);
  prism(0.915, 0.548, "orange", 0, 0.59);
  prism(0.915, 0.62, "red");
  prism(0.915, 0.456, "glass", 0, -0.536);
  prism(0.915, 0.149, "red", 0, -0.844);
  part("lens", 0, 0, 0.305, 1.919, 0.033, 0.999, 0.885);
  panel("oxide", 0.717, 1.66, 0.053);
  for (let i = -1; i <= 1; i++)
    ring("brass", 0.16, 0.17, 0.121, 0, i * 0.544, 0.089);
  part("carrier", 0, 0, -0.404, -2.834, 0, -0.796);
  function bulb() {
    ring("brass", 0.095, 0.192);
    put(new T.SphereGeometry(0.127, 24, 18), "glass", 0, 0, 0.17);
    ring("steel", 0.063, 0.033, 0, 0, 0, -0.11);
  }
  bulb();
  part("tail", 0, 0, -0.163, -1.09, -0.11, 1.69);
  ring("copper", 0.061, 0.03, 0.048);
  part("stop", 0, 0, 0.006, -0.688, -0.047, 1.69);
  bulb();
  part("turn", 0, 0.55, -0.163, -1.09, 0.495, 1.69);
  bulb();
  part("reverse", 0, -0.55, -0.163, -1.09, -0.694, 1.69);
  plug(5);
  part("plug", 0, 0, -0.613, -2.778, -1.297, -0.704);
  rim("resin", 0.912, 0.481, 0.169, 0.05);
  prism(0.821, 0.39, "red");
  part("fog", 1.24, -0.66, 0, 2.795, -0.826);
  prism(0.825, 0.354, "ivory");
  rim("resin", 0.89, 0.402, 0.101, 0.04);
  part("courtesy", 1.24, 0.65, 0, 2.795, 0.743);
  relay();
  part("timer", 1.31, 0, 0, 2.795, -0.01);
  return tracks;
}
export function switchgear() {
  const { tracks, part, box, ring, relay, plug, knob, radial, put } =
    bench("switchgear");
  ring("resin", 0.58, 0.36, 0.279);
  ring("oxide", 0.388, 0.155, 0.23, 0, 0, 0.18);
  for (const s of [-1, 1])
    box("resin", s * 0.59, 0, 0, 0.51, 0.58, 0.522, 0.06);
  part("frame", 0, 0, 0, 0, 0.267);
  for (const s of [-1, 1]) {
    ring("oxide", 0.076, 0.962, 0, 0, 0, 0, "x");
    ring("resin", 0.152, 0.606, 0, 0.608 * s, 0, 0, "x");
    for (let i = 0; i < 4; i++)
      ring(
        i === 1 ? "ivory" : "seal",
        0.161,
        0.031,
        0,
        s * (0.531 + i * 0.079),
        0,
        0,
        "x",
      );
    ring("resin", 0.142, 0.035, 0, 0.927 * s, 0, 0, "x");
    part(s === 1 ? "wipe" : "light", s * 1.15, 0, 0, s * 2.259, 0.355);
  }
  ring("ivory", 0.158, 0.139, 0.053);
  put(new T.SphereGeometry(0.066), "steel", 0.148, 0.13, 0.091);
  part("cam", -0.59, 0, 0.237, -1.19, 1.14);
  for (const [i, n] of ["dip", "turn"].entries()) {
    box("ivory", 0, 0, 0, 0.403, 0.211, 0.097);
    for (let j = -1; j <= 1; j++)
      ring("copper", 0.043, 0.066, 0, j * 0.127, 0, 0.062);
    part(n, -0.584, i * 0.229 - 0.116, 0.317, -1.283, -0.42 - i * 0.445, 0.2);
  }
  ring("brass", 0.335, 0.036, 0.259);
  box("copper", 0.32, 0, 0, 0.255, 0.066, 0.045);
  part("horn", 0, 0, 0.27, 0.413, 0.105, 1.27);
  plug(6);
  part("plug", 0, -0.645, 0, -0.567, -1.153);
  for (const [i, n] of ["relay", "dimmer", "drl", "tail"].entries()) {
    relay(i % 2 ? "resin" : "slate");
    part(n, 0.317 + i * 0.542, 1, 0, 0.05 + i * 0.769, 1.413, -0.267);
  }
  knob();
  part("level", 1.883, -0.777, 0, 2.539, -0.741);
  box("resin", 0, 0, 0, 0.365, 0.416, 0.38);
  box("amber", 0, 0.073, 0.196, 0.165, 0.032, 0.022);
  part("fog", 1.308, -0.777, 0, 1.878, -0.741);
  radial(3, (c, s) =>
    box("brass", c * 0.109, s * 0.109, 0, 0.062, 0.044, 0.215),
  );
  part("direct", 0.32, 1, 0, 1.12, -0.805);
  return tracks;
}
export function meters() {
  const { tracks, part, box, ring, rim, panel, dial, knob, plate, hole } =
    bench("meters");
  rim("resin", 3.33, 1.336, 0.366, 0.078);
  part("case", 0, 0, 0, -2.844, 0.77, -0.805);
  panel("coating", 3.197, 1.233, 0.052);
  for (let i = 0; i < 17; i++) {
    const x = -1.455 + i * 0.18;
    box("brass", x, 0, 0.027, 0.019, 0.67, 0.007);
    for (const s of [-1, 1])
      ring("brass", 0.055, 0.018, 0.024, x, s * 0.334, 0.032);
  }
  part("board", 0, 0, -0.197, -2.844, -0.945, -0.793);
  for (let i = -1; i <= 1; i++)
    box("ivory", i * 0.503, 0, 0, 0.429, 0.198, 0.204);
  part("sockets", 0, 0, -0.341, -2.61, -1.725);
  dial(0.49, 2.423);
  part("speed", -0.51, 0, 0.11, -0.413, 0.39, 0.916);
  for (let i = -3; i <= 3; i++) {
    ring("resin", 0.057, 0.052, 0, i * 0.055, 0, 0, "x");
    box("ivory", i * 0.055, 0, 0.059, 0.008, 0.042, 0.008);
  }
  part("odo", -0.51, -0.195, 0.193, -0.388, -0.381, 0.99);
  dial(0.49, 2.941);
  part("tach", 0.51, 0, 0.11, 0.784, 0.39, 0.916);
  ring("brass", 0.095, 0.294);
  ring("steel", 0.137, 0.096, 0, 0, 0, 0.104, "z", 6);
  ring("resin", 0.076, 0.21, 0, 0, 0, 0.229);
  part("pickup", 2.02, 0, -0.21, 0.78, -0.437, 0.917);
  panel("resin", 0.91, 0.824, 0.062);
  rim("oxide", 0.72, 0.489, 0.033, 0.015, 0, 0, 0.04);
  part("blank", 0.509, 0, 0.106, 0.563, 1.544, 0.11);
  for (const [i, n] of ["fuel", "temp", "pressure"].entries()) {
    dial(0.224, 0.794 + i * 0.73);
    part(
      n,
      i === 2 ? 1.315 : -1.315,
      i === 1 ? -0.257 : 0.257,
      0.109,
      -0.54 + i * 0.641,
      -1.021,
      0.573,
    );
  }
  ring("brass", 0.087, 0.279);
  ring("brass", 0.125, 0.127, 0, 0, 0, 0.102, "z", 6);
  ring("ivory", 0.066, 0.113, 0, 0, 0, 0.214);
  part("sender", 2.457, 0, -0.21, 0.085, -1.622, 0.52);
  panel("resin", 1.84, 0.125, 0.06);
  for (let i = 0; i < 13; i++)
    box(
      i % 3 ? "red" : "amber",
      (i - 6) * 0.135,
      0,
      0.039,
      0.087,
      0.053,
      0.013,
    );
  part("warning", 0, -0.553, 0.111, 2.531, -1.001, 0.569);
  for (const s of [-1, 1])
    ring(s === 1 ? "red" : "coating", 0.073, 0.108, 0, s * 0.092);
  part("boost", 1.245, -0.181, 0.21, 1.734, -1.647, 0.504);
  for (const s of [-1, 1]) {
    ring("brass", 0.091, 0.198, 0, s * 0.139);
    ring("resin", 0.114, 0.15, 0, s * 0.139, 0, 0.129);
  }
  part("switches", 2.27, 0.51, 0, 2.461, -1.647, 0.504);
  for (let i = -2; i <= 2; i++) {
    ring("oxide", 0.069, 0.109, 0, i * 0.303);
    ring("glass", 0.044, 0.091, 0, i * 0.303, 0, 0.096);
  }
  part("bulbs", 0, 0.537, -0.128, -2.623, 1.686);
  knob();
  part("rheostat", 1.39, -0.391, 0.354, 3.28, -1.65, 0.523);
  const fascia = new T.Shape();
  fascia.moveTo(-1.63, -0.608);
  fascia.lineTo(-1.63, 0.608);
  fascia.lineTo(1.63, 0.608);
  fascia.lineTo(1.63, -0.608);
  fascia.closePath();
  for (const s of [-1, 1]) {
    hole(fascia, s * 0.51, 0, 0.471);
    hole(fascia, s * 1.305, 0.251, 0.221);
    hole(fascia, s * 1.305, -0.251, 0.221);
  }
  plate(fascia, "seal", 0, 0, 0, 0.042);
  part("mask", 0, 0, 0.236, 3.303, 1.446, 1.2);
  panel("glass", 3.326, 1.287, 0.05);
  rim("chrome", 3.317, 1.282, 0.045, 0.024);
  part("lens", 0, 0, 0.341, 3.645, 0.223, 2.924, 0.284);
  return tracks;
}
