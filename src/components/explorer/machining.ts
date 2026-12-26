import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { applyFinish, finishes, hardware } from "./surfaces";
import type { Track } from "./model";

const palette = {
  paint: 0x56858a,
  vinyl: 0x756651,
  weave: 0x544c42,
  suede: 0xc1ac8e,
  sand: 0xd8b265,
  casting: 0xbdbab0,
  polished: 0xe6e4da,
  steel: 0x919ba1,
  oxide: 0x39434a,
  brass: 0xc19653,
  copper: 0xae6435,
  seal: 0x292b28,
  coating: 0x295a56,
  live: 0xa03224,
  glass: 0xbad7dd,
  chrome: 0xe3e9ec,
  red: 0xc51f17,
  ice: 0x2e82b1,
  orange: 0xe98218,
  ivory: 0xd3cab1,
  slate: 0x374c69,
  amber: 0xcd852a,
  resin: 0x22272c,
};
export type Finish = keyof typeof palette;
type Point = [number, number];
export const tau = Math.PI * 2;
export function machining(assembly: string) {
  const tracks: Track[] = [];
  let pieces: T.BufferGeometry[] = [];
  const put = (
    g: T.BufferGeometry,
    finish: Finish,
    x: number,
    y: number,
    z = 0,
  ) => {
    const geo = g.index ? g.toNonIndexed() : g;
    if (geo !== g) g.dispose();
    geo.deleteAttribute("uv");
    geo.translate(x, y, z);
    const count = geo.attributes.position.count;
    const color = new T.Color(palette[finish]),
      rgb = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) color.toArray(rgb, i * 3);
    geo.setAttribute("color", new T.BufferAttribute(rgb, 3));
    applyFinish(
      geo,
      finish in finishes
        ? finishes[finish as keyof typeof finishes]
        : finishes.plastic,
    );
    pieces.push(geo);
  };
  function group(name: string, dy = 0, dx = 0, dz = 0, station = 0) {
    const g = mergeGeometries(pieces);
    pieces.forEach((p) => p.dispose());
    pieces = [];
    g.computeBoundingBox();
    const mesh = new T.Mesh(g, hardware(true));
    mesh.name = name;
    mesh.userData.assembly = assembly;
    mesh.userData.station = station;
    tracks.push({ mesh, view: "detail", travel: new T.Vector3(dx, dy, dz) });
  }
  function box(
    m: Finish,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0.012,
  ) {
    put(new RoundedBoxGeometry(w, h, d, 1, r), m, x, y, z);
  }
  function turn(
    m: Finish,
    x: number,
    y: number,
    profile: Point[],
    axis = "y",
    z = 0,
    segments = 36,
    start = 0,
    sweep = tau,
  ) {
    const points = [...profile, profile[0]].map(
      ([r, h]) => new T.Vector2(r, h),
    );
    const g = new T.LatheGeometry(points, segments, start, sweep);
    if (axis === "x") g.rotateZ(-Math.PI / 2);
    if (axis === "z") g.rotateX(Math.PI / 2);
    put(g, m, x, y, z);
  }
  function sleeve(
    m: Finish,
    x: number,
    y: number,
    r: number,
    b: number,
    w: number,
    axis = "y",
    z = 0,
    n = 30,
  ) {
    const h = w / 2,
      k = Math.min(w * 0.105, (r - b) * 0.14, 0.009);
    turn(
      m,
      x,
      y,
      [
        [b, -h],
        [r - k, -h],
        [r, -h + k],
        [r, h - k],
        [r - k, h],
        [b, h],
      ],
      axis,
      z,
      n,
    );
  }
  function disc(
    m: Finish,
    x: number,
    y: number,
    r: number,
    w: number,
    z = 0,
    n = 20,
  ) {
    put(new T.CylinderGeometry(r, r, w, n), m, x, y, z);
  }
  function path(m: Finish, r: number, points: T.Vector3[], n: number) {
    put(
      new T.TubeGeometry(new T.CatmullRomCurve3(points), n, r, 9, false),
      m,
      0,
      0,
    );
  }

  function hole(shape: T.Shape, x: number, y: number, r: number) {
    const h = new T.Path();
    h.absarc(x, y, r, 0, tau, true);
    shape.holes.push(h);
  }
  function plate(
    shape: T.Shape,
    m: Finish,
    x: number,
    y: number,
    z: number,
    width: number,
    axis = "z",
    edge = 0.006,
  ) {
    const geo = new T.ExtrudeGeometry(shape, {
      depth: width,
      bevelEnabled: !!edge,
      bevelSegments: 1,
      bevelSize: edge,
      bevelThickness: edge,
      curveSegments: 16,
    }).translate(0, 0, -width / 2);
    if (axis === "x") geo.rotateY(Math.PI / 2);
    if (axis === "y") geo.rotateX(-Math.PI / 2);
    put(geo, m, x, y, z);
  }
  function radial(
    n: number,
    fn: (c: number, s: number, a: number, i: number) => void,
    phase = 0,
  ) {
    for (let i = 0; i < n; i++) {
      const angle = phase + (tau * i) / n;
      fn(Math.cos(angle), Math.sin(angle), angle, i);
    }
  }
  // Cut the tooth profile and the bore from a single blank. Pitch is illustrative.
  function gear(
    m: Finish,
    x: number,
    y: number,
    z: number,
    r: number,
    b: number,
    w: number,
    n: number,
    axis = "z",
    spokes = 0,
    phase = 0,
  ) {
    const shape = new T.Shape(),
      step = tau / n,
      tip = (r * 1.45) / n;
    radial(
      n,
      (_c, _s, a, i) => {
        for (const [t, delta] of [
          [0, -1],
          [0.18, -1],
          [0.34, 0.9],
          [0.66, 0.9],
          [0.82, -1],
        ]) {
          const angle = a + step * t,
            length = r + tip * delta;
          shape[i === 0 && !t ? "moveTo" : "lineTo"](
            Math.cos(angle) * length,
            Math.sin(angle) * length,
          );
        }
      },
      phase,
    );
    shape.closePath();
    hole(shape, 0, 0, b);
    if (spokes)
      radial(spokes, (c, s) =>
        hole(shape, c * r * 0.59, s * r * 0.59, r * 0.157),
      );
    plate(shape, m, x, y, z, w, axis, 0.004);
  }
  function tube(m: Finish, r: number, coords: [number, number, number][]) {
    path(
      m,
      r,
      coords.map((p) => new T.Vector3(...p)),
      32,
    );
  }
  function fasteners(
    axis: "x" | "z",
    x: number,
    y: number,
    z: number,
    r: number,
    n: number,
    size = 0.05,
  ) {
    radial(n, (c, s) => {
      const u = x + (axis === "x" ? 0 : r * c),
        v = y + r * s,
        h = z + (axis === "x" ? r * c : 0);
      sleeve("oxide", u, v, size * 1.12, 0, size * 0.33, axis, h, 14);
      sleeve(
        "polished",
        u + (axis === "x" ? size * 0.45 : 0),
        v,
        size * 0.88,
        0,
        size * 0.74,
        axis,
        h + (axis === "z" ? size * 0.45 : 0),
        6,
      );
    });
  }
  function rollers(
    x: number,
    y: number,
    z: number,
    r: number,
    axis = "x",
    reverse = 1,
  ) {
    const k = r * 0.21;
    sleeve("steel", x, y, r * 0.84, r * 0.65, k * 1.94, axis, z);
    for (const side of [-1, 1])
      sleeve(
        "brass",
        x + (axis === "x" ? side * k * 0.81 : 0),
        y + (axis === "y" ? side * k * 0.81 : 0),
        r * 0.98,
        r * 0.81,
        0.022,
        axis,
        z + (axis === "z" ? side * k * 0.81 : 0),
      );
    radial(16, (c, s, a) => {
      const g = new T.CylinderGeometry(
        0.72 * k,
        0.83 * k,
        1.52 * k,
        10,
      ).rotateZ(0.16 * reverse);
      if (axis === "x") g.rotateZ(-Math.PI / 2).rotateX(a);
      else if (axis === "y") g.rotateY(-a);
      else g.rotateX(Math.PI / 2).rotateZ(a);
      put(
        g,
        "polished",
        x + (axis === "x" ? 0 : r * c),
        y + (axis === "x" ? r * c : axis === "z" ? r * s : 0),
        z + (axis === "z" ? 0 : r * s),
      );
    });
  }
  return {
    tracks,
    put,
    turn,
    group,
    box,
    sleeve,
    disc,
    path,
    plate,
    hole,
    radial,
    gear,
    tube,
    fasteners,
    rollers,
  };
}
