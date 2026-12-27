import * as T from "three";
import type { gearTools } from "./gearTools";

// RM184E AT-30–33 and the five 3512 views. Cutaway envelopes and
// representative spool sets only. No hydraulic port or bolt drilling template.
export function hydraulicStack(m: ReturnType<typeof gearTools>) {
  const { box, sleeve, plate, hole, group, turn, spring, tube } = m;
  const outline = (w: number, d: number, r: number) => {
    const s = new T.Shape();
    s.moveTo(-w + r, -d);
    s.lineTo(w - r, -d);
    s.lineTo(w, -d + r);
    s.lineTo(w, d - r);
    s.lineTo(w - r, d);
    s.lineTo(-w + r, d);
    s.lineTo(-w, d - r);
    s.lineTo(-w, -d + r);
    s.closePath();
    return s;
  };
  const bolt = (x: number, z: number, y: number, h: number, r: number) => {
    sleeve("steel", x, y + h / 2, r * 0.5, 0, h, "y", z, 12);
    sleeve("steel", x, y - 0.007, r * 1.2, r * 0.48, 0.014, "y", z, 16);
    sleeve("polished", x, y - 0.029, r, 0, 0.033, "y", z, 6);
  };
  // Reuse the same centre lines for the castings, separator, seals and
  // representative set hardware. Coordinates are in the display model only.
  const mounting = Array.from({ length: 9 }, (_, i) => -0.95 + i * 0.2375);
  const section = [-0.83, -0.59, 0.12, 0.36];
  function bores(shape: T.Shape, x = 0, half = 1.036) {
    for (const u of [...mounting, ...section]) {
      if (Math.abs(u - x) > half - 0.038) continue;
      for (const sign of [-1, 1]) hole(shape, u - x, sign * 0.46, 0.027);
    }
  }
  // Bodies open along their mating plane. Split the uppers to leave the bores visible.
  for (const [id, x, half, dx, y] of [
    ["frontBody", -0.658, 0.376, -1.18, -0.76],
    ["rearBody", 0.378, 0.655, 0.68, -0.76],
    ["lowerBody", 0, 1.034, 0, -0.94],
  ] as const) {
    const casting = outline(half, 0.542, 0.073);
    bores(casting, x, half);
    plate(casting, "casting", x, y, 0, 0.065, "y", 0.004);
    const top = id === "lowerBody" ? -1 : 1;
    for (let i = -1; i <= 1; i++) {
      const z = i * 0.274;
      for (const sign of [-1, 1])
        box(
          "casting",
          x,
          y + top * 0.055,
          z + sign * 0.074,
          half * 1.73,
          0.072,
          0.027,
          0.006,
        );
      for (const end of [-1, 1])
        sleeve(
          "casting",
          x + end * half * 0.875,
          y + top * 0.062,
          0.08,
          0.048,
          0.073,
          "x",
          z,
          24,
        );
    }
    group(id, id === "lowerBody" ? -1.39 : -0.53, dx, 0.48);
  }
  for (const [y, finish] of [
    [-0.818, "seal"],
    [-0.85, "steel"],
    [-0.882, "seal"],
  ] as const) {
    const s = outline(1.036, 0.541, 0.08);
    bores(s);
    for (let i = 0; i < 6; i++)
      for (const z of [-0.21, 0.07, 0.29]) hole(s, -0.85 + i * 0.326, z, 0.044);
    plate(s, finish, 0, y, 0, finish === "steel" ? 0.039 : 0.018, "y", 0.001);
    group("separator", -0.88 + (y + 0.85) * 4, -0.27, 0.48);
  }
  // Illustrative selector in its own clear bore. The stroke is an index
  // for the seven ranges in ATH021F fig. 2, never a spool measurement.
  turn(
    "polished",
    -0.658,
    -0.698,
    [
      [0, -0.49],
      [0.024, -0.49],
      [0.024, -0.38],
      [0.036, -0.38],
      [0.036, -0.32],
      [0.018, -0.32],
      [0.018, -0.18],
      [0.043, -0.18],
      [0.043, -0.12],
      [0.018, -0.12],
      [0.018, -0.025],
      [0.043, -0.025],
      [0.043, 0.032],
      [0.018, 0.032],
      [0.018, 0.133],
      [0.043, 0.133],
      [0.043, 0.203],
      [0, 0.203],
    ],
    "x",
    0,
  );
  group("manualValve", -0.53, -1.18, 0.48);
  for (const z of [-0.274, 0.274]) {
    const x = -0.7,
      y = -0.698;
    turn(
      "polished",
      x,
      y,
      [
        [0, -0.244],
        [0.04, -0.244],
        [0.04, -0.201],
        [0.022, -0.201],
        [0.022, -0.06],
        [0.044, -0.06],
        [0.044, -0.015],
        [0.022, -0.015],
        [0.022, 0.078],
        [0.044, 0.078],
        [0.044, 0.135],
        [0, 0.135],
      ],
      "x",
      z,
    );
    spring(x + 0.21, y, z, 0.029, 0.148);
    sleeve("steel", x + 0.308, y, 0.044, 0, 0.042, "x", z);
  }
  group("spools", -0.48, -2.25, 0.48);
  for (const z of [-0.36, 0.39])
    tube("steel", 0.017, [
      [-0.86, -0.646, z],
      [-0.83, -0.578, z],
      [-0.24, -0.578, z],
      [0.025, -0.578, z * 0.71],
      [0.56, -0.578, z * 0.71],
      [0.61, -0.643, z * 0.71],
    ]);
  group("valve", -0.22, -0.53, 0.49);
  for (const s of [-1, 1])
    for (const t of [-1, 1])
      sleeve("seal", 0.341 * s, -0.653, 0.078, 0.042, 0.068, "y", 0.21 * t);
  group("gaskets", -0.23, -1.75, 0.49);
  // Show representative set hardware separately from the case attachment set.
  for (const z of [-0.46, 0.46])
    for (const x of section) bolt(x, z, -0.978, 0.25, 0.036);
  group("setBolts", -1.81, -1.37, 0.43);
  for (const z of [-0.46, 0.46])
    for (const x of mounting) bolt(x, z, -0.98, 0.34, 0.042);
  group("bodyBolts", -1.84, 0.53, 0.43);
  const pickup = outline(0.71, 0.39, 0.085);
  const gasket = outline(0.71, 0.39, 0.085);
  gasket.holes.push(outline(0.59, 0.267, 0.057));
  for (const z of [-0.335, 0.335])
    for (let i = -2; i <= 2; i++) {
      const x = i * 0.29;
      for (const p of [gasket, pickup]) hole(p, x, z, 0.021);
      bolt(x, z, -1.153, 0.155, 0.035);
    }
  group("pickupBolts", -2.32, 1.25, 0.25);
  plate(gasket, "seal", 0, -1.092, 0, 0.019, "y", 0.001);
  group("pickupSeal", -1.73, 1.25, 0.25);
  plate(pickup, "steel", 0, -1.126, 0, 0.044, "y", 0.003);
  box("oxide", 0, -1.167, 0, 1.24, 0.061, 0.565, 0.03);
  for (let i = -14; i <= 14; i++)
    box("steel", i * 0.04, -1.2, 0, 0.011, 0.009, 0.48, 0.002);
  for (const z of [-0.2, 0, 0.2])
    box("steel", 0, -1.2, z, 1.16, 0.011, 0.014, 0.002);
  group("strainer", -2, 1.25, 0.25);
  const rim = outline(1.228, 0.724, 0.11);
  rim.holes.push(outline(1.112, 0.605, 0.071));
  for (const s of [-1, 1]) {
    const secure = (x: number, z: number) => {
      hole(rim, x, -z, 0.025);
      bolt(x, z, -1.058, 0.2, 0.041);
    };
    for (let i = 0; i < 8; i++) secure(-0.985 + i * 0.281, s * 0.66);
    for (const z of [-0.28, 0.28]) secure(1.17 * s, z);
  }
  group("panBolts", -3.21, -0.76, 0.22);
  plate(rim, "seal", 0, -1.017, 0, 0.024, "y", 0.001);
  group("panSeal", -2.32, -0.76, 0.22);
  plate(rim, "oxide", 0, -1.045, 0, 0.027, "y", 0.002);
  for (const s of [-1, 1]) {
    box("oxide", 0, -1.204, 0.615 * s, 2.24, 0.336, 0.046);
    box("oxide", 1.109 * s, -1.204, 0, 0.046, 0.336, 1.204);
    box("seal", 0.69 * s, -1.335, 0, 0.26, 0.038, 0.184);
  }
  const floor = outline(1.12, 0.635, 0.05);
  hole(floor, 0.84, -0.283, 0.053);
  plate(floor, "oxide", 0, -1.377, 0, 0.055, "y", 0.003);
  group("pan", -2.71, -0.76, 0.22);
  sleeve("copper", 0.84, -1.412, 0.092, 0.053, 0.015, "y", 0.283);
  bolt(0.84, 0.283, -1.421, 0.089, 0.086);
  group("drain", -3.34, -0.76, 0.22);
}
