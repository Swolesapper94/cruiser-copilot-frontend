import * as T from "three";
import { machining, tau } from "./machining";

// EM-84, 106–111. X runs from the crank nose to the rear flange.
// Share cylinder indices with the head. The spread offsets are inspection
// positions, independent of the assembled crank and rod kinematics.
export function makeBottom() {
  const {
    tracks,
    group,
    put,
    turn,
    sleeve,
    box,
    plate,
    hole,
    gear,
    fasteners,
  } = machining("bottom");
  const sides = [-1, 1],
    pitch = 1.12;
  const deck = new T.Shape();
  deck.moveTo(-3.54, -0.86);
  deck.lineTo(3.54, -0.86);
  deck.lineTo(3.54, 0.86);
  deck.lineTo(-3.54, 0.86);
  deck.closePath();
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * pitch;
    hole(deck, x, 0, 0.493);
    for (const s of sides) {
      hole(deck, x, s * 0.65, 0.062);
      box("casting", x, 0.98, s * 0.791, 1.02, 1.46, 0.117, 0.057);
      sleeve("oxide", x, 1.08, 0.22, 0, 0.04, "z", s * 0.854);
      sleeve("brass", x, 1.08, 0.197, 0.158, 0.057, "z", s * 0.863);
    }
  }
  for (let i = 0; i < 13; i++)
    for (const s of sides) {
      const x = (i - 6) * pitch * 0.5;
      hole(deck, x, s * 0.765, 0.046);
      box("steel", x, 1, s * 0.86, 0.073, 1.51, 0.076);
    }
  plate(deck, "casting", 0, 1.78, 0, 0.25, "y", 0.005);
  for (const s of sides) box("steel", 0, 0.146, s * 0.765, 7.08, 0.18, 0.24);
  for (let i = 0; i < 6; i++)
    sleeve("steel", (i - 2.5) * pitch, 1.2, 0.525, 0.482, 1.39);
  group("block", 3.49, -1.61, -3.95);
  for (let i = 0; i < 7; i++) {
    const x = (i - 3) * pitch;
    sleeve("polished", x, 0, 0.276, 0, 0.4, "x");
    sleeve("oxide", x, 0, 0.2764, 0, 0.031, "x", 0);
    for (const s of sides)
      if ((i !== 0 || s > 0) && (i !== 6 || s < 0)) {
        sleeve("steel", x + s * 0.193, 0, 0.321, 0, 0.049, "x");
      }
  }
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * pitch,
      angle = ([0, 1, -1, -1, 1, 0][i] * tau) / 3,
      cy = 0.39 * Math.cos(angle),
      cz = 0.39 * Math.sin(angle);
    sleeve("polished", x, cy, 0.235, 0, 0.34, "x", cz);
    for (const s of sides) {
      const web = new T.Shape();
      web.moveTo(-0.25, 0.41);
      web.quadraticCurveTo(0, 0.89, 0.25, 0.41);
      web.lineTo(0.422, -0.29);
      web.quadraticCurveTo(0, -0.69, -0.422, -0.29);
      web.closePath();
      const geo = new T.ExtrudeGeometry(web, {
        depth: 0.17,
        bevelSegments: 2,
        bevelSize: 0.023,
        bevelThickness: 0.02,
      })
        .translate(0, 0, -0.085)
        .rotateY(Math.PI / 2)
        .rotateX(angle);
      put(geo, "oxide", x + s * 0.278, 0);
    }
  }
  sleeve("steel", -3.84, 0, 0.187, 0, 0.57, "x");
  box("polished", -3.879, 0.189, 0, 0.29, 0.046, 0.049);
  sleeve("steel", 3.684, 0, 0.445, 0.115, 0.267, "x");
  fasteners("x", 3.829, 0, 0, 0.321, 8);
  group("crank");
  for (const s of sides) {
    for (let j = -3; j <= 3; j++) {
      turn(
        "copper",
        j * pitch,
        0,
        [
          [0.28, -0.146],
          [0.315, -0.146],
          [0.315, 0.146],
          [0.28, 0.146],
        ],
        "x",
        0,
        28,
        s === 1 ? Math.PI : 0,
        Math.PI,
      );
      turn(
        "polished",
        j * pitch,
        0,
        [
          [0.276, -0.14],
          [0.28, -0.14],
          [0.28, 0.14],
          [0.276, 0.14],
        ],
        "x",
        0,
        26,
        s === 1 ? Math.PI : 0,
        Math.PI,
      );
    }
    group(s > 0 ? "upper" : "lower", s * 0.707, 0, s > 0.1 ? -0.54 : 0);
  }
  for (const s of sides)
    turn(
      "brass",
      0.171 * s,
      0,
      [
        [0.281, -0.019],
        [0.41, -0.019],
        [0.41, 0.019],
        [0.281, 0.019],
      ],
      "x",
      0,
      30,
      Math.PI,
      Math.PI,
    );
  group("thrust", 0.23, 0.02, 1.35);
  for (const s of sides) box("casting", 0, -0.12, 0.734 * s, 7.064, 0.26, 0.29);
  for (let i = -3; i <= 3; i++) {
    const x = i * pitch;
    turn(
      "steel",
      x,
      0,
      [
        [0.316, -0.16],
        [0.477, -0.16],
        [0.477, 0.16],
        [0.316, 0.16],
      ],
      "x",
      0,
      28,
      0,
      Math.PI,
    );
    for (const s of sides)
      box("casting", x, -0.22, s * 0.51, 0.302, 0.44, 0.374, 0.041);
  }
  group("bridge", -1.38);
  for (let i = -3; i <= 3; i++)
    for (const s of sides) {
      sleeve("steel", i * pitch, -0.1, 0.06, 0, 0.68, "y", s * 0.523, 14);
      sleeve("oxide", i * pitch, -0.52, 0.118, 0, 0.16, "y", s * 0.523, 6);
    }
  group("bolts", -2.208);
  sleeve("casting", 3.54, 0, 0.64, 0.375, 0.12, "x");
  fasteners("x", 3.608, 0, 0, 0.553, 8, 0.063);
  group("rear", 0, 0.923);
  sleeve("seal", 3.609, 0, 0.401, 0.296, 0.114, "x");
  group("seal", 0, 1.435);
  gear("steel", 3.975, 0, 0, 1.139, 0.18, 0.251, 78, "x");
  sleeve("polished", 4.124, 0, 1.048, 0.61, 0.089, "x");
  fasteners("x", 4.139, 0, 0, 0.349, 8, 0.062);
  group("flywheel", 0.57, 2.49);
  gear("oxide", 3.951, 0, 0, 1.12, 0.13, 0.062, 78, "x", 8);
  fasteners("x", 4.015, 0, 0, 0.362, 8);
  group("plate", -1.861, 2.62);

  for (let i = 0; i < 6; i++) {
    const n = i + 1,
      x = (i - 2.5) * pitch,
      angle = ([0, 1, -1, -1, 1, 0][i] * tau) / 3;
    const y = 0.39 * Math.cos(angle),
      z = 0.39 * Math.sin(angle),
      len = 1.133,
      dy = Math.sqrt(len ** 2 - z ** 2),
      p = y + dy,
      tilt = -Math.asin(z / len);
    const item = (name: string, to: number, dx = 0, dz = 0) =>
      group(name, to - p, dx, dz, n);
    turn("casting", x, p, [
      [0.355, -0.383],
      [0.45, -0.383],
      [0.471, -0.333],
      [0.471, 0.092],
      [0.436, 0.092],
      [0.436, 0.145],
      [0.471, 0.145],
      [0.471, 0.187],
      [0.436, 0.187],
      [0.436, 0.217],
      [0.471, 0.217],
      [0.471, 0.251],
      [0.436, 0.251],
      [0.436, 0.279],
      [0.471, 0.279],
      [0.471, 0.36],
      [0.455, 0.38],
      [0.215, 0.38],
      [0.195, 0.354],
      [0.235, 0.273],
      [0.173, 0.213],
      [0.082, 0.256],
      [0, 0.28],
      [0, 0.147],
      [0.355, 0.098],
    ]);
    for (const side of sides)
      sleeve("steel", x + side * 0.326, p, 0.182, 0.133, 0.278, "x");
    item("piston" + n, 3.19);
    for (const [k, ring] of ["oilRing", "second", "topRing"].entries()) {
      const a = [0.118, 0.202, 0.265][k],
        h = k === 0 ? 0.021 : 0.012;
      turn(
        k === 1 ? "oxide" : "polished",
        x,
        p + a,
        [
          [0.433, -h],
          [0.481, -h],
          [0.481, h],
          [0.433, h],
        ],
        "y",
        0,
        46,
        k * 2,
        tau - 0.075,
      );
      if (!k)
        put(
          new T.TorusGeometry(0.423, 0.017, 7, 55).rotateX(Math.PI / 2),
          "brass",
          x,
          p + a,
        );
      item(ring, 3.75 + k * 0.221);
    }
    sleeve("polished", x, p, 0.132, 0.084, 0.797, "x");
    item("pin", 2.961, 0, 0.981);
    for (const s of sides)
      turn(
        "oxide",
        x + s * 0.417,
        p,
        [
          [0.121, -0.013],
          [0.146, -0.013],
          [0.146, 0.013],
          [0.121, 0.013],
        ],
        "x",
        0,
        28,
        0.39,
        tau - 0.53,
      );
    item("clips", 2.965, 0, 1.345);
    sleeve("brass", x, p, 0.155, 0.132, 0.255, "x");
    item("bush", 2.601, 0, 1.293);
    sleeve("steel", x, p, 0.207, 0.156, 0.232, "x");
    for (const s of sides)
      put(
        new T.BoxGeometry(0.152, len - 0.344, 0.05).rotateX(tilt),
        "steel",
        x,
        y + dy / 2 + 0.037,
        z / 2 + s * 0.087,
      );
    put(
      new T.BoxGeometry(0.085, len - 0.309, 0.18).rotateX(tilt),
      "oxide",
      x,
      y + dy / 2 + 0.034,
      z / 2,
    );
    for (const s of sides) {
      const start = s > 0 ? Math.PI : 0;
      turn(
        "steel",
        x,
        y,
        [
          [0.265, -0.138],
          [0.376, -0.138],
          [0.376, 0.138],
          [0.265, 0.138],
        ],
        "x",
        z,
        22,
        start,
        Math.PI,
      );
      for (const sign of sides)
        box("steel", x, y + s * 0.083, z + sign * 0.314, 0.254, 0.162, 0.167);
      if (s === 1) item("rod", 2.254, 0, -z);
      else group("cap", 0.542 - y, 0, -z + 1.018, n);
      turn(
        "copper",
        x,
        y,
        [
          [0.235, -0.12],
          [0.261, -0.12],
          [0.261, 0.12],
          [0.235, 0.12],
        ],
        "x",
        z,
        26,
        start,
        Math.PI,
      );
      group("bearing", 0.993 - y + s * 0.104, 0, -z + 1.319, n);
    }
    for (const s of sides) {
      sleeve("steel", x, y, 0.041, 0, 0.444, "y", z + s * 0.319, 12);
      sleeve("oxide", x, y - 0.24, 0.072, 0, 0.1, "y", z + s * 0.319, 6);
    }
    group("rodBolts", 0.014 - y, 0, -z + 1.318, n);
  }
  return tracks;
}
