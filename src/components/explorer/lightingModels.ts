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
export function meters(live = false) {
  const { tracks, part, box, ring, rim, panel, dial, knob, plate, sloped } =
    bench("meters");
  // 8301, early tachometer comparison. Symbolic markings only. The clear
  // shield, mask and printed circuit share a tapered, crowned outline.
  function profile(k = 1) {
    const s = new T.Shape();
    s.moveTo(-1.76 * k, -0.682 * k);
    s.lineTo(-1.616 * k, 0.358 * k);
    s.quadraticCurveTo(-1.57 * k, 0.675 * k, -1.297 * k, 0.69 * k);
    s.quadraticCurveTo(0, 0.779 * k, 1.297 * k, 0.69 * k);
    s.quadraticCurveTo(1.57 * k, 0.675 * k, 1.616 * k, 0.358 * k);
    s.lineTo(1.76 * k, -0.682 * k);
    s.closePath();
    return s;
  }
  function surround(k: number, inside: number, depth: number, z: number) {
    const frame = profile(k);
    frame.holes.push(profile(inside));
    plate(frame, "resin", 0, 0, z, depth, "z", 0.004);
  }
  surround(1.028, 0.959, 0.41, -0.007);
  for (const side of [-1, 1])
    for (const top of [-1, 1]) {
      const x = side * (top > 0 ? 0.99 : 1.423),
        y = top * 0.749;
      ring("resin", 0.086, 0.072, 0.039, x, y, -0.121);
      ring("steel", 0.053, 0.076, 0.037, x, y, -0.121);
      box("resin", x, y - top * 0.062, -0.121, 0.17, 0.113, 0.069);
    }
  part("case", 0, 0, 0, -3.81, 0.56, -0.805);
  plate(profile(0.969), "coating", 0, 0, 0, 0.048);
  // Contact pads and connector housings, no invented copper routes.
  for (const x of [-1.389, -0.68, 0.68, 1.389])
    for (const y of [-0.342, 0.342]) ring("brass", 0.052, 0.059, 0.028, x, y);
  for (const x of [-0.977, 0.977]) {
    ring("resin", 0.134, 0.074, 0.086, x, 0, -0.015);
    ring("steel", 0.084, 0.052, 0.061, x, 0, -0.065);
  }
  part("board", 0, 0, -0.211, -3.81, -1.026, -0.814);
  // BE-49/50 receiver comparison. A–D viewed here from the front,
  // hence the mirror of the rear drawing. Show unpopulated cavities,
  // never assume that every cavity contains a live terminal.
  for (const [x, y, count] of [
    [-1.29, 0.18, 10],
    [-0.58, 0.29, 4],
    [0.34, -0.3, 10],
    [1.07, 0.29, 12],
  ]) {
    const pitch = 0.059,
      width = count * pitch + 0.068;
    rim("ivory", width, 0.186, 0.17, 0.023);
    box("resin", 0, 0, 0.065, width - 0.047, 0.144, 0.015);
    for (let j = 1; j < count; j++)
      box("ivory", (j - count / 2) * pitch, 0, 0, 0.012, 0.14, 0.143);
    box("ivory", 0, 0.098, 0, 0.105, 0.03, 0.073);
    part("sockets", x, y, -0.355, -3.81 + x * 1.16, -2.14 + y, -0.83);
  }
  function primary(isSpeed: boolean) {
    const x = isSpeed ? 0.625 : -0.625;
    dial(0.523, live ? null : 3.633);
    // White sector markers. Do not imply a specific dial calibration.
    for (let i = 0; i <= 8; i++) {
      const a = 3.87 - i * 0.58;
      const u = Math.cos(a) * 0.334,
        v = Math.sin(a) * 0.334;
      if (isSpeed && i === 8) continue;
      sloped("ivory", u, v, 0.055, 0.021, 0.011, 0.004, a);
    }
    ring("oxide", 0.412, 0.006, 0.407, 0, 0, 0.054);
    for (const side of [-1, 1])
      ring("steel", 0.019, 0.012, 0, side * 0.148, -0.018, 0.053);
    if (isSpeed) {
      rim("oxide", 0.413, 0.114, 0.025, 0.019, 0, -0.184, 0.066);
      box("seal", 0, 0.196, 0.059, 0.366, 0.082, 0.015);
      for (let i = 0; i < 6; i++)
        box("ivory", -0.143 + i * 0.057, 0.196, 0.069, 0.009, 0.049, 0.006);
      ring("resin", 0.024, 0.19, 0, 0.294, -0.247, 0.14);
    }
    part(isSpeed ? "speed" : "tach", x, 0.079, 0.088, x * 0.988, 0.463, 0.927);
  }
  primary(false);
  primary(true);
  for (let i = -3; i <= 3; i++) {
    ring(i === 3 ? "ivory" : "seal", 0.041, 0.049, 0, i * 0.051, 0, 0, "x");
    box(i === 3 ? "resin" : "ivory", i * 0.051, 0, 0.041, 0.018, 0.038, 0.006);
  }
  part("odo", 0.625, -0.105, 0.158, 0.637, -0.273, 1.027);
  panel("resin", 0.988, 0.809, 0.059);
  rim("oxide", 0.719, 0.487, 0.033, 0.015, 0, 0, 0.04);
  part("blank", -0.625, 0.079, 0.106, -0.62, 0.454, 0.916);
  // The auxiliary faces pivot towards their own short arcs.
  for (const [i, key] of ["voltage", "pressure", "fuel", "temp"].entries()) {
    const side = i < 2 ? -1 : 1;
    const a = side < 0 ? 0 : Math.PI;
    const angle = a + (0.21 - i * 0.095);
    box("resin", 0, 0, 0, 0.367, 0.39, 0.065, 0.053);
    for (let j = -5; j <= 5; j++) {
      const b = a + j * 0.114;
      sloped(
        Math.abs(j) === 5 ? "amber" : "ivory",
        side * 0.072 + 0.19 * Math.cos(b),
        0.19 * Math.sin(b),
        0.046,
        j % 5 === 0 ? 0.056 : 0.023,
        0.009,
        0.008,
        b,
      );
    }
    if (!live)
      sloped(
        "orange",
        side * 0.072 + 0.083 * Math.cos(angle),
        0.083 * Math.sin(angle),
        0.064,
        0.198,
        0.014,
        0.012,
        angle,
      );
    ring("oxide", 0.037, 0.042, 0, side * 0.072, 0, 0.064);
    part(
      key,
      side * 1.381,
      i % 2 ? -0.127 : 0.287,
      0.106,
      side * 1.648,
      i % 2 ? -0.17 : 0.54,
      0.691,
    );
  }
  ring("brass", 0.095, 0.294);
  ring("steel", 0.136, 0.096, 0, 0, 0, 0.104, "z", 6);
  ring("resin", 0.076, 0.21, 0, 0, 0, 0.229);
  part("pickup", 2.127, 0, -0.21, 0.78, -1.518, 0.917);
  ring("brass", 0.087, 0.279);
  ring("brass", 0.125, 0.127, 0, 0, 0, 0.102, "z", 6);
  ring("ivory", 0.066, 0.113, 0, 0, 0, 0.214);
  part("sender", 2.527, 0, -0.21, 0.085, -1.592, 0.52);
  for (const side of [-1, 1]) {
    box("resin", side * 0.834, 0, 0, 1.426, 0.137, 0.045);
    for (let i = 0; i < 7; i++) {
      const x = side * (0.207 + 0.205 * i);
      box("oxide", x, 0, 0.028, 0.176, 0.105, 0.019);
      ring(
        live ? "seal" : i % 3 ? "live" : "amber",
        0.025,
        0.012,
        0.017,
        x,
        0,
        0.044,
      );
    }
  }
  box("resin", 0, 0.46, 0, 0.099, 0.782, 0.07);
  for (let i = 0; i < 6; i++)
    box("slate", 0, 0.168 + i * 0.113, 0.043, 0.063, 0.078, 0.017);
  part("warning", 0, -0.501, 0.171, 0.071, -0.824, 0.711);
  for (const s of [-1, 1])
    ring(s === 1 ? "live" : "coating", 0.034, 0.03, 0, s * 0.178, 0, 0);
  part("boost", -0.625, 0.315, 0.165, -0.631, -0.373, 1.018);
  for (const s of [-1, 1]) {
    ring("brass", 0.091, 0.198, 0, s * 0.139);
    ring("resin", 0.114, 0.15, 0, s * 0.139, 0, 0.129);
  }
  part("switches", 2.306, 0.527, 0, 1.594, -1.532, 0.504);
  for (const x of [-1.39, -0.97, -0.626, -0.28, 0.285, 0.626, 0.97, 1.39]) {
    ring("oxide", 0.069, 0.109, 0, x);
    box("resin", x, 0, -0.06, 0.162, 0.034, 0.036);
    ring("glass", 0.042, 0.085, 0, x, 0, 0.094);
  }
  part("bulbs", 0, 0.457, -0.299, -3.81, 1.614, -0.581);
  knob();
  part("rheostat", 2.144, -0.54, 0.097, -1.375, -1.512, 0.685);
  const fascia = profile(0.993);
  for (const s of [-1, 1]) {
    const arc = new T.Path();
    arc.absarc(s * 0.625, 0.079, 0.491, -0.88, Math.PI + 0.88, false);
    arc.closePath();
    fascia.holes.push(arc);
    const aux = new T.Path();
    aux.moveTo(s * 1.202, -0.314);
    aux.lineTo(s * 1.202, 0.493);
    aux.lineTo(s * 1.479, 0.493);
    aux.lineTo(s * 1.588, -0.314);
    aux.closePath();
    fascia.holes.push(aux);
    const lamps = new T.Path();
    lamps.moveTo(0.11 * s, -0.585);
    lamps.lineTo(0.11 * s, -0.42);
    lamps.lineTo(1.56 * s, -0.42);
    lamps.lineTo(1.56 * s, -0.585);
    lamps.closePath();
    fascia.holes.push(lamps);
    for (const t of [-1, 1])
      sloped(
        "coating",
        s * 0.203 + t * 0.023,
        0.574,
        0,
        0.058,
        0.02,
        0.026,
        -s * t * 0.692,
      );
  }
  const strip = new T.Path();
  strip.moveTo(-0.051, -0.393);
  strip.lineTo(0.051, -0.393);
  strip.lineTo(0.051, 0.355);
  strip.lineTo(-0.051, 0.355);
  strip.closePath();
  fascia.holes.push(strip);
  plate(fascia, "seal", 0, 0, 0, 0.023, "z", 0.002);
  surround(1.014, 0.984, 0.075, -0.018);
  part("mask", 0, 0, 0.241, 3.692, 0.682, 1.118);
  plate(profile(1.005), "glass", 0, 0, 0, 0.023);
  part("lens", 0, 0, 0.313, 3.692, -0.915, 1.612, 0.065);
  return tracks;
}
