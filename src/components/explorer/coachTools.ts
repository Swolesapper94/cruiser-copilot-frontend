import * as T from "three";
import { bench } from "./bodyTools";
import type { Finish } from "./machining";

export type Outline = [number, number][];
export const sides = [-1, 1];
export function pressing(points: Outline) {
  const shape = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)));
  shape.closePath();
  return shape;
}
export function aperture(w: number, h: number, x = 0, y = 0, r = 0.065) {
  const a = x - w / 2,
    b = x + w / 2,
    c = y - h / 2,
    d = y + h / 2;
  const p = new T.Shape();
  p.moveTo(a + r, c);
  p.lineTo(b - r, c);
  p.quadraticCurveTo(b, c, b, c + r);
  p.lineTo(b, d - r);
  p.quadraticCurveTo(b, d, b - r, d);
  p.lineTo(a + r, d);
  p.quadraticCurveTo(a, d, a, d - r);
  p.lineTo(a, c + r);
  p.quadraticCurveTo(a, c, a + r, c);
  return p;
}
export function coach(id: string) {
  const m = bench(id),
    { box, ring, plate, tube } = m;
  function bead(points: Outline, f: Finish, r: number, z = 0, closed = true) {
    const pts = closed ? [...points, points[0]] : points;
    // Keep the lips straight between the radiused corners.
    for (let i = 1; i < pts.length; i++) {
      const [x, y] = pts[i - 1],
        [u, v] = pts[i];
      const a = Math.atan2(v - y, u - x);
      m.put(
        new T.CylinderGeometry(r, r, Math.hypot(u - x, v - y), 10).rotateZ(
          a - Math.PI / 2,
        ),
        f,
        (x + u) / 2,
        (y + v) / 2,
        z,
      );
      m.put(new T.SphereGeometry(r, 10, 6), f, x, y, z);
    }
  }
  function hinge(x: number, y: number, z = 0) {
    for (const s of sides) {
      const p = aperture(0.161, 0.212, 0, 0, 0.018);
      for (const d of sides) m.hole(p, 0, d * 0.058, 0.022);
      plate(p, "casting", x + s * 0.092, y, z, 0.034);
      ring("steel", 0.046, 0.115, 0.02, x, y + s * 0.059, z + 0.026, "y");
    }
    ring("polished", 0.021, 0.27, 0, x, y, z + 0.026, "y");
    ring("oxide", 0.033, 0.024, 0, x, y + 0.136, z + 0.026, "y");
  }
  function lever(x = 0, y = 0, w = 0.4) {
    box("resin", x, y, 0, w, 0.162, 0.074, 0.035);
    box("oxide", x, y, 0.041, w * 0.83, 0.11, 0.033, 0.016);
    box("chrome", x, y + 0.024, 0.069, w * 0.77, 0.068, 0.048, 0.021);
  }
  function latch(x = 0, y = 0) {
    const p = aperture(0.249, 0.296, 0, 0, 0.033);
    m.hole(p, 0, 0, 0.064);
    for (const s of sides) m.hole(p, s * 0.081, s * 0.1, 0.017);
    plate(p, "steel", x, y, 0, 0.085);
    m.turn(
      "oxide",
      x,
      y,
      [
        [0.04, 0],
        [0.089, 0],
        [0.089, 0.059],
        [0.04, 0.059],
      ],
      "z",
      0.044,
      24,
      0.6,
      4.8,
    );
    m.sloped("brass", x + 0.104, y, 0.09, 0.042, 0.237, 0.025, 0.22);
    ring("casting", 0.023, 0.048, 0, x + 0.095, y + 0.08, 0.105);
  }
  function link(a: number, b: number, c: number, d: number, z = 0) {
    tube("steel", 0.014, [
      [a, b, z + 0.07],
      [a, b, z],
      [a + (c - a) * 0.22, b, z],
      [a + (c - a) * 0.78, d, z],
      [c, d, z],
      [c, d, z + 0.07],
    ]);
    for (const [x, y] of [
      [a, b],
      [c, d],
    ])
      ring("ivory", 0.032, 0.053, 0.014, x, y, z + 0.06);
  }
  function lock() {
    ring("oxide", 0.088, 0.145);
    ring("chrome", 0.095, 0.029, 0, 0, 0, 0.079);
    ring("steel", 0.065, 0.016, 0, 0, 0, 0.102);
    box("seal", 0, 0, 0.114, 0.014, 0.072, 0.01);
    box("brass", 0, -0.06, -0.091, 0.054, 0.16, 0.028);
  }
  function stay(x: number, h: number) {
    ring("seal", 0.039, h * 0.56, 0, x, h * 0.21, 0, "y");
    ring("polished", 0.02, h * 0.46, 0, x, -h * 0.26, 0, "y");
    for (const s of sides) ring("oxide", 0.055, 0.083, 0.021, x, s * h * 0.5);
  }
  function wiper(x = 0) {
    ring("resin", 0.098, 0.065, 0, x);
    ring("steel", 0.058, 0.173, 0, x, 0, 0, "z", 6);
    ring("polished", 0.032, 0.283, 0, x);
    box("oxide", x - 0.19, 0.028, 0.152, 0.43, 0.045, 0.053);
    box("seal", x - 0.31, 0.07, 0.187, 0.533, 0.031, 0.032);
  }
  return { ...m, bead, hinge, lever, latch, link, lock, stay, wiper };
}
