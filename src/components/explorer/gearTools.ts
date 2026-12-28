import * as T from "three";
import { machining, tau, type Finish } from "./machining";

// X is the shaft axis. Pitch, tooth counts and inspection cutaways are illustrative.
export function gearTools(id: string) {
  const m = machining(id);
  const { radial, put, turn, sleeve, hole, box, gear } = m;
  function race(
    x: number,
    y: number,
    r: number,
    b: number,
    w: number,
    f: Finish = "steel",
    z = 0,
    n = 46,
  ) {
    sleeve(f, x, y, r, b, w, "x", z, n);
  }
  // Twist the entire flank across the blank. Cut internal splines as negative space.
  function teeth(
    x: number,
    y: number,
    r: number,
    b: number,
    w: number,
    n: number,
    twist = 0,
    finish: Finish = "steel",
    z = 0,
    internal = false,
    clock = 0,
    clearance = false,
  ) {
    const shape = new T.Shape(),
      p = internal ? new T.Path() : shape;
    const pitch = internal ? b : r,
      tip = (1.32 * pitch) / n;
    radial(n, (_, s, a, i) => {
      for (const [u, d] of [
        [0, -1],
        [0.17, -1],
        [clearance ? 0.292 : 0.27, 0],
        [0.39, 0.94],
        [0.61, 0.94],
        [clearance ? 0.708 : 0.73, 0],
        [0.83, -1],
      ]) {
        const t = a + (tau * (u + clock)) / n,
          k = pitch + tip * d;
        p[i === 0 && u === 0 ? "moveTo" : "lineTo"](
          Math.cos(t) * k,
          Math.sin(t) * k,
        );
      }
    });
    p.closePath();
    if (internal) {
      shape.absarc(0, 0, r, 0, tau, false);
      shape.holes.push(p);
    } else hole(shape, 0, 0, b);
    const edge = clearance ? 0.0006 : Math.min(0.004, tip * 0.21, w * 0.12);
    const g = new T.ExtrudeGeometry(shape, {
      depth: w,
      steps: twist ? 4 : 1,
      bevelEnabled: true,
      bevelSize: edge,
      bevelThickness: edge,
      bevelSegments: 1,
      curveSegments: 20,
    }).translate(0, 0, -w / 2);
    if (twist) {
      const pos = g.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const a = (twist * pos.getZ(i)) / pitch,
          c = Math.cos(a),
          s = Math.sin(a),
          u = pos.getX(i),
          v = pos.getY(i);
        pos.setXY(i, c * u - s * v, s * u + c * v);
      }
      g.computeVertexNormals();
    }
    put(g.rotateY(Math.PI / 2), finish, x, y, z);
  }
  function wheel(
    x: number,
    y: number,
    r: number,
    w: number,
    b = 0.156,
    hand = 1,
    below = 0,
    mesh?: { count: number; phase?: number; z?: number },
  ) {
    const inner = Math.max(b + 0.014, r * 0.76);
    // At the pitch point, the bottom of this wheel meets the top
    // of the one below it. Index a tooth opposite a space.
    const count = mesh?.count ?? Math.round(68 * r);
    const z = mesh?.z ?? 0;
    const clock =
      mesh?.phase ?? (below ? (((3 * count + below) / 4) % 1) - 0.5 : 0);
    teeth(
      x,
      y,
      r,
      inner,
      w,
      count,
      hand * 0.36,
      "steel",
      z,
      false,
      clock,
      !!mesh,
    );
    race(x, y, inner + 0.005, b, w * 0.64, "oxide", z);
    race(x, y, Math.min(inner, b + 0.042), b, w + 0.034, "polished", z);
    for (const s of [-1, 1])
      race(
        x + s * w * 0.335,
        y,
        inner - 0.016,
        inner - 0.031,
        w * 0.05,
        "polished",
        z,
      );
  }
  function shaft(x: number, y: number, r: number, w: number) {
    race(x, y, r, 0, w, "polished");
    for (const s of [-1, 1]) {
      teeth(x + s * w * 0.398, y, r * 1.12, r * 0.91, w * 0.16, 21, 0, "steel");
      for (let i = 0; i < 3; i++)
        race(
          x + s * (w * 0.3 - i * 0.026),
          y,
          r * 1.04,
          r * 0.95,
          0.011,
          "oxide",
        );
      race(x + s * w * 0.502, y, 0.94 * r, 0.37 * r, 0.012, "steel");
    }
  }
  function cage(x: number, y: number, r: number, w: number, ball = false) {
    const a = r * (ball ? 0.19 : 0.125);
    for (const s of [-1, 1])
      race(
        x + s * w * 0.412,
        y,
        r + a * 0.78,
        r - a * 0.78,
        w * 0.106,
        "brass",
      );
    radial(ball ? 11 : 19, (c, s) => {
      const g = ball
        ? new T.SphereGeometry(a * 1.12, 14, 10)
        : new T.CylinderGeometry(a, a, w * 0.86, 9).rotateZ(Math.PI / 2);
      put(g, "polished", x, y + c * r, s * r);
    });
    if (ball) {
      race(x, y, r * 1.37, r * 1.19, w, "steel");
      race(x, y, r * 0.815, r * 0.63, w, "steel");
    }
  }
  function sync(x: number, y: number, r = 0.334) {
    teeth(x, y, r, r * 0.87, 0.042, 39, 0, "brass");
    turn(
      "brass",
      x,
      y,
      [
        [r * 0.87, -0.037],
        [r * 0.89, 0.041],
        [r * 0.71, 0.063],
        [r * 0.76, -0.037],
      ],
      "x",
      0,
      56,
    );
    for (let i = 0; i < 3; i++)
      race(x + 0.024 + i * 0.009, y, r * 0.89, r * 0.81, 0.004, "copper");
    radial(3, (c, s, a) =>
      put(
        new T.BoxGeometry(0.086, 0.05, 0.073).rotateX(a),
        "brass",
        x,
        y + c * r * 0.935,
        s * r * 0.935,
      ),
    );
  }
  function slider(x: number, y: number, r = 0.38) {
    teeth(x, y, r, r * 0.78, 0.188, 32, 0, "steel", 0, true);
    for (const s of [-1, 1]) {
      race(x + s * 0.068, y, r + 0.036, r - 0.005, 0.048, "polished");
      race(x + s * 0.041, y, r + 0.006, r - 0.005, 0.01, "oxide");
    }
  }
  function fork(x: number, y: number, r: number, rise = 0) {
    turn(
      "casting",
      x,
      y,
      [
        [r, -0.03],
        [r + 0.067, -0.03],
        [r + 0.067, 0.03],
        [r, 0.03],
      ],
      "x",
      0,
      46,
      -0.38,
      Math.PI + 0.76,
    );
    for (const s of [-1, 1])
      box("brass", x, y - r * 0.21, s * (r + 0.025), 0.077, 0.129, 0.06);
    box("casting", x, y + r + 0.108 + rise / 2, 0, 0.074, 0.18 + rise, 0.125);
    race(x, y + r + 0.195 + rise, 0.091, 0.049, 0.151, "casting");
  }
  function spring(
    x: number,
    y: number,
    z: number,
    r: number,
    l: number,
    axis = "x",
  ) {
    const pts = Array.from({ length: 101 }, (_, i) => {
      const a = i * tau * 0.07,
        p = (i / 100 - 0.5) * l,
        c = Math.cos(a) * r,
        s = Math.sin(a) * r;
      return new T.Vector3(
        x + (axis === "x" ? p : c),
        y + (axis === "x" ? c : p),
        z + s,
      );
    });
    m.path("steel", r * 0.171, pts, 108);
  }
  // Sectioned casting, with ribs and bored lugs on both joint faces.
  function shell(x: number, y: number, r: number, w: number) {
    const h = w / 2;
    function wall(u: number, len: number, a: number, b: number, f: Finish) {
      turn(
        f,
        u,
        y,
        [
          [a, -len / 2],
          [b, -len / 2],
          [b, len / 2],
          [a, len / 2],
        ],
        "x",
        0,
        48,
        Math.PI * 0.13,
        Math.PI * 1.23,
      );
    }
    wall(x, w, r - 0.054, r, "casting");
    for (let i = 1; i < 6; i++)
      wall(x - h + (i * w) / 6, 0.038, r - 0.016, r + 0.052, "casting");
    // Inspection rails follow the sawn edge. Bosses and reinforcing webs break
    // up the broad, sand-cast wall without obscuring rotating parts.
    for (const angle of [0.13, 1.36]) {
      const c = -Math.sin(Math.PI * angle),
        s = Math.cos(Math.PI * angle);
      box("casting", x, y + r * c, r * s, w, 0.112, 0.127);
      for (let i = 0; i < 6; i++) {
        const u = x - w * 0.427 + i * 0.17 * w;
        sleeve("oxide", u, y + r * c + 0.074, 0.047, 0, 0.051, "y", r * s, 6);
        sleeve("polished", u, y + r * c + 0.048, 0.061, 0, 0.021, "y", r * s);
      }
    }
    wall(x - 0.13 * w, 0.115, r, r + 0.08, "oxide");
    wall(x - 0.13 * w, 0.08, r + 0.011, r + 0.086, "casting");
    for (let i = 0; i < 10; i++) {
      const t = Math.PI * (0.15 + (1.18 * i) / 9),
        c = -Math.sin(t),
        s = Math.cos(t);
      put(
        new T.BoxGeometry(w, 0.079, 0.045).rotateX(Math.PI / 2 + t),
        "casting",
        x,
        y + c * r,
        s * r,
      );
      for (const side of [-1, 1]) {
        race(
          x + h * side,
          y + c * (r + 0.055),
          0.083,
          0.038,
          0.173,
          "casting",
          s * (r + 0.055),
          20,
        );
        race(
          x + side * (h + 0.09),
          y + c * (r + 0.055),
          0.062,
          0.036,
          0.011,
          "polished",
          s * (r + 0.055),
          20,
        );
      }
    }
    for (const s of [-1, 1]) {
      wall(x + h * s, 0.104, r - 0.06, r + 0.102, "casting");
      wall(x + (h + 0.055) * s, 0.012, r - 0.048, r + 0.093, "polished");
    }
  }
  function pack(
    x: number,
    y: number,
    r: number,
    b: number,
    n: number,
    w: number,
  ) {
    const step = w / n;
    for (let i = 0; i < n; i++) {
      const u = x - w / 2 + i * step;
      gear("steel", u, y, 0, r, b, step * 0.31, 16, "x");
      race(u + step * 0.5, y, r - 0.029, b - 0.012, step * 0.39, "copper");
      for (const k of [0.8, 0.91])
        race(u + step * 0.71, y, r * k, r * k - 0.008, step * 0.056, "brass");
    }
  }
  return {
    ...m,
    teeth,
    wheel,
    race,
    shaft,
    cage,
    sync,
    slider,
    fork,
    spring,
    shell,
    pack,
  };
}
