import {
  frontSeam, middleSeam, rearSeam, hoodPivotX, screenEdge, gateEdge,
  middlePost, rearPost, windowSpan, roofFront, roofRear, roofCenter,
  roofLength, roofPoint, glassSection, glassBottom, glassTop,
  frontHandle, rearHandle, pullHeight, stripBottom, stripHeight, mouldingSpan,
  glassBounds, windowRow, rearDivision,
} from "./bodyProfile";
import { contour, flareLip } from "./wheelOpening";
import { type PanelId } from "./exteriorPanels";
import { exterior, type Trim as Finish } from "./surfaces";
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Part } from "./parts";
import type { Track } from "./model";

// Authoring template. fitBody maps these control points to the chosen
// bumper, axle, track and roof stations before the truck is displayed.
type V = [number, number, number];
const { PI, cos, sin, sqrt, abs } = Math;
const TAU = PI * 2;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const sat = (v: number) => Math.max(0, Math.min(1, v));
type Kit = "standard" | "touring";
type Batch = {
  doorFlare: boolean;
  panel?: PanelId;
  side: number;
  finish: Finish;
  name: string;
  move: V;
  kit?: Kit;
  option?: Track["option"];
  view: Track["view"];
  pieces: T.BufferGeometry[];
};

// One path for the fixed body return and the selectable seals.front mesh.
export function frontSealPath(s: number) {
  // The front opening shows a painted return, inner weatherstrip and
  // ribbed threshold in the walkaround. The section depths are illustrative.
  const jamb = [
    [frontSeam + 0.05, 1.31], [frontSeam + 0.05, 1.1],
    [frontSeam + 0.06, 0.88], [frontSeam + 0.09, 0.805],
    [frontSeam + 0.16, 0.77], [-0.22, 0.768], [0.14, 0.768],
    [middleSeam - 0.14, 0.77], [middleSeam - 0.08, 0.80],
    [middleSeam - 0.052, 0.87], [middleSeam - 0.047, 1.09],
    [middleSeam - 0.042, 1.32], [middlePost(0.57) - 0.042, 1.66],
    [middlePost(0.86) - 0.044, 1.835], [middlePost(1) - 0.097, 1.881],
    [0.06, 1.885], [-0.11, 1.882], [-0.182, 1.85],
    [-0.315, 1.695], [-0.531, 1.46],
  ].map(([x, y]) => {
    const h = sat((y - 1.325) / 0.602);
    const z = mix(0.813, 0.757, h);
    return new T.Vector3(x, y, s * z);
  });
  return new T.CatmullRomCurve3(jamb, true);
}

export function coachwork(
  assemblies: Map<Part, { tracks: Track[]; offset: T.Vector3 }>,
) {
  const batches = new Map<string, Batch>();
  let doorFlare = false;
  let panel: PanelId | undefined,
    side = 0;
  function surface(id?: PanelId, s = 0) {
    panel = id;
    side = s;
  }
  let option: Track["option"],
    name = "",
    move: V = [0, 0, 0],
    kit: Kit | undefined,
    view: Track["view"] = "both";
  function mark(
    part: string,
    travel: V = [0, 0, 0],
    style?: Kit,
    visibility: Track["view"] = "both",
    equipment?: Track["option"],
  ) {
    surface();
    name = part;
    move = travel;
    kit = style;
    view = visibility;
    option = equipment;
  }
  function add(finish: Finish, geo: T.BufferGeometry) {
    const key = [name, ...move, finish, kit, view, option, panel, side, doorFlare].join(
      "/",
    );
    let b = batches.get(key);
    if (!b) {
      b = { doorFlare, finish, name, move, kit, view, option, panel, side, pieces: [] };
      batches.set(key, b);
    }
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.deleteAttribute("uv");
    b.pieces.push(g);
    if (geo !== g) geo.dispose();
  }
  function finish(id: Part, offset: V) {
    const tracks: Track[] = [];
    for (const b of batches.values()) {
      const mat = exterior(b.finish);
      const mesh = new T.Mesh(mergeGeometries(b.pieces), mat);
      for (const g of b.pieces) g.dispose();
      mesh.name = b.name;
      mesh.userData.assembly = id;
      if (b.panel) mesh.userData.panel = { id: b.panel, side: b.side };
      if (b.doorFlare) mesh.userData.opening = { id: "rearSkin", side: b.side };
      if (b.option === "carrier") mesh.userData.opening = { id: "upper", side: 0 };
      tracks.push({
        mesh,
        travel: new T.Vector3(...b.move),
        kit: b.kit,
        option: b.option,
        view: b.view,
      });
    }
    assemblies.set(id, { tracks, offset: new T.Vector3(...offset) });
    batches.clear();
  }
  function box(c: Finish, p: V, size: V, r = 0, rot: V = [0, 0, 0]) {
    const g = r
      ? new RoundedBoxGeometry(...size, r < 0.022 ? 1 : 2, r)
      : new T.BoxGeometry(...size);
    add(
      c,
      g
        .rotateX(rot[0])
        .rotateY(rot[1])
        .rotateZ(rot[2])
        .translate(...p),
    );
  }
  function tube(c: Finish, r: number, ...path: V[]) {
    const curve =
      path.length === 2
        ? new T.LineCurve3(new T.Vector3(...path[0]), new T.Vector3(...path[1]))
        : new T.CatmullRomCurve3(path.map((p) => new T.Vector3(...p)));
    add(
      c,
      new T.TubeGeometry(
        curve,
        path.length === 2 ? 1 : path.length * 3,
        r,
        8,
        false,
      ),
    );
  }
  function disc(
    c: Finish,
    p: V,
    r: number,
    len: number,
    axis: "x" | "z" = "z",
    n = 32,
  ) {
    const g = new T.CylinderGeometry(r, r, len, n);
    if (axis === "x") g.rotateZ(PI / 2);
    else g.rotateX(PI / 2);
    add(c, g.translate(...p));
  }
  function hoop(c: Finish, p: V, r: number, t: number, axis: "x" | "z" = "z") {
    const g = new T.TorusGeometry(r, t, 8, 64);
    if (axis === "x") g.rotateY(PI / 2);
    add(c, g.translate(...p));
  }
  // A surface is sampled in two directions, with vertex normals shared
  // across the loft. Round panels catch reflections as the camera moves.
  function skin(
    c: Finish,
    n: number,
    m: number,
    fn: (u: number, v: number, i: number, j: number) => V,
  ) {
    const positions: number[] = [],
      index: number[] = [];
    for (let j = 0; j <= m; j++)
      for (let i = 0; i <= n; i++) {
        positions.push(...fn(i / n, j / m, i, j));
        if (i < n && j < m) {
          const k = i + j * (n + 1);
          index.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1);
        }
      }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    g.setIndex(index);
    g.computeVertexNormals();
    add(c, g);
  }
  // Stamped lettering on the front grille and rear garnish. The small
  // outlines use the same physical geometry in PNG exports and WebGL.
  const letters: Record<string, number[][][]> = {
    T: [
      [
        [0, 0],
        [1, 0],
      ],
      [
        [0.5, 0],
        [0.5, 1],
      ],
    ],
    O: [
      [
        [0.25, 0],
        [0.75, 0],
        [1, 0.2],
        [1, 0.8],
        [0.75, 1],
        [0.25, 1],
        [0, 0.8],
        [0, 0.2],
        [0.25, 0],
      ],
    ],
    Y: [
      [
        [0, 0],
        [0.5, 0.5],
        [1, 0],
      ],
      [
        [0.5, 0.5],
        [0.5, 1],
      ],
    ],
    A: [
      [
        [0, 1],
        [0.5, 0],
        [1, 1],
      ],
      [
        [0.19, 0.65],
        [0.81, 0.65],
      ],
    ],
    L: [
      [
        [0, 0],
        [0, 1],
        [1, 1],
      ],
    ],
    N: [
      [
        [0, 1],
        [0, 0],
        [1, 1],
        [1, 0],
      ],
    ],
    D: [
      [
        [0, 0],
        [0.64, 0],
        [1, 0.26],
        [1, 0.74],
        [0.64, 1],
        [0, 1],
        [0, 0],
      ],
    ],
    C: [
      [
        [1, 0.08],
        [0.75, 0],
        [0.23, 0],
        [0, 0.23],
        [0, 0.77],
        [0.23, 1],
        [0.75, 1],
        [1, 0.91],
      ],
    ],
    R: [
      [
        [0, 1],
        [0, 0],
        [0.8, 0],
        [1, 0.14],
        [1, 0.4],
        [0.8, 0.54],
        [0, 0.54],
      ],
      [
        [0.49, 0.54],
        [1, 1],
      ],
    ],
    U: [
      [
        [0, 0],
        [0, 0.8],
        [0.22, 1],
        [0.78, 1],
        [1, 0.8],
        [1, 0],
      ],
    ],
    I: [
      [
        [0.5, 0],
        [0.5, 1],
      ],
    ],
    S: [
      [
        [1, 0.05],
        [0.2, 0],
        [0, 0.19],
        [0.15, 0.45],
        [0.85, 0.55],
        [1, 0.81],
        [0.8, 1],
        [0, 0.95],
      ],
    ],
    E: [
      [
        [1, 0],
        [0, 0],
        [0, 1],
        [1, 1],
      ],
      [
        [0, 0.5],
        [0.8, 0.5],
      ],
    ],
    B: [
      [
        [0, 0],
        [0.8, 0],
        [1, 0.24],
        [0.8, 0.5],
        [0, 0.5],
        [0.8, 0.5],
        [1, 0.8],
        [0.8, 1],
        [0, 1],
        [0, 0],
      ],
    ],
    "4": [
      [
        [0.85, 1],
        [0.85, 0],
        [0, 0.67],
        [1, 0.67],
      ],
    ],
    "2": [
      [
        [0, 0.15],
        [0.2, 0],
        [0.78, 0],
        [1, 0.19],
        [0.95, 0.38],
        [0, 1],
        [1, 1],
      ],
    ],
  };
  function badge(
    text: string,
    c: Finish,
    pt: V,
    step: number,
    h: number,
    dir: V,
  ) {
    text.split("").forEach((char, i) => {
      for (const path of letters[char === "0" ? "O" : char] ?? []) {
        const point = ([u, v]: number[]): V => {
          const a = (i - (text.length - 1) / 2 + (u - 0.5) * 0.69) * step;
          return [
            pt[0] + a * dir[0],
            pt[1] + (0.5 - v) * h,
            pt[2] + a * dir[2],
          ];
        };
        for (let j = 1; j < path.length; j++)
          tube(c, h * 0.081, point(path[j - 1]), point(path[j]));
      }
    });
  }
  const axles = [-1.43, 1.43];
  const sides = [-1, 1];
  // Cross sections of the quarter were sampled in a rectified camera
  // plane. Refit the contour to the template wheel centres. Its vertical
  // return at the bumper is different from the return at the front door.
  const sill = (x: number) => {
    const u = (x - Math.sign(x) * 1.43) / 0.537;
    return abs(u) > 1.0001
      ? 0.602
      : 0.602 + 0.434 * contour(Math.max(-1, Math.min(1, u)), x > 0);
  };
  const belt = (x: number) =>
    1.326 - 0.076 * sat((frontSeam - x) / (frontSeam + 2.34)) + 0.014 * sat((x - 0.3) / 2);
  const width = (x: number, y: number) =>
    0.946 +
    0.006 * Math.exp(-(((y - 1.185) / 0.052) ** 2)) +
    0.0065 * Math.exp(-(((y - 1.014) / 0.137) ** 2)) -
    0.004 * Math.exp(-(((y - 1.242) / 0.017) ** 2)) -
    0.014 * ((y - 0.969) / 0.341) ** 2 -
    0.002 * Math.exp(-(((y - 0.921) / 0.036) ** 2)) -
    0.057 * sat((0.79 - y) / 0.2) ** 2 -
    0.048 * sat((y - 1.176) / 0.174) ** 2 -
    0.065 * sat((abs(x) - 2.12) / 0.25) ** 2 -
    0.009 * sat((1.005 - y) / 0.19);
  const hoodY = (x: number, z: number) => {
    const t = sat((x + 2.36) / (hoodPivotX + 2.36)),
      a = abs(z);
    return (
      1.314 +
      0.079 * t -
      0.042 * a * a -
      0.038 * sat((a - 0.733) / 0.16) ** 2 -
      0.035 * sat((0.185 - t) / 0.185) ** 2 +
      0.011 * (0.5 + 0.5 * Math.tanh((a - 0.482) / 0.037)) +
      0.01 * sin(t * PI)
    );
  };
  mark("shell");
  box("black", [0.608, 0.668, 0], [3.305, 0.09, 1.61], 0.032);
  for (const s of sides) {
    box("black", [0.738, 0.709, 0.754 * s], [3.08, 0.113, 0.088], 0.018);
    box("charcoal", [1.482, 0.943, 0.715 * s], [0.932, 0.443, 0.189], 0.06);
    box("seal", [middleSeam, 1.036, 0.8 * s], [0.087, 0.628, 0.061], 0.018);
  }
  mark("backDoor", [0.78, 0.04, 0]);
  // Independent inner liners leave the cargo aperture clear when opened.
  surface("lower");
  box("black", [2.222, 0.727, 0], [0.14, 0.206, 1.631], 0.026);
  surface("upper");
  box("black", [2.222, 1.012, 0], [0.14, 0.344, 1.631], 0.036);
  surface("lower");
  box("enamel", [2.286, 0.72, 0], [0.13, 0.23, 1.757], 0.027);
  surface("upper");
  box("enamel", [2.286, 1.095, 0], [0.13, 0.51, 1.757], 0.041);
  box("black", [2.355, 0.83, 0], [0.024, 0.019, 1.66], 0.007);
  mark("rearBumper", [0.53, -0.37, 0]);
  surface("rearBumper");
  for (let i = -12; i <= 12; i++)
    box("black", [2.4, 0.747, i * 0.057], [0.105, 0.012, 0.027], 0.005);
  for (const side of sides) {
    box("powder", [2.26, 0.588, 0.508 * side], [0.315, 0.107, 0.094], 0.013);
    for (const dx of [2.171, 2.213])
      disc("silver", [dx, 0.586, 0.559 * side], 0.018, 0.01, "z", 6);
  }
  box("charcoal", [2.324, 0.648, 0], [0.264, 0.192, 1.85], 0.043);
  box("black", [2.467, 0.684, 0], [0.012, 0.102, 0.402], 0.006);
  mark("backDoor", [0.78, 0.04, 0]);
  surface("upper");
  box("black", [2.357, 1.212, 0], [0.036, 0.089, 1.487], 0.012);
  badge("LAND CRUISER", "silver", [2.38, 1.211, 0], 0.069, 0.044, [0, 0, -1]);
  box("charcoal", [2.369, 1.029, 0], [0.03, 0.219, 0.568], 0.014);
  box("seal", [2.385, 1.029, 0], [0.018, 0.166, 0.366], 0.008);
  for (const z of [-0.399, 0.399]) {
    disc("silver", [2.365, 1.204, z], 0.009, 0.01, "x", 6);
    box("seal", [2.36, 0.84, z], [0.02, 0.026, 0.126], 0.004);
  }
  // A back-door spare changes the rear envelope without lengthening the cabin.
  mark("backDoor", [0.78, 0.04, 0], undefined, "both", "carrier");
  const axis: V = [2.49, 1.132, -0.32];
  for (const y of [0.935, 1.333]) {
    tube(
      "powder",
      0.023,
      [2.345, y, -0.825],
      [2.421, y, -0.766],
      [2.449, y, -0.334],
    );
    box("powder", [2.356, y, -0.821], [0.135, 0.061, 0.164], 0.022);
    for (const dx of [-0.026, 0.026])
      disc("alloy", [2.36 + dx, y, -0.907], 0.009, 0.012, "z", 6);
  }
  tube(
    "charcoal",
    0.032,
    [2.416, 0.916, -0.751],
    [2.434, 0.96, -0.516],
    [2.449, 1.318, -0.332],
  );
  disc("rubber", axis, 0.373, 0.203, "x", 92);
  for (const x of [2.413, 2.493, 2.571])
    hoop("tread", [x, axis[1], axis[2]], 0.356, 0.031, "x");
  for (const r of [0.239, 0.292, 0.343])
    hoop("rubber", [2.595, axis[1], axis[2]], r, 0.004, "x");
  disc("seal", [2.596, axis[1], axis[2]], 0.202, 0.012, "x", 64);
  hoop("silver", [2.606, axis[1], axis[2]], 0.201, 0.017, "x");
  hoop("alloy", [2.598, axis[1], axis[2]], 0.171, 0.011, "x");
  disc("alloy", [2.599, axis[1], axis[2]], 0.086, 0.023, "x", 48);
  disc("powder", [2.611, axis[1], axis[2]], 0.047, 0.014, "x", 32);
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6;
    box(
      "alloy",
      [2.598, axis[1] + 0.122 * cos(a), axis[2] + 0.122 * sin(a)],
      [0.023, 0.103, 0.069],
      0.011,
      [a, 0, 0],
    );
    disc(
      "silver",
      [2.61, axis[1] + 0.067 * cos(a), axis[2] + 0.067 * sin(a)],
      0.011,
      0.018,
      "x",
      6,
    );
  }
  for (let i = 0; i < 52; i++)
    for (let j = -1; j <= 1; j++) {
      const a = ((i + (j === 0 ? 0.43 : 0)) * TAU) / 52;
      box(
        "tread",
        [2.495 + j * 0.077, axis[1] + 0.384 * cos(a), axis[2] + 0.384 * sin(a)],
        [0.075, 0.021, 0.036],
        0.005,
        [a, j * 0.17, 0],
      );
    }
  mark("shell");
  box("enamel", [frontSeam + 0.01, 1.309, 0], [0.206, 0.094, 1.782], 0.034);
  for (const s of sides) {
    const face = (x: number, y: number, depth = 0): V => [
      x,
      y,
      s * (width(x, y) + depth),
    ];
    const xs = [-2.322, -2.276, -2.225, -2.175, -2.077];
    for (const x of axles) {
      for (let i = 0; i <= 42; i++) xs.push(x - 0.537 * cos((i / 42) * PI));
      if (x < 0) xs.push(-0.78, -0.47, -0.12, 0.19, 0.43, 0.68, 0.8);
    }
    xs.push(2.06, 2.12, 2.18, 2.25, 2.3, 2.328);
    for (let i = 0; i <= 60; i++) xs.push(mix(-0.875, 0.88, i / 60));
    xs.push(1.234, 1.252, 1.278, 1.301);
    xs.sort((a, b) => a - b);
    // Share seam coordinates so adjacent panels close without duplicate
    // skins. Fold each door edge inwards, keeping the existing arch cutout.
    for (const [name, a, b, dx, dz] of [
      ["fenders", xs[0], frontSeam, -0.35, 0.58],
      ["frontDoors", frontSeam, middleSeam, -0.12, 0.94],
      ["rearDoors", middleSeam, rearSeam, 0.08, 0.91],
      ["shell", rearSeam, xs.at(-1)!, 0, 0],
    ] as const) {
      mark(name, [dx, 0, dz * s]);
      surface(
        name === "fenders"
          ? "fender"
          : name === "frontDoors"
            ? "frontSkin"
            : name === "rearDoors"
              ? "rearSkin"
              : "quarter",
        s,
      );
      const samples = [a, a + 0.004, a + 0.012, ...xs.filter((x) => x > a && x < b), b - 0.012, b - 0.004, b];
      const handle =
        name === "frontDoors"
          ? frontHandle
          : name === "rearDoors"
            ? rearHandle
            : undefined;
      if (handle !== undefined) {
        for (const dx of [
          -0.098, -0.089, -0.075, -0.055, 0.055, 0.075, 0.089, 0.098,
        ])
          samples.push(handle + dx);
      }
      samples.sort((x, y) => x - y);
      skin("enamel", samples.length - 1, 74, (_, v, i) => {
        const x = samples[i];
        // Roll the outer steel into the door shut line, including the jamb
        // over the rear wheel. Keep the inner return independent.
        // Keep shoulder rows independent of the arch height. Letting the
        // wheel cutout pull them down produced a crease behind the axle.
        const y = v < 0.5
          ? mix(sill(x), 1.05, v * 2)
          : mix(1.05, belt(x), v * 2 - 1);
        const edge = Math.min(x - a, b - x);
        const crown = 0.0035 * sin((PI * (x - a)) / (b - a)) * sin(PI * v);
        // Stamped recess stays visible when the handle and outer skin separate.
        const recess =
          handle === undefined
            ? 0
            : 0.014 *
              sat((0.083 - abs(x - handle)) / 0.019) *
              sat((0.034 - abs(y - pullHeight)) / 0.013);
        return face(
          x,
          y,
          crown - recess - 0.006 * (1 - sat(edge / 0.012)) ** 2,
        );
      });
      if (name !== "frontDoors" && name !== "rearDoors") continue;
      if (handle !== undefined) {
        box("seal", face(handle, pullHeight, -0.013), [0.11, 0.032, 0.005], 0.002);
        for (const dir of [-1, 1])
          disc("edge", face(handle + dir * 0.067, pullHeight, -0.012), 0.007, 0.006);
      }
      for (const x of [a, b])
        skin("edge", 3, 16, (u, v) =>
          face(x, mix(sill(x), belt(x), v), -0.053 * u),
        );
      skin("seal", samples.length - 1, 12, (_, v, i) => {
        const x = samples[i];
        return face(x, mix(sill(x), belt(x), v), -0.052);
      });
      for (const bound of [sill, belt])
        skin("enamel", samples.length - 1, 2, (_, v, i) =>
          face(samples[i], bound(samples[i]), -0.054 * v),
        );
      const center = (a + b) / 2;
      box("charcoal", face(center, 1.144, -0.073), [0.61, 0.093, 0.045], 0.018);
      box("black", face(center, 1.179, -0.099), [0.273, 0.029, 0.043], 0.01);
      for (const y of [0.817, 1.183]) {
        box("alloy", face(a + 0.025, y, -0.035), [0.069, 0.065, 0.03], 0.008);
        tube(
          "silver",
          0.011,
          face(a, y - 0.042, -0.027),
          face(a, y + 0.042, -0.027),
        );
      }
    }
    mark("fenders", [-0.35, 0, 0.58 * s]);
    surface("fender", s);
    skin("enamel", 26, 6, (u, v) => {
      const x = mix(-2.321, frontSeam - 0.011, u),
        z = mix(width(x, belt(x)), 0.816, v);
      return [
        x,
        mix(belt(x), hoodY(x, z) - 0.006, v) + 0.008 * sin(PI * v),
        s * z,
      ];
    });
    for (const x of axles) {
      mark("shell");
      const rear = x > 0;
      const uAt = (u: number) => -cos(PI * u);
      skin("seal", 58, 1, (u, v) => [
        x + 0.537 * uAt(u),
        0.503 + v * (0.111 + 0.438 * contour(uAt(u), rear)),
        s * 0.717,
      ]);
      mark("arches", [0, -0.23, s * 1.46]);
      surface(rear ? "rearFlare" : "frontFlare", s);
      // Inner well, rolled hem, lip, crown, face and gasket.
      const cross = [
        [0.527, 0.424, 0.736],
        flareLip,
        [0.529, 0.428, 1.021],
        [0.532, 0.439, 1.033],
        [0.548, 0.479, 1.031],
        [0.574, 0.517, 1.026],
        [0.597, 0.542, 1.011],
        [0.612, 0.554, 0.984],
        [0.619, 0.556, 0.95],
        [0.625, 0.555, 0.924],
      ];
      function flare(u: number, j: number): V {
        const [rx, ry, z] = cross[j],
          a = uAt(u),
          fall = abs(a) ** 6;
        const y = 0.59 + ry * contour(a, rear);
        return [
          x + rx * a,
          y,
          s * (z - (a > 0 && rear ? 0.024 : 0.042) * fall),
        ];
      }
      // Split the flare at the door shut line. Every section has a different
      // radius, so each row meets the same physical seam at a different u.
      const cut = (j: number) => Math.acos((x - rearSeam) / cross[j][0]) / PI;
      for (const onDoor of rear ? [true, false] : [false]) {
        doorFlare = onDoor;
        const span = (u: number, j: number) => !rear ? u :
          onDoor ? u * cut(j) : mix(cut(j), 1, u);
        skin("enamel", rear ? onDoor ? 30 : 50 : 76, cross.length - 1,
          (u, _, i, j) => flare(span(u, j), j));
        for (const j of [2, 8]) {
          const lip = Array.from({ length: 54 }, (_, i) => flare(span(i / 53, j), j));
          tube(j === 2 ? "rubber" : "edge", j === 2 ? 0.005 : 0.004, ...lip);
        }
        if (rear) {
          // Cap each cut independently. The return and its slim dark lip
          // follow the actual section, including the crown at maximum width.
          skin("edge", 2, cross.length - 2, (_, __, k, j) => {
            const [x, y, z] = flare(cut(j + 1), j + 1);
            const dx = (onDoor ? -1 : 1) * (k === 0 ? 0.003 : 0.0004);
            const roll = j === 2 ? 0 : 0.0005;
            return [x + dx, y, k === 2 ? s * 0.913 : z + s * roll];
          });
        }
      }
      doorFlare = false;
      skin("seal", 62, 1, (u, v) => [
        x + 0.53 * uAt(u),
        0.586 + 0.432 * contour(uAt(u), rear),
        s * mix(0.52, 1.006, v),
      ]);
      surface(rear ? "rearMud" : "frontMud", s);
      if (rear)
        box(
          "rubber",
          [x + 0.529, 0.661, s * 0.878],
          [0.049, 0.204, 0.268],
          0.016,
        );
      box(
        "rubber",
        [x + 0.532, 0.454, s * 0.876],
        [0.028, 0.32, 0.268],
        0.011,
        [0, 0, 0.09],
      );
      for (let i = -3; i <= 3; i++) {
        const z = s * (0.878 + i * 0.029);
        tube("seal", 0.003, [x + 0.557, 0.334, z], [x + 0.539, 0.529, z]);
        if (i % 3 === 0)
          disc("powder", [x + 0.54, 0.559, z], 0.009, 0.01, "x", 6);
      }
      box(
        "seal",
        [x + 0.552, 0.317, s * 0.875],
        [0.019, 0.031, 0.253],
        0.007,
        [0, 0, 0.09],
      );
    }
    mark("shell");
    surface("quarter", s);
    // Upper cabin curves in towards the roof. Keep the D pillar wider.
    const cabinPoint = (u: number, v: number, d = 0): V => {
      const x = mix(screenEdge(v), gateEdge(v), u);
      return [
        x,
        mix(1.318 + 0.02 * u, 1.927, v),
        s *
          (0.904 -
            0.104 * v +
            0.018 * sin(v * PI) +
            d -
            0.048 * (2 * u - 1) ** 16),
      ];
    };
    const atStation = (x: number, v: number) =>
      (x - screenEdge(v)) / (gateEdge(v) - screenEdge(v));
    const lower = 0.043, upper = 0.931;
    function glassPoint(i: number, u: number, v: number, d = 0): V {
      const y = mix(lower, upper, v);
      const [left, right] = glassBounds(i, v, y);
      return cabinPoint(atStation(mix(left, right, u), y), y, d);
    }
    const post = (i: number, v: number, a: number, d: number) => {
      const y = mix(lower, upper, v);
      const edge = i === 0 ? cabinPoint(0, y, d) : glassPoint(i - 1, 1, v, d);
      const opposite = i === 3 ? cabinPoint(1, y, d) : glassPoint(i, 0, v, d);
      return [
        mix(edge[0], opposite[0], a),
        mix(edge[1], opposite[1], a),
        mix(edge[2], opposite[2], a),
      ] as V;
    };
    for (let i = 0; i <= 3; i++) {
      surface(i === 0 ? "postA" : i === 1 ? "postB" : "quarter", s);
      if (i === 3) {
        // The rear reveal ends at the vent. Keep the painted D pillar
        // distinct from the dark border around the quarter light.
        const border = (v: number) => windowSpan(2, v)[1] + 0.064;
        for (const vent of [true, false]) {
          skin(vent ? "charcoal" : "enamel", 7, 32, (u, t) => {
            const v = windowRow(t), h = mix(lower, upper, v);
            const [x] = glassPoint(2, 1, v);
            const a = vent ? mix(x, border(h), u) : mix(border(h), gateEdge(h), u);
            return cabinPoint(atStation(a, h), h);
          });
        }
      } else {
        skin(i === 0 ? "enamel" : "charcoal", 6, 32, (u, t) => {
          const v = windowRow(t), h = mix(lower, upper, v);
          const a = i === 0 ? screenEdge(h) : i === 1 ? middlePost(h) - 0.04 : rearPost(h);
          const b = i === 0 ? a + 0.03 : i === 1 ? middlePost(h) + 0.04 : glassPoint(2, 0, v)[0];
          return cabinPoint(atStation(mix(a, b, u), h), h, i === 1 ? -0.041 : 0);
        });
      }
      skin("black", 6, 32, (u, v) => post(i, windowRow(v), u, -0.047));
    }
    // The door owns the frame around the pane. The painted pillars sit
    // behind it. Share the two jamb stations with the upper/lower returns
    // so the upper rail cannot become a floating tab on an open door.
    const frameSpan = (front: boolean, h: number) =>
      front
        ? [screenEdge(h) + 0.031, middlePost(h) - 0.003]
        : [middlePost(h) + 0.003, rearPost(h) - 0.003];
    for (const front of [true, false]) {
      const i = front ? 0 : 1;
      if (front) mark("frontDoors", [-0.12, 0, 0.94 * s]);
      else mark("rearDoors", [0.08, 0, 0.91 * s]);
      surface(front ? "frontSkin" : "rearSkin", s);
      const framePoint = (x: number, h: number, d: number) =>
        cabinPoint(atStation(x, h), h, d);
      for (const depth of [0, -0.035]) {
        for (const edge of [0, 1]) {
          skin("charcoal", 4, 32, (u, t) => {
            const v = windowRow(t), h = mix(lower, upper, v);
            const x = mix(frameSpan(front, h)[edge], glassPoint(i, edge, v)[0], u);
            return framePoint(x, h, depth);
          });
          const lo = edge ? upper : 0;
          const hi = edge ? 1 : lower;
          skin("charcoal", 16, 3, (u, t) => {
            const h = mix(lo, hi, t);
            const [a, b] = frameSpan(front, h);
            return framePoint(mix(a, b, u), h, depth);
          });
        }
      }
      for (const edge of [0, 1]) {
        skin("edge", 3, 32, (u, h) =>
          framePoint(frameSpan(front, h)[edge], h, -0.035 * u));
      }
      skin("edge", 16, 2, (u, t) => {
        const [a, b] = frameSpan(front, 1);
        return framePoint(mix(a, b, u), 1, -0.035 * t);
      });
    }
    mark("shell");
    surface("quarter", s);
    for (const [lo, hi] of [[0, lower], [upper, 1]]) {
      for (const tail of [false, true]) {
        skin(tail ? "enamel" : "charcoal", 16, 3, (u, v) => {
          const h = mix(lo, hi, v);
          const end = windowSpan(2, h)[1] + 0.064;
          const x = tail ? mix(end, gateEdge(h), u) : mix(rearPost(h), end, u);
          return cabinPoint(atStation(x, h), h);
        });
      }
    }
    const opening = frontSealPath(s);
    const ring = opening.getSpacedPoints(96);
    surface();
    skin("enamel", 5, ring.length - 1, (u, _, _i, j) => {
      const p = ring[j], n = opening.getTangentAt(j / (ring.length - 1));
      return [p.x + 0.037 * u * n.y, p.y - 0.037 * u * n.x, p.z + s * (0.024 * u + 0.004 * sin(PI * u))];
    });
    for (let i = 0; i < 3; i++) {
      mark("glass", [0, 0.12, 1.37 * s]);
      const pane = (u: number, v: number) =>
        glassPoint(i, u, v, 0.004 + 0.006 * sin(u * PI) * sin(v * PI));
      const split = (v: number) => {
        const [a, b] = glassBounds(i, v, mix(lower, upper, v));
        return (rearDivision(v) - a) / (b - a);
      };
      surface(
        i === 0 ? "frontGlass" : i === 1 ? "rearGlass" : "quarterGlass",
        s,
      );
      if (i === 1) {
        skin("tint", 18, 32, (u, t) => pane(split(windowRow(t)) * u, windowRow(t)));
        surface("rearFixed", s);
        skin("tint", 6, 32, (u, t) => pane(mix(split(windowRow(t)), 1, u), windowRow(t)));
      } else skin(i === 0 ? "glass" : "tint", 24, 32, (u, t) => pane(u, windowRow(t)));
      if (i < 2) {
        // Smoked acrylic rain shields follow the changing window rake.
        mark("trim", [0, -0.33, 0.32 * s], "touring");
        surface(i === 0 ? "frontGlass" : "rearGlass", s);
        skin("visor", 32, 8, (u, v) => {
          const p = pane(u, 0.996 - 0.099 * v * (1 - 0.18 * u));
          return [
            p[0],
            p[1] + 0.016,
            s * (abs(p[2]) + 0.018 + 0.023 * sin(v * 1.54)),
          ];
        });
        const rim = Array.from({ length: 26 }, (_, k) => {
          const p = pane(k / 25, 0.897 + (0.018 * k) / 25);
          return [p[0], p[1] + 0.016, s * (abs(p[2]) + 0.042)] as V;
        });
        tube("charcoal", 0.004, ...rim);
      }
      if (i < 2) {
        if (i === 0) mark("frontDoors", [-0.12, 0, 0.94 * s]);
        else mark("rearDoors", [0.08, 0, 0.91 * s]);
        surface(i === 0 ? "frontGlass" : "rearGlass", s);
      }
      // A continuous return, compressible lip and shallow rolled edge. The
      // perimeter samples use the same corners as the pane, including the
      // different radii at the windscreen and cargo end.
      const outline: V[] = [];
      for (let j = 0; j < 24; j++) outline.push(pane(j / 24, 0));
      for (let j = 0; j < 32; j++) outline.push(pane(1, windowRow(j / 32)));
      for (let j = 0; j < 24; j++) outline.push(pane(1 - j / 24, 1));
      for (let j = 0; j < 32; j++) outline.push(pane(0, windowRow(1 - j / 32)));
      const n = outline.length;
      const sections = outline.map(([x, y, z], j) => {
        const a = outline[(j + n - 1) % n], b = outline[(j + 1) % n];
        const dx = b[0] - a[0], dy = b[1] - a[1];
        const len = Math.hypot(dx, dy);
        return (width: number, depth: number): V => [
          x + width * dy / len,
          y - width * dx / len,
          z + s * (depth + 0.17 * width * dx / len),
        ];
      });
      const reveal = (material: Finish, edges: [number, number][]) =>
        skin(material, n, edges.length - 1, (_, __, k, j) => sections[k % n](...edges[j]));
      reveal("seal", [[0, -0.048], [-0.004, 0], [-0.002, 0.008],
        [0.004, 0.012], [0.011, 0.009], [0.014, -0.007]]);
      if (i === 2) reveal("rubber", [[0.009, 0.006], [0.016, 0.009], [0.022, -0.005]]);
      if (i === 1) {
        surface("division", s);
        // The door's fixed light always stays on the door, independently of
        // the equipment selected for the cargo window.
        for (const [finish, w, d] of [["seal", 0.012, 0.018], ["charcoal", 0.006, 0.021]] as const) {
          skin(finish, 4, 22, (u, v) => {
            const h = mix(lower, upper, v);
            const x = rearDivision(v) + w * (2 * u - 1);
            return cabinPoint(atStation(x, h), h, d - 0.005 * (2 * u - 1) ** 4);
          });
        }
      }
      if (i === 2) {
        // Louvres stay with the body when the glass is separated. Their
        // profile follows both the tumblehome and the sloping reveal.
        mark("shell");
        surface("quarter", s);
        for (let k = 0; k < 12; k++) {
          skin("seal", 6, 4, (u, t) => {
            const v = 0.068 + 0.036 * k + 0.024 * t;
            const x = windowSpan(2, v)[1] + 0.021 + 0.04 * u;
            return cabinPoint(atStation(x, v), v, 0.002 + 0.011 * sin(PI * t) * (1 - (2*u-1)**6));
          });
        }
        mark("glass", [0, 0.12, 1.37 * s], undefined, "both", "quarterSlider");
        surface("quarterGlass", s);
        skin("seal", 4, 24, (u, v) => glassPoint(i, 0.48 + 0.022 * (u - 0.5), v, 0.013 + 0.004 * sin(u * PI)));
        box("black", glassPoint(i, 0.52, 0.2, 0.019), [0.051, 0.027, 0.012], 0.004);
      }
    }
    mark("shell");
    // A stepped belt seal belongs to each leaf. Keep the upright shut
    // lines on the fixed jamb, continuing down into the painted reveal.
    for (const [post, id] of [[middlePost, "postB"], [rearPost, "quarter"]] as const) {
      surface(id, s);
      skin("seal", 3, 28, (u, v) =>
        cabinPoint(atStation(post(v) + (u - 0.5) * 0.008, v), v, 0.004));
    }
    for (const [a, b, id] of [[frontSeam, middleSeam, "frontSkin"],
      [middleSeam, rearSeam, "rearSkin"], [rearSeam, 2.174, "quarter"]] as const) {
      surface(id, s);
      skin("seal", 30, 5, (u, v) => {
        const h = mix(0.001, 0.037, v);
        return cabinPoint(atStation(mix(a + 0.003, b - 0.003, u), h), h,
          0.003 + 0.012 * sin(PI * v));
      });
      skin("moulding", 30, 3, (u, v) => {
        const h = mix(0.009, 0.016, v);
        return cabinPoint(atStation(mix(a + 0.004, b - 0.004, u), h), h,
          0.017 + 0.002 * sin(PI * v));
      });
    }
    for (const x of [frontSeam, middleSeam, rearSeam]) {
      surface(x < 0 ? "frontSkin" : x < 1 ? "rearSkin" : "quarter", s);
      const y0 = x > 1 ? 1.109 : 0.606;
      skin("seal", 4, 32, (u, v) =>
        face(x + (u - 0.5) * 0.006, mix(y0, belt(x), v), -0.0018));
    }
    surface();
    // Lower returns and the continuous shoulder seam under the panes.
    for (const [a, b, part] of [
      [frontSeam, middleSeam, "frontSkin"],
      [middleSeam, rearSeam, "rearSkin"],
      [rearSeam, 2.33, "quarter"],
    ] as const) {
      surface(part, s);
      skin("enamel", 16, 4, (unit, v) => {
        const x = mix(a, b, unit),
          u = atStation(x, 0);
        const top = cabinPoint(u, 0);
        return [
          x,
          mix(belt(x) - 0.01, top[1] + 0.006, v),
          mix(s * width(x, belt(x) - 0.01), top[2], v),
        ];
      });
    }
    mark("handles", [0, 0.19, s * 1.33]);
    for (const x of [frontHandle, rearHandle]) {
      surface(x < middleSeam ? "frontHandle" : "rearHandle", s);
      const y = pullHeight;
      box("edge", face(x, y, 0.002), [0.174, 0.071, 0.012], 0.006);
      box("enamel", face(x, y, 0.009), [0.169, 0.068, 0.022], 0.011);
      box("seal", face(x, y - 0.002, 0.019), [0.14, 0.049, 0.007], 0.004);
      box("enamel", face(x, y + 0.008, 0.023), [0.136, 0.027, 0.016], 0.008);
      box("moulding", face(x, y - 0.021, 0.024), [0.121, 0.004, 0.004]);
      if (x < middleSeam)
        disc("chrome", face(x + 0.094, y - 0.009, 0.01), 0.012, 0.008);
    }
    mark("trim", [0, -0.33, 0.32 * s]);
    // Broad rubbing strips. The ends taper towards the wheel arches.
    // Stop each one short of the shut line so the door can carry it.
    for (const [j, id] of (["moulding", "frontSkin", "rearSkin", "moulding"] as const).entries()) {
      surface(id, s);
      for (const [c, lo, hi, depth] of [
        ["seal", 0, 1, 0.009],
        ["moulding", 0.04, 0.96, 0.014],
        ["silver", 0.897, 0.951, 0.02],
        ["gold", 0.19, 0.235, 0.02],
      ] as const) {
        skin(c, 16, 5, (u, t) => {
          const v = mix(lo, hi, t);
          const [a, b] = mouldingSpan(j, v);
          const inset = c === "seal" ? 0 : 0.005;
          return face(mix(a + inset, b - inset, u), stripBottom + stripHeight * v,
            depth + 0.004 * sin(PI * t));
        });
      }
    }
    mark("fenders", [-0.35, 0, 0.58 * s]);
    surface("fender", s);
    box("amber", face(frontSeam - 0.166, 1.188, 0.021), [0.066, 0.037, 0.026], 0.01);
    mark("steps", [0, -0.55, 0.651 * s]);
    surface("step", s);
    for (const x of [-0.68, 0, 0.68]) {
      box("powder", [x, 0.539, 0.759 * s], [0.071, 0.043, 0.351], 0.007);
      disc("silver", [x, 0.538, 0.95 * s], 0.014, 0.027, "z", 6);
    }
    box("seal", [0.003, 0.629, 0.909 * s], [1.76, 0.072, 0.096], 0.024);
    mark("steps", [0, -0.55, 0.651 * s], "touring");
    surface("step", s);
    box("stepPlate", [0, 0.529, s * 0.97], [1.736, 0.06, 0.258], 0.026);
    box("black", [0, 0.538, 1.098 * s], [1.68, 0.034, 0.022], 0.01);
    for (let k = -10; k <= 10; k++) {
      const x = k * 0.077;
      for (const v of [0.926, 1.029]) {
        const z = s * v;
        const slot: V = [x, 0.559, z];
        const g = new T.CylinderGeometry(0.022, 0.022, 0.004, 18);
        add("seal", g.translate(...slot));
        const lip = new T.TorusGeometry(0.024, 0.0028, 5, 18);
        add("stepPlate", lip.rotateX(PI / 2).translate(...slot));
      }
    }
    mark("steps", [0, -0.55, 0.651 * s], "standard");
    surface("step", s);
    box("black", [0.001, 0.566, s * 0.925], [1.76, 0.067, 0.18], 0.02);
    for (let i = 0; i < 4; i++)
      box(
        "charcoal",
        [0, 0.603, s * (0.941 + 0.019 * i)],
        [1.699, 0.009, 0.012],
      );
    tube(
      "powder",
      0.033,
      [-0.883, 0.562, s * 0.914],
      [-0.81, 0.545, s * 1.01],
      [0.805, 0.545, s * 1.01],
      [0.88, 0.562, s * 0.914],
    );
    box("alloy", [0, 0.547, 1.05 * s], [1.655, 0.045, 0.019], 0.008);
    box("seal", [0, 0.546, 1.059 * s], [1.628, 0.013, 0.006], 0.003);
    for (const end of [-1, 1])
      box(
        "rubber",
        [end * 0.829, 0.55, 1.025 * s],
        [0.064, 0.061, 0.082],
        0.018,
      );
    mark("mirrors", [-0.43, 0.48, 0.94 * s]);
    surface("mirror", s);
    box("seal", [frontSeam + 0.140, 1.406, s * 0.926], [0.11, 0.108, 0.073], 0.02);
    tube(
      "black",
      0.029,
      [frontSeam + 0.129, 1.396, 0.91 * s],
      [frontSeam + 0.184, 1.414, 1.054 * s],
      [frontSeam + 0.203, 1.476, 1.082 * s],
    );
    box("enamel", [frontSeam + 0.175, 1.478, s * 1.092], [0.128, 0.159, 0.232], 0.052, [
      0,
      -s * 0.16,
      0,
    ]);
    box("black", [frontSeam + 0.228, 1.474, s * 1.083], [0.032, 0.144, 0.219], 0.022, [
      0,
      -s * 0.16,
      0,
    ]);
    box("black", [frontSeam + 0.180, 1.451, s * 1.094], [0.109, 0.009, 0.216], 0.004, [
      0,
      -s * 0.16,
      0,
    ]);
    box("silver", [frontSeam + 0.243, 1.475, s * 1.081], [0.009, 0.122, 0.193], 0.004, [
      0,
      -s * 0.16,
      0,
    ]);
    mark("trim", [0, -0.33, 0.32 * s], "touring");
    surface("quarter", s);
    badge("42OO", "gold", [2.119, 1.215, s * 0.944], 0.047, 0.047, [s, 0, 0]);
    badge("TURBO", "gold", [2.119, 1.151, s * 0.95], 0.044, 0.039, [s, 0, 0]);
    mark("lights", [0.56, 0, s * 0.22]);
    surface("tailLamp", s);
    box("enamel", [2.268, 0.806, s * 0.843], [0.179, 0.176, 0.147], 0.048);
    box("seal", [2.298, 1.003, s * 0.817], [0.157, 0.407, 0.159], 0.043);
    for (const [y, h, c] of [
      [1.135, 0.095, "amber"],
      [1.032, 0.081, "lamp"],
      [0.894, 0.164, "ruby"],
    ] as const) {
      // Rounded lens follows the quarter instead of protruding past the corner.
      const tail = (u: number, v: number, depth = 0): V => {
        const a = u * PI / 2;
        const r = 0.122 + depth - 0.006 * (2 * v - 1) ** 6;
        return [2.267 + r * cos(a), y + h * (v - 0.5), s * (0.82 + r * sin(a))];
      };
      skin(c, 24, 12, (u, v) => tail(u, v));
      for (let j = 1; j < 5; j++)
        tube(c, 0.0017, ...Array.from({length: 21}, (_, k) => tail(k / 20, j / 5, 0.002)));
      box(c, [2.376, y, s * 0.784], [0.024, h, 0.077], 0.009);
      for (let i = 1; i < 6; i++)
        box(
          c,
          [2.391, y + h * (i / 6 - 0.5), s * 0.789],
          [0.005, 0.005, 0.081],
          0.002,
        );
    }
  }

  // Interior bulkhead and floor covering screen the engine bay and the
  // underfloor tank from the cabin. These are illustrative internal surfaces.
  mark("shell");
  box("charcoal",[-.743,1.006,0],[.112,.615,1.64],.034);
  for (const side of sides) {
    box("charcoal",[-.775,.99,side*.822],[.21,.604,.114],.025);
    box("seal",[-.332,.744,side*.443],[.749,.057,.615],.021);
    box("black",[-.294,.769,side*.428],[.534,.022,.511],.011);
    for(let i=-3;i<=3;i++)
      box("charcoal",[-.419+i*.04,.782,side*.43],[.012,.006,.383],.002);
  }
  box("black",[-.241,.86,0],[.958,.258,.332],.045);
  box("rubber",[1.568,.811,0],[1.282,.044,1.318],.019);
  for (let i=-6;i<=6;i++)
    box("charcoal",[1.598,.836,.09*i],[1.133,.008,.019],.003);
  // Representative cabin. Do not infer steering or seating configuration.
  mark("dashboard", [-0.79, 0.46, 0]);
  box("black", [-0.53, 1.293, 0], [0.345, 0.19, 1.608], 0.064);
  mark("shell");
  mark("roof", [0, 0.678, 0]);
  box("black", [roofCenter, 1.882, 0], [roofLength - 0.05, 0.037, 1.55], 0.018);
  mark("dashboard", [-0.79, 0.46, 0]);
  box("rubber", [-0.512, 1.384, 0], [0.275, 0.078, 1.575], 0.038);
  for (const z of [-0.64, -0.22, 0.22, 0.64])
    box("seal", [-0.568, 1.423, z], [0.088, 0.011, 0.23], 0.005);

  for (const z of [-0.66, -0.2, 0.2, 0.66]) {
    box("charcoal", [-0.36, 1.337, z], [0.033, 0.083, 0.17], 0.014);
    for (let i = -2; i <= 2; i++)
      box("black", [-0.338, 1.337 + i * 0.013, z], [0.012, 0.005, 0.14]);
  }
  for (const s of sides) {
    mark("seats", [0, 0.318, 0.057 * s]);
    box("fabric", [-0.061, 1.072, s * 0.428], [0.546, 0.17, 0.506], 0.069);
    box(
      "fabric",
      [0.127, 1.245, s * 0.428],
      [0.177, 0.345, 0.488],
      0.051,
      [0, 0, -0.18],
    );
    box("fabric", [0.747, 1.056, s * 0.416], [0.488, 0.151, 0.737], 0.064);
    box("fabric", [0.916, 1.191, s * 0.421], [0.183, 0.247, 0.712], 0.05);
    for (const dz of [-0.18, 0.18]) {
      box(
        "charcoal",
        [-0.061, 0.881, s * 0.428 + dz],
        [0.462, 0.203, 0.052],
        0.015,
      );
      box(
        "powder",
        [-0.061, 0.754, s * 0.428 + dz],
        [0.57, 0.046, 0.061],
        0.01,
      );
      box(
        "charcoal",
        [0.73, 0.845, s * 0.416 + dz],
        [0.332, 0.243, 0.075],
        0.018,
      );
    }
    for (let j = 0; j < 4; j++)
      box(
        "charcoal",
        [-0.211 + 0.09 * j, 1.155, s * 0.428],
        [0.004, 0.006, 0.336],
        0.002,
      );
    box(
      "fabric",
      [0.132, 1.399, s * 0.428],
      [0.182, 0.315, 0.49],
      0.075,
      [0, 0, -0.18],
    );
    box(
      "charcoal",
      [0.192, 1.672, s * 0.428],
      [0.161, 0.192, 0.282],
      0.059,
      [0, 0, -0.11],
    );
    for (const z of [0.362, 0.494])
      tube("alloy", 0.009, [0.163, 1.535, z * s], [0.182, 1.605, z * s]);
    box("fabric", [0.939, 1.407, s * 0.421], [0.185, 0.28, 0.713], 0.056);
    box("fabric", [1.004, 1.613, s * 0.439], [0.15, 0.168, 0.272], 0.055);
    for (const dz of [-0.19, 0.19])
      box(
        "charcoal",
        [0.12, 1.421, s * 0.428 + dz],
        [0.164, 0.281, 0.115],
        0.052,
        [0, 0, -0.18],
      );
    mark("shell");
    box("black", [middlePost(0.5), 1.595, s * 0.8], [0.081, 0.55, 0.058], 0.014, [0, 0, -0.108]);
    box("black", [rearPost(0.5), 1.595, s * 0.8], [0.093, 0.55, 0.061], 0.017, [0, 0, 0.066]);
  }
  mark("mirrors", [-0.31, 0.15, 0]);
  tube(
    "black",
    0.012,
    [roofFront - 0.071, 1.87, 0],
    [roofFront - 0.029, 1.822, 0],
    [roofFront - 0.03, 1.796, 0],
  );
  box("rubber", [roofFront - 0.048, 1.797, 0], [0.049, 0.085, 0.266], 0.02, [0, 0, -0.08]);
  // Wrap the glass around the ends instead of laying flat window rectangles
  // on a block. Windshield and rear hatch each have their own separation.
  for (const front of [true, false]) {
    const face = (u: number, v: number, d = 0) =>
      glassSection(front, 2 * u - 1, v, d);
    mark(front ? "shell" : "backDoor", front ? [0, 0, 0] : [0.78, 0.04, 0]);
    surface(front ? "screen" : "upper");
    // A continuous opening with curved corners leaves a real view into
    // the cabin. Each successive reveal follows the same glass surface.
    const margin = (v: number, pad: number) => {
      const t = sat((abs(v - 0.5) - 0.35) / 0.15);
      return 0.020 + pad + 0.048 * (1 - sqrt(1 - t * t));
    };
    function surround(
      c: Finish,
      d: number,
      outer: number,
      inner: number,
      top: number,
      bottom: number,
    ) {
      const lo = 0.081 + inner * 1.74,
        hi = 0.933 - inner * 1.74;
      for (const s of sides) {
        skin(c, 4, 25, (u, v) => {
          const a = mix(outer, margin(v, inner), u);
          return face(s < 0 ? a : 1 - a, mix(lo, hi, v), d);
        });
      }
      skin(c, 32, 4, (u, v) =>
        face(mix(outer, 1 - outer, u), mix(top, hi, v), d),
      );
      skin(c, 32, 4, (u, v) =>
        face(mix(outer, 1 - outer, u), mix(bottom, lo, v), d),
      );
    }
    surround("enamel", 0, 0, 0, 1, 0);
    if (front) {
      for (const side of [0, 1]) {
        skin("enamel", 6, 30, (u, v) => {
          const [x, y, z] = face(side, v, 0);
          const sign = side ? 1 : -1;
          return [x + 0.018 * sin(PI * u), y - 0.009 * u * (1 - v),
            z + sign * (0.028 * u + 0.007 * sin(PI * u))];
        });
      }
    }
    if (!front) {
      // Fold the liftgate skin into the D-pillar gap.
      for (const u of [0, 1]) {
        skin("edge", 2, 20, (i, v) => face(u, v, -0.021 * i));
        tube(
          "seal",
          0.0045,
          ...Array.from({ length: 17 }, (_, i) => face(u, i / 16, 0.002)),
        );
      }
    }
    mark("glass", front ? [-0.27, 0.292, 0] : [1.03, 0.1, 0]);
    surface(front ? "screen" : "backGlass");
    surround("black", 0.005, 0.013, 0.012, 0.937, 0.078);
    skin(front ? "glass" : "tint", 32, 25, (u, v) => {
      const inset = margin(v, 0.009);
      return face(mix(inset, 1 - inset, u), mix(glassBottom, glassTop, v), 0.012);
    });
    if (!front) {
      for (let k = 1; k <= 11; k++)
        tube(
          "demister",
          0.0013,
          ...Array.from({ length: 19 }, (_, i) =>
            face(0.073 + (0.854 * i) / 18, 0.122 + k * 0.062, 0.014),
          ),
        );
      for (const u of [0.072, 0.928])
        tube("demister", 0.0039, face(u, 0.18, 0.014), face(u, 0.807, 0.014));
    }
    mark("wipers", front ? [-0.57, 0.12, 0] : [1.21, -0.05, 0]);
    surface(front ? "wipers" : "upper");
    for (const start of front ? [0.072, 0.527] : [0.54]) {
      tube(
        "black",
        0.008,
        face(start, 0.059, 0.023),
        face(start + 0.195, 0.122, 0.024),
        face(start + 0.266, 0.134, 0.025),
      );
      tube(
        "seal",
        0.009,
        face(start + 0.053, 0.12, 0.025),
        face(start + 0.242, 0.14, 0.026),
        face(start + 0.398, 0.15, 0.026),
      );
      tube(
        "black",
        0.005,
        face(start + 0.12, 0.13, 0.026),
        face(start + 0.248, 0.167, 0.03),
        face(start + 0.35, 0.148, 0.026),
      );
    }
  }
  mark("roof", [0, 0.678, 0]);
  surface("roof");
  // One crowned pressing with a turned-down perimeter and shallow ribs.
  skin("enamel", 64, 64, roofPoint);
  for (const end of [0, 1]) {
    for (const across of [false, true]) {
      skin("enamel", 64, 5, (u, v) => {
        const [x, y, z] = across ? roofPoint(end, u) : roofPoint(u, end);
        return [x, mix(y, 1.895, v), z];
      });
    }
  }
  for (const s of sides) {
    box("edge", [roofCenter, 1.921, s * 0.798], [roofLength - 0.055, 0.014, 0.019], 0.006);
    box("enamel", [roofCenter, 1.935, s * 0.798], [roofLength - 0.05, 0.01, 0.026], 0.005);
    for (const z of [0.214, 0.39, 0.569]) {
      skin("enamel", 44, 10, (u, v) => {
        const p = roofPoint(mix(0.28, 0.91, u), 0.5 + s * (z + 0.047 * (v - 0.5)) / 1.612);
        p[1] += 0.011 * sin(PI * v) ** 2 * sat(Math.min(u, 1-u) * 22) - 0.001;
        return p;
      });
    }
  }
  // End caps, rain gutters and the folded lip above the windscreen.
  for (const s of sides) {
    tube(
      "chrome",
      0.004,
      [roofFront + 0.041, 1.921, 0.812 * s],
      [0.732, 1.921, 0.812 * s],
      [roofRear - 0.049, 1.921, 0.812 * s],
    );
    for (const x of [roofFront + 0.037, roofRear - 0.046])
      box("seal", [x, 1.922, 0.8 * s], [0.045, 0.03, 0.027], 0.011);
  }
  tube(
    "enamel",
    0.011,
    [roofFront + 0.016, 1.921, -0.73],
    [roofFront - 0.041, 1.934, 0],
    [roofFront + 0.016, 1.921, 0.73],
  );
  mark("roof", [0, 0.678, 0], "touring");
  for (const s of sides) {
    for (const x of [-0.154, 0.884, 1.928]) {
      box("powder", [x, 1.955, s * 0.797], [0.1, 0.092, 0.046], 0.009);
      box("black", [x, 2.018, s * 0.747], [0.071, 0.128, 0.039], 0.009, [
        s * 0.741,
        0,
        0,
      ]);
      disc("alloy", [x, 1.969, s * 0.823], 0.008, 0.01, "z", 6);
    }
    for (const y of [2.088, 2.23]) {
      tube(
        "powder",
        0.017,
        [roofFront + 0.032, y, 0],
        [roofFront + 0.032, y, s * 0.46],
        [roofFront + 0.032, y, s * 0.599],
        [roofFront + 0.068, y, s * 0.704],
        [roofFront + 0.165, y, s * 0.727],
        [0.12, y, s * 0.727],
        [1.59, y, s * 0.727],
        [1.946, y, s * 0.727],
        [2.048, y, s * 0.699],
        [2.082, y, s * 0.605],
        [2.082, y, s * 0.46],
        [2.082, y, 0],
      );
    }
    for (const x of [roofFront + 0.133, 0.188, 0.861, 1.499, 1.998]) {
      box(
        "charcoal",
        [x, 2.158, s * 0.724],
        [0.067, 0.145, 0.024],
        0.009,
        [0, 0, -0.252],
      );
    }
    for (const z of [0.14, 0.462])
      box(
        "powder",
        [roofFront + 0.037, 2.158, s * z],
        [0.023, 0.146, 0.076],
        0.008,
        [0, 0, -0.12],
      );
  }
  box(
    "powder",
    [roofFront + 0.036, 2.154, 0],
    [0.019, 0.102, 1.197],
    0.008,
    [0, 0, -0.11],
  );
  for (const z of [-0.561, -0.283, 0.283, 0.561])
    disc("alloy", [roofFront + 0.023, 2.151, z], 0.009, 0.013, "x", 6);
  for (let i = 0; i < 20; i++)
    box("powder", [roofFront + 0.091 + i * 0.115, 2.089, 0], [0.039, 0.025, 1.425], 0.007);
  for (const x of [-0.154, 0.884, 1.928])
    box("black", [x, 2.054, 0], [0.082, 0.036, 1.427], 0.01);
  finish("cabin", [0.26, 1.78, 0]);

  mark("panel");
  surface("bonnet");
  skin("enamel", 36, 64, (u, v) => {
    const z = 0.826 * (2 * v - 1),
      x = mix(-2.369 + 0.044 * z * z, hoodPivotX - 0.012 + 0.057 * z * z, u);
    return [x, hoodY(x, z), z];
  });
  // The leading edge rolls forward from the crown to the grille reveal.
  // Use the same seam as the main stamping, including its curved ends.
  skin("enamel", 64, 16, (u, v) => {
    const z = 0.826 * (2 * u - 1);
    const x = -2.369 + 0.044 * z * z;
    const a = (1 - v) * PI / 2;
    return [x - (0.112 - 0.021 * z * z) * sin(a),
      mix(1.212 - 0.013 * z * z, hoodY(x, z), cos(a)), z];
  });
  for (const side of sides) {
    // Rolled hood-to-wing joint, screen washers and pressed cowl louvers.
    const seam: V[] = Array.from({ length: 26 }, (_, i) => {
      const x = mix(-2.335, frontSeam - 0.009, i / 25);
      return [x, hoodY(x, 0.818), side * 0.818];
    });
    tube("edge", 0.004, ...seam);
    box(
      "seal",
      [hoodPivotX - 0.173, hoodY(hoodPivotX - 0.173, 0.393), side * 0.393],
      [0.039, 0.018, 0.026],
      0.008,
    );
    for (let i = 0; i < 14; i++) {
      const z = 0.185 + i * 0.028;
      box(
        "charcoal",
        [hoodPivotX - 0.086, hoodY(hoodPivotX - 0.086, z) + 0.001, side * z],
        [0.061, 0.005, 0.012],
        0.002,
        [0, 0, 0.043],
      );
    }
  }
  mark("ribs", [0, -0.31, 0]);
  for (const s of sides) {
    box(
      "edge",
      [-1.622, 1.29, s * 0.644],
      [1.215, 0.038, 0.069],
      0.014,
      [0, 0, 0.052],
    );
    box("edge", [-1.621, 1.293, s * 0.265], [1.127, 0.031, 0.06], 0.013, [
      0,
      s * 0.305,
      0.04,
    ]);
  }
  box("edge", [hoodPivotX - 0.108, 1.314, 0], [0.068, 0.038, 1.39], 0.012);
  mark("hinges", [0.38, -0.16, 0]);
  for (const s of sides) {
    box("charcoal", [hoodPivotX - 0.036, 1.273, s * 0.655], [0.17, 0.045, 0.052], 0.009);
    disc("alloy", [hoodPivotX, 1.271, s * 0.655], 0.037, 0.093);
  }
  for (const s of sides) {
    box(
      "powder",
      [hoodPivotX - 0.111, 1.284, s * 0.655],
      [0.19, 0.033, 0.073],
      0.008,
      [0, 0, 0.29],
    );
    for (const x of [hoodPivotX - 0.175, hoodPivotX - 0.124])
      disc("silver", [x, 1.276, s * 0.697], 0.014, 0.012, "z", 6);
  }
  mark("latch", [-0.35, -0.16, 0]);
  box("charcoal", [-2.241, 1.198, 0], [0.094, 0.071, 0.118], 0.013);
  hoop("silver", [-2.25, 1.16, 0], 0.045, 0.012);
  for (const z of [-0.082, 0.082]) {
    box("powder", [-2.236, 1.204, z], [0.073, 0.022, 0.058], 0.004);
    disc("alloy", [-2.276, 1.205, z], 0.014, 0.018, "x", 6);
  }
  finish("bonnet", [-0.65, 2.44, 0]);

  mark("frame");
  surface("grille");
  box("enamel", [-2.296, 0.957, 0], [0.144, 0.521, 1.826], 0.056);
  box("seal", [-2.37, 1.006, 0], [0.068, 0.44, 1.81], 0.028);
  box("charcoal", [-2.41, 1.049, 0], [0.063, 0.337, 0.988], 0.022);
  box("silver", [-2.442, 1.047, 0], [0.022, 0.324, 0.961], 0.011);
  box("seal", [-2.455, 1.045, 0], [0.023, 0.266, 0.914], 0.01);
  box("black", [-2.324, 0.784, 0], [0.166, 0.25, 1.791], 0.028);
  box("powder", [-2.155, 0.548, 0], [0.41, 0.188, 1.34], 0.032, [0, 0, -0.18]);
  mark("slats", [-0.27, 0, 0]);
  surface("grille");
  for (let i = 0; i < 19; i++)
    box("black", [-2.467, 1.045, (i - 9) * 0.047], [0.019, 0.261, 0.008]);
  for (let i = 0; i < 6; i++) {
    box(
      "charcoal",
      [-2.479, 0.934 + i * 0.044, 0],
      [0.04, 0.015, 0.912],
      0.006,
    );
    box("alloy", [-2.5, 0.938 + i * 0.044, 0], [0.003, 0.004, 0.908]);
  }
  mark("slats", [-0.27, 0, 0], undefined, "both", "oval");
  surface("grille");
  // Late grille with an oval centre and shallow chrome cross bars.
  for (const y of [0.957, 1.015, 1.074, 1.132])
    box("silver", [-2.501, y, 0], [0.013, 0.013, 0.902], 0.004);
  box("black", [-2.509, 1.047, 0], [0.014, 0.129, 0.205], 0.007);
  for (const [w, h, offset] of [
    [0.106, 0.068, 0],
    [0.034, 0.061, 0],
    [0.087, 0.022, 0.031],
  ]) {
    const pts: V[] = Array.from({ length: 41 }, (_, i) => [
      -2.524,
      1.047 + offset + h * sin((TAU * i) / 40),
      w * cos((TAU * i) / 40),
    ]);
    tube("chrome", 0.007, ...pts);
  }
  mark("slats", [-0.27, 0, 0], undefined, "both", "letters");
  surface("grille");
  box("black", [-2.499, 1.046, 0], [0.023, 0.091, 0.636], 0.011);
  badge("TOYOTA", "chrome", [-2.517, 1.046, 0], 0.091, 0.054, [0, 0, 1]);
  for (const s of sides) {
    mark("lights", [-0.23, 0.11, s * 0.32]);
    surface("headlamp", s);
    box("silver", [-2.38, 1.064, s * 0.657], [0.099, 0.269, 0.368], 0.023);
    box("charcoal", [-2.422, 1.063, s * 0.661], [0.036, 0.226, 0.336], 0.016);
    // Twin parabolic reflectors, bulb caps and curved fluted glass.
    for (const z of [0.576, 0.739]) {
      box("alloy", [-2.442, 1.065, z * s], [0.014, 0.194, 0.152], 0.006);
      skin("chrome", 56, 8, (u, v) => {
        const a = TAU * u,
          r = 0.012 + 0.065 * v;
        return [
          -2.451 - 0.025 * v * v,
          1.064 + r * sin(a) * 1.11,
          s * (z + r * cos(a)),
        ];
      });
      hoop("silver", [-2.477, 1.064, z * s], 0.076, 0.004, "x");
      disc("charcoal", [-2.46, 1.064, z * s], 0.024, 0.018, "x");
      disc("chrome", [-2.473, 1.064, z * s], 0.017, 0.013, "x");
      hoop("silver", [-2.462, 1.064, z * s], 0.05, 0.002, "x");
    }
    skin("lens", 120, 12, (u, v) => [
      -2.484 - 0.008 * sin(PI * u) * sin(PI * v) + 0.0012 * cos(TAU * 24 * u),
      0.965 + 0.199 * v,
      s * (0.49 + 0.334 * u),
    ]);
    for (const y of [0.97, 1.003, 1.14, 1.158])
      box("lens", [-2.49, y, 0.653 * s], [0.004, 0.005, 0.314]);
    // Ribbed corner lenses sweep onto the wing. Both lips and the
    // perimeter gasket share the same radius, even in an exploded view.
    const corner = (u: number, v: number, offset = 0): V => {
      const a = PI * u / 2;
      const roll = (2 * v - 1) ** 6;
      const r = offset - 0.017 * roll;
      return [
        -2.27 - (0.211 + r) * cos(a),
        1.067 + (v - 0.5) * (0.224 - 0.025 * u ** 3),
        s * (0.82 + (0.115 + r) * sin(a)),
      ];
    };
    skin("lamp", 72, 24, (u, v) => corner(u, v, 0.0015 * cos(32 * PI * u)));
    for (let j = 1; j < 10; j++)
      tube("lens", 0.0036, ...Array.from({length: 25}, (_, k) => corner(k/24, j/10, 0.003)));
    for (const edge of [0, 1]) {
      tube("seal", 0.007, ...Array.from({length: 33}, (_, k) => corner(k/32, edge)));
      tube("seal", 0.005, ...Array.from({length: 17}, (_, k) => corner(edge, k/16)));
    }
    mark("frame");
    surface("grille");
    // Blend the lamp's curved upper gasket into the same section that
    // terminates the wing. Retain a rolled return behind the outer edge.
    const wingNose = (u: number, v: number): V => {
      const [x, y, z] = corner(u, 1);
      const a = v * PI / 2;
      const rim = mix(0.816, width(-2.321, belt(-2.321)), u);
      const top = mix(hoodY(-2.321, rim) - 0.006, belt(-2.321), u) + 0.008 * sin(PI * u);
      return [
        mix(x, -2.321, 1 - cos(a)),
        mix(y, top, sin(a)),
        mix(z, s * rim, 1 - cos(a)) + s * 0.009 * sin(PI * v) * u,
      ];
    };
    skin("enamel", 36, 14, wingNose);
    skin("enamel", 6, 14, (u, v) => {
      const [x, y, z] = wingNose(1, v);
      return [mix(x, -2.213, u), y, mix(z, s * (width(-2.213, y) - 0.006), u)];
    });
    mark("indicators", [-0.421, -0.051, s * 0.59]);
    surface("indicator", s);
    box("seal", [-2.408, 0.883, s * 0.663], [0.045, 0.071, 0.349], 0.012);
    box("amber", [-2.433, 0.885, s * 0.662], [0.016, 0.052, 0.302], 0.008);
    for (let i = 0; i < 16; i++)
      box(
        "amber",
        [-2.442, 0.884, s * (0.523 + i * 0.0184)],
        [0.004, 0.043, 0.005],
      );
  }
  mark("bumper", [0, -0.41, 0], "standard");
  surface("frontBumper");
  box("charcoal", [-2.354, 0.724, 0], [0.292, 0.199, 1.911], 0.054);
  box("black", [-2.494, 0.754, 0], [0.037, 0.052, 1.738], 0.014);
  box("powder", [-2.529, 0.713, 0], [0.041, 0.155, 0.399], 0.012);
  for (const s of sides)
    box("lamp", [-2.498, 0.685, s * 0.67], [0.029, 0.05, 0.201], 0.012);
  // Textured lower intake, rubber end returns and blank registration plinth.
  box("seal", [-2.506, 0.678, 0], [0.012, 0.064, 0.969], 0.004);
  for (let k = -10; k <= 10; k++)
    box("powder", [-2.515, 0.678, k * 0.044], [0.012, 0.064, 0.012], 0.003);
  for (const s of sides) {
    box("seal", [-2.372, 0.727, s * 0.939], [0.311, 0.181, 0.058], 0.028);
    box("charcoal", [-2.392, 0.72, s * 0.96], [0.209, 0.051, 0.024], 0.011);
    disc("silver", [-2.35, 0.718, s * 0.972], 0.009, 0.007);
    disc("silver", [-2.546, 0.747, s * 0.158], 0.009, 0.005, "x");
  }
  mark("bumper", [0, -0.41, 0], "touring");
  surface("frontBumper");
  box("powder", [-2.442, 0.673, 0], [0.28, 0.243, 0.879], 0.023);
  box("charcoal", [-2.575, 0.706, 0], [0.058, 0.131, 0.39], 0.02);
  box("black", [-2.606, 0.707, 0], [0.013, 0.065, 0.319], 0.006);
  for (const s of sides) {
    box("powder", [-2.38, 0.722, s * 0.711], [0.274, 0.177, 0.596], 0.028, [
      0,
      s * 0.221,
      0,
    ]);
    box("charcoal", [-2.41, 0.792, s * 0.67], [0.168, 0.056, 0.49], 0.013);
    box("black", [-2.411, 0.899, 0.428 * s], [0.212, 0.079, 0.069], 0.011);
    box("powder", [-2.382, 0.652, 0.712 * s], [0.288, 0.046, 0.586], 0.018, [
      0,
      0.221 * s,
      0,
    ]);
    for (const j of [-1, 1])
      disc(
        "alloy",
        [-2.612, 0.711, s * (0.215 + 0.017 * j)],
        0.012,
        0.014,
        "x",
        6,
      );
    box("powder", [-2.218, 0.716, s * 0.966], [0.491, 0.142, 0.109], 0.017);
    box("seal", [-2.542, 0.72, s * 0.761], [0.026, 0.072, 0.187], 0.011, [
      0,
      s * 0.221,
      0,
    ]);
    box("amber", [-2.56, 0.72, s * 0.757], [0.015, 0.053, 0.14], 0.006, [
      0,
      s * 0.221,
      0,
    ]);
    box(
      "powder",
      [-2.561, 0.931, s * 0.44],
      [0.144, 0.704, 0.042],
      0.018,
      [0, 0, -0.106],
    );
    tube(
      "powder",
      0.023,
      [-2.58, 1.255, s * 0.426],
      [-2.554, 1.255, s * 0.814],
      [-2.513, 1.245, s * 0.953],
      [-2.494, 1.206, s * 0.997],
      [-2.496, 0.952, s * 0.997],
      [-2.474, 0.831, s * 0.994],
      [-2.388, 0.772, s * 0.951],
    );
    tube(
      "powder",
      0.019,
      [-2.568, 0.924, s * 0.441],
      [-2.505, 0.924, s * 0.99],
    );
    tube(
      "powder",
      0.021,
      [-2.567, 0.786, s * 0.422],
      [-2.56, 0.815, s * 0.214],
      [-2.554, 0.817, 0],
    );
    for (const y of [0.639, 0.774])
      disc("alloy", [-2.618, y, s * 0.437], 0.013, 0.025, "x", 6);
  }
  tube("powder", 0.026, [-2.58, 1.256, -0.445], [-2.58, 1.256, 0.445]);
  finish("grille", [-1.25, 0.29, 0]);

  // Revolved sidewalls, staggered shoulder blocks, dished rims and true
  // ventilation holes. The isolated wheel is the front positive-Z example.
  for (const x of axles)
    for (const s of sides) {
      const wheelView = x < 0 && s === 1 ? "both" : "truck",
        y = 0.433,
        z = 0.881 * s;
      const revolve = (c: Finish, points: number[][]) => {
        const profile = points.map(([r, d]) => new T.Vector2(r, d * s));
        add(
          c,
          new T.LatheGeometry(profile, 80).rotateX(PI / 2).translate(x, y, z),
        );
      };
      mark("tyre", [0, 0, 0.409], undefined, wheelView);
      const half = [
        [0.206, 0.121],
        [0.222, 0.135],
        [0.253, 0.14],
        [0.294, 0.157],
        [0.326, 0.16],
        [0.361, 0.155],
        [0.392, 0.142],
        [0.409, 0.121],
        [0.417, 0.098],
        [0.417, 0.01],
      ];
      revolve("rubber", [
        ...half,
        ...half.map(([r, d]) => [r, -d]).reverse(),
        half[0],
      ]);
      for (const [r, d, t] of [
        [0.247, 0.14, 0.004],
        [0.283, 0.153, 0.003],
        [0.347, 0.156, 0.004],
        [0.361, 0.155, 0.003],
        [0.374, 0.152, 0.003],
      ])
        hoop("tread", [x, y, z + s * d], r, t);
      const lugs = new T.BoxGeometry(1, 1, 1);
      for (let i = 0; i < 54; i++) {
        for (const j of [-2, -1, 0, 1, 2]) {
          const a = (TAU * (i + 0.24 * (j % 2) + 0.14 * abs(j))) / 54;
          const side = abs(j) === 2,
            r = side ? 0.404 : 0.419;
          const size: V = side ? [0.041, 0.039, 0.077] : [0.026, 0.036, 0.05];
          const g = lugs
            .clone()
            .scale(...size)
            .rotateX(
              (j === 0 ? 1 : Math.sign(j)) * (i % 2 === 0 ? 0.36 : 0.14),
            );
          g.rotateY(side ? Math.sign(j) * -0.457 : 0).rotateZ(a);
          add(
            "tread",
            g.translate(x + r * cos(a), y + r * sin(a), z + j * 0.055),
          );
          if (side && i % 2 === 0) {
            add(
              "rubber",
              lugs
                .clone()
                .scale(0.045, 0.033, 0.014)
                .rotateY(-Math.sign(j) * 0.33)
                .rotateZ(a + 0.015)
                .translate(
                  x + 0.374 * cos(a + 0.015),
                  y + 0.374 * sin(a + 0.015),
                  z + Math.sign(j) * 0.148,
                ),
            );
          }
        }
      }
      lugs.dispose();
      for (const style of ["steel", "alloy", "touring"] as const) {
        mark(
          "rim",
          [0, 0, -0.18],
          style === "touring" ? "touring" : "standard",
          wheelView,
          style === "touring" ? undefined : style,
        );
        const c = style === "touring" ? "steelWheel" : "silver";
        revolve(c, [
          [0.211, -0.143],
          [0.218, -0.143],
          [0.22, -0.108],
          [0.216, 0.134],
          [0.225, 0.138],
          [0.223, 0.15],
          [0.205, 0.147],
          [0.19, 0.112],
          [0.185, 0.103],
          [0.185, 0.07],
          [0.199, 0.047],
          [0.203, -0.125],
          [0.211, -0.143],
        ]);
        hoop(c, [x, y, z + s * 0.145], 0.217, 0.007);
        hoop(c, [x, y, z + s * 0.115], 0.193, 0.006);
        const plate = new T.Shape();
        plate.absarc(0, 0, 0.199, 0, TAU, false);
        const hub = new T.Path();
        hub.absarc(0, 0, 0.061, 0, TAU, true);
        plate.holes.push(hub);
        const count = style === "touring" ? 8 : style === "steel" ? 12 : 6;
        for (let i = 0; i < count; i++) {
          const a = ((i + 0.5) * TAU) / count,
            cut = new T.Path();
          cut.absarc(
            0.149 * cos(a),
            0.149 * sin(a),
            count === 8 ? 0.032 : count === 12 ? 0.022 : 0.041,
            0,
            TAU,
            true,
          );
          plate.holes.push(cut);
        }
        const face = new T.ExtrudeGeometry(plate, {
          depth: 0.009,
          curveSegments: 9,
          bevelSegments: 2,
          bevelSize: 0.004,
          bevelThickness: 0.006,
        });
        const p = face.getAttribute("position");
        for (let i = 0; i < p.count; i++) {
          const r = Math.hypot(p.getX(i), p.getY(i));
          p.setZ(i, s * (p.getZ(i) + 0.102 - 0.038 * sat((r - 0.105) / 0.063)));
        }
        face.computeVertexNormals();
        add(c, face.translate(x, y, z));
        hoop(c, [x, y, z + 0.115 * s], 0.105, 0.007);
        if (style === "alloy") {
          for (let k = 0; k < 6; k++) {
            const a = (k * TAU) / 6;
            box(
              "silver",
              [x + 0.143 * cos(a), y + 0.143 * sin(a), z + s * 0.092],
              [0.117, 0.061, 0.047],
              0.014,
              [0, s * 0.19, a],
            );
          }
          hoop("chrome", [x, y, z + s * 0.149], 0.213, 0.003);
        }
      }
      // Valve, sidewall witness ribs and a recessed hub cap.
      mark("rim", [0, 0, -0.18], undefined, wheelView);
      disc("seal", [x + 0.12, y + 0.159, z + s * 0.145], 0.007, 0.042);
      mark("tyre", [0, 0, 0.409], undefined, wheelView);
      for (let k = 0; k < 96; k++) {
        const a = (k * TAU) / 96;
        if (k % 24 < 2) continue;
        box(
          "tread",
          [x + 0.318 * cos(a), y + 0.318 * sin(a), z + s * 0.159],
          [0.037, 0.005, 0.004],
          0,
          [0, 0, a + 0.21],
        );
      }
      mark("hub", [0, 0, -0.835], undefined, wheelView);
      disc("black", [x, y, z + 0.112 * s], 0.067, 0.08);
      disc("powder", [x, y, z + 0.155 * s], 0.055, 0.042);
      hoop("alloy", [x, y, z + 0.175 * s], 0.044, 0.0035);
      disc("black", [x, y, z + 0.175 * s], 0.033, 0.01);
      for (let j = 0; j < 6; j++) {
        const t = (j * TAU) / 6;
        disc(
          "silver",
          [x + 0.084 * cos(t), y + 0.084 * sin(t), z + 0.103 * s],
          0.008,
          0.073,
          "z",
          24,
        );
      }
      mark("nuts", [0, 0, 0.84], undefined, wheelView);
      for (let i = 0; i < 6; i++) {
        const a = (i * TAU) / 6,
          b = x + 0.084 * cos(a),
          c = y + 0.084 * sin(a);
        disc("seal", [b, c, z + 0.119 * s], 0.019, 0.016);
        disc("alloy", [b, c, z + 0.13 * s], 0.013, 0.032, "z", 6);
        disc("silver", [b, c, z + 0.146 * s], 0.008, 0.004);
      }
    }
  finish("wheels", [0, -0.44, 0]);
}
