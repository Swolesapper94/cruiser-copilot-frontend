import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Part } from "./parts";
type V = [number, number, number];
const paint = 0x698780,
  trim = 0x263438,
  rubber = 0x182024,
  glass = 0x20383f,
  metal = 0xa5afb0,
  dark = 0x536068,
  bright = 0xe3e5da,
  orange = 0xe27c29,
  red = 0xae3926;
type Track = {
  mesh: T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>;
  travel: T.Vector3;
  view: "both" | "truck" | "detail";
};
export function makeTruck() {
  const assemblies = new Map<Part, { tracks: Track[]; offset: T.Vector3 }>();
  // Merge like materials only inside a rigid, selectable movement group.
  const batches = new Map<
    string,
    { name: string; travel: V; view: Track["view"]; pieces: T.BufferGeometry[] }
  >();
  let pieces: T.BufferGeometry[] = [];
  function mark(
    name: string,
    x = 0,
    y = 0,
    z = 0,
    view: Track["view"] = "both",
  ) {
    const key = [name, x, y, z, view].join("/");
    if (!batches.has(key))
      batches.set(key, { name, travel: [x, y, z], view, pieces: [] });
    pieces = batches.get(key)!.pieces;
  }
  function add(
    g: T.BufferGeometry,
    color: number,
    x: number,
    y: number,
    z: number,
    rot: V = [0, 0, 0],
  ) {
    const geo = g.index ? g.toNonIndexed() : g;
    if (geo !== g) g.dispose();
    geo.deleteAttribute("uv");
    geo.rotateX(rot[0]);
    geo.rotateY(rot[1]);
    geo.rotateZ(rot[2]);
    geo.translate(x, y, z);
    const c = new T.Color(color),
      arr = new Float32Array(geo.attributes.position.count * 3);
    for (let i = 0; i < arr.length; i += 3) c.toArray(arr, i);
    geo.setAttribute("color", new T.BufferAttribute(arr, 3));
    pieces.push(geo);
  }
  function box(
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0,
    rz = 0,
  ) {
    add(
      r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d),
      c,
      x,
      y,
      z,
      [0, 0, rz],
    );
  }
  function cyl(
    c: number,
    x: number,
    y: number,
    z: number,
    r: number,
    l: number,
    axis = "y",
    n = 40,
  ) {
    add(new T.CylinderGeometry(r, r, l, n), c, x, y, z, [
      axis === "z" ? Math.PI / 2 : 0,
      0,
      axis === "x" ? Math.PI / 2 : 0,
    ]);
  }
  function pipe(c: number, r: number, ...points: V[]) {
    add(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))),
        points.length * 7,
        r,
        12,
        false,
      ),
      c,
      0,
      0,
      0,
    );
  }
  function panel(c: number, z: number, d: number, pts: number[][]) {
    const s = new T.Shape(pts.map(([x, y]) => new T.Vector2(x, y)));
    add(
      new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }),
      c,
      0,
      0,
      z - d / 2,
    );
  }
  function finish(id: Part, ...offset: V) {
    const tracks: Track[] = [];
    for (const batch of batches.values()) {
      const g = mergeGeometries(batch.pieces);
      batch.pieces.forEach((piece) => piece.dispose());
      g.computeBoundingBox();
      const mesh = new T.Mesh(
        g,
        new T.MeshStandardMaterial({
          vertexColors: true,
          roughness: 0.47,
          metalness: 0.2,
        }),
      );
      mesh.name = batch.name;
      mesh.userData.assembly = id;
      tracks.push({
        mesh,
        travel: new T.Vector3(...batch.travel),
        view: batch.view,
      });
    }
    assemblies.set(id, { tracks, offset: new T.Vector3(...offset) });
    batches.clear();
    pieces = [];
  }
  function ring(
    c: number,
    x: number,
    y: number,
    z: number,
    r: number,
    t: number,
    axis = "x",
  ) {
    const g = new T.TorusGeometry(r, t, 10, 56);
    if (axis === "x") g.rotateY(Math.PI / 2);
    if (axis === "y") g.rotateX(Math.PI / 2);
    add(g, c, x, y, z);
  }
  function sleeve(
    c: number,
    x: number,
    y: number,
    z: number,
    r: number,
    bore: number,
    w: number,
    axis = "x",
    n = 52,
  ) {
    const h = w / 2,
      bevel = Math.min(0.08 * w, 0.08 * (r - bore));
    const points = [
      [bore, -h + bevel],
      [bore + bevel, -h],
      [r - bevel, -h],
      [r, -h + bevel],
      [r, -h + 2 * bevel],
      [r, h - 2 * bevel],
      [r, h - bevel],
      [r - bevel, h],
      [bore + bevel, h],
      [bore, h - bevel],
      [bore, h - 2 * bevel],
      [bore, -h + bevel],
    ].map(([radius, height]) => new T.Vector2(radius, height));
    const g = new T.LatheGeometry(points, n);
    if (axis === "x") g.rotateZ(Math.PI / 2);
    if (axis === "z") g.rotateX(Math.PI / 2);
    add(g, c, x, y, z);
  }
  function coil(
    c: number,
    x: number,
    y: number,
    z: number,
    r: number,
    w: number,
    t: number,
    turns: number,
  ) {
    const points = Array.from(
      { length: turns * 18 + 1 },
      (_, i) =>
        new T.Vector3(
          x - w / 2 + (w * i) / (turns * 18),
          y + r * Math.sin((i * Math.PI) / 9),
          z + r * Math.cos((i * Math.PI) / 9),
        ),
    );
    add(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(points),
        turns * 22,
        t,
        9,
        false,
      ),
      c,
      0,
      0,
      0,
    );
  }
  const sides = [-1, 1],
    wheels = [-1.43, 1.43];
  const alpha = (i: number, n: number) => (i * Math.PI * 2) / n;
  // Body panels with open wheel arches and a raked windscreen.
  mark("shell");
  box(paint, 0.72, 1.02, 0, 3.16, 0.53, 1.79, 0.09);
  mark("roof", 0, 0.68);
  box(paint, 0.95, 1.895, 0, 2.86, 0.115, 1.71, 0.055);
  mark("glass", 0, 0.28);
  box(glass, -0.651, 1.568, 0, 0.055, 0.69, 1.65, 0.025, -0.59);
  mark("shell");
  box(paint, 2.265, 1.56, 0, 0.16, 0.64, 1.78, 0.06);
  mark("glass", 0.38, 0);
  box(glass, 2.352, 1.57, 0, 0.018, 0.49, 1.53);
  mark("shell");
  box(trim, 2.37, 1.22, 0, 0.04, 0.052, 1.55);
  box(trim, 2.394, 0.615, 0, 0.18, 0.18, 1.94, 0.04);
  for (const s of sides) {
    const pts: number[][] = [
      [-2.32, 1.21],
      [-0.9, 1.3],
      [2.32, 1.3],
      [2.32, 0.56],
    ];
    for (const axle of [1.43, -1.43])
      for (let i = 0; i <= 18; i++) {
        const t = 0.25 + (i * (Math.PI - 0.5)) / 18;
        pts.push([axle + 0.49 * Math.cos(t), 0.42 + 0.51 * Math.sin(t)]);
      }
    pts.push([-2.32, 0.55]);
    mark("shell");
    panel(paint, s * 0.909, 0.065, pts);
    for (const a of wheels) {
      const arc: V[] = [];
      for (let i = 0; i <= 14; i++) {
        const t = 0.22 + (i * (Math.PI - 0.44)) / 14;
        arc.push([
          a + 0.498 * Math.cos(t),
          0.42 + 0.524 * Math.sin(t),
          s * 0.952,
        ]);
      }
      pipe(trim, 0.047, ...arc);
    }
    mark("glass", 0, 0.05, s * 0.55);
    panel(trim, s * 0.867, 0.061, [
      [-0.917, 1.27],
      [-0.45, 1.88],
      [2.25, 1.88],
      [2.29, 1.27],
    ]);
    for (const points of [
      [
        [-0.83, 1.31],
        [-0.427, 1.821],
        [0.23, 1.821],
        [0.23, 1.31],
      ],
      [
        [0.322, 1.31],
        [0.322, 1.821],
        [1.19, 1.821],
        [1.14, 1.31],
      ],
      [
        [1.23, 1.31],
        [1.282, 1.821],
        [2.137, 1.821],
        [2.166, 1.31],
      ],
    ])
      panel(glass, s * 0.903, 0.012, points);
    mark("shell");
    for (const x of [0.277, 1.21])
      box(paint, x, 1.565, s * 0.91, 0.061, 0.577, 0.025, 0, x > 1 ? -0.09 : 0);
    box(paint, -0.68, 1.571, s * 0.876, 0.078, 0.747, 0.079, 0.019, -0.62);
    box(paint, 2.23, 1.57, s * 0.89, 0.139, 0.628, 0.056, 0.02);
    box(trim, 0.944, 1.936, s * 0.808, 2.62, 0.023, 0.035);
    for (const x of [-0.865, 0.275, 1.17])
      box(
        trim,
        x,
        x > 1 ? 1.125 : 0.945,
        s * 0.945,
        0.011,
        x > 1 ? 0.33 : 0.68,
        0.008,
      );
    mark("trim", 0, -0.32, s * 0.32);
    for (const x of [0.12, 1.02])
      box(trim, x, 1.16, s * 0.96, 0.177, 0.044, 0.034, 0.015);
    for (const x of [-2.115, 0, 2.083])
      box(trim, x, 0.719, s * 0.96, x === 0 ? 1.935 : 0.42, 0.106, 0.045, 0.01);
    box(bright, 0, 0.76, s * 0.984, 1.913, 0.012, 0.012);
    box(metal, 0.007, 0.489, s * 0.986, 1.825, 0.056, 0.18, 0.019);
    box(trim, -0.742, 1.347, s * 0.982, 0.079, 0.069, 0.216);
    box(trim, -0.729, 1.41, s * 1.101, 0.132, 0.162, 0.222, 0.038);
    box(metal, -0.661, 1.41, s * 1.101, 0.009, 0.12, 0.17);
    mark("lights", 0.56, 0, s * 0.22);
    box(red, 2.302, 1.025, s * 0.842, 0.135, 0.403, 0.185, 0.027);
    box(orange, 2.305, 1.142, s * 0.842, 0.14, 0.098, 0.191);
    box(bright, 2.305, 1.045, s * 0.842, 0.14, 0.058, 0.191);
  }
  finish("cabin", 0.26, 1.78, 0);
  mark("panel");
  box(paint, -1.617, 1.266, 0, 1.445, 0.115, 1.75, 0.052, 0.054);
  mark("ribs", 0, -0.31);
  for (const s of sides)
    box(paint, -1.616, 1.32, s * 0.665, 1.237, 0.02, 0.054, 0.01, 0.054);
  mark("hinges", 0.38, -0.16);
  for (const side of sides) {
    box(dark, -0.948, 1.236, side * 0.655, 0.17, 0.045, 0.052, 0.009);
    cyl(metal, -0.912, 1.239, side * 0.655, 0.037, 0.093, "z");
  }
  mark("latch", -0.35, -0.16);
  box(dark, -2.241, 1.198, 0, 0.094, 0.071, 0.118, 0.013);
  ring(metal, -2.25, 1.16, 0, 0.045, 0.012, "z");
  finish("bonnet", -0.65, 2.44, 0);
  mark("frame");
  box(trim, -2.304, 0.964, 0, 0.146, 0.49, 1.84, 0.049);
  mark("slats", -0.27);
  for (let i = 0; i < 6; i++)
    box(metal, -2.388, 0.84 + i * 0.061, 0, 0.04, 0.02, 0.959);
  for (const s of sides) {
    mark("lights", -0.23, 0.11, s * 0.32);
    box(bright, -2.39, 1.004, s * 0.663, 0.065, 0.261, 0.336, 0.024);
    for (let i = 0; i < 6; i++)
      box(metal, -2.425, 1.002, s * (0.546 + i * 0.046), 0.005, 0.22, 0.009);
    box(orange, -2.361, 1.003, s * 0.883, 0.128, 0.26, 0.088, 0.018);
    box(bright, -2.421, 0.65, s * 0.635, 0.027, 0.091, 0.232, 0.01);
  }
  mark("bumper", 0, -0.41);
  box(trim, -2.387, 0.658, 0, 0.242, 0.227, 1.966, 0.051);
  box(metal, -2.511, 0.649, 0, 0.024, 0.137, 0.421);
  mark("slats", -0.27);
  box(trim, -2.42, 1.003, 0, 0.083, 0.126, 0.353, 0.026);
  add(new T.TorusGeometry(0.056, 0.01, 6, 26), bright, -2.466, 1, 0, [
    0,
    Math.PI / 2,
    0,
  ]);
  finish("grille", -1.25, 0.29, 0);
  mark("rails");
  for (const s of sides)
    box(dark, 0, 0.525, s * 0.514, 4.53, 0.158, 0.11, 0.021);
  mark("members", 0, -0.4);
  for (const x of [-2.12, -0.69, 0.39, 1.01, 2.126])
    box(trim, x, 0.528, 0, 0.103, 0.112, 1.091);
  for (const x of wheels)
    for (const s of sides) {
      mark("springs", 0, 0.45, s * 0.24);
      const coil: V[] = [];
      for (let i = 0; i <= 57; i++) {
        const t = i * 0.615;
        coil.push([
          x + 0.091 * Math.sin(t),
          0.47 + i * 0.005,
          s * 0.599 + 0.091 * Math.cos(t),
        ]);
      }
      pipe(orange, 0.016, ...coil);
      mark("dampers", 0, 0.22, s * 0.58);
      cyl(dark, x + 0.173, 0.55, s * 0.652, 0.043, 0.283);
      cyl(bright, x + 0.173, 0.758, s * 0.652, 0.016, 0.185);
      ring(metal, x + 0.173, 0.867, s * 0.652, 0.027, 0.012, "z");
    }
  finish("chassis", 0, -0.18, 0);
  for (const x of wheels) {
    mark(x < 0 ? "front" : "rear", 0, -0.24);
    cyl(trim, x, 0.409, 0, 0.077, 1.885, "z");
    mark("diff", 0, 0.35);
    cyl(dark, x, 0.407, 0.08, 0.18, 0.282, "x");
    cyl(metal, x, 0.407, 0.08, 0.185, 0.052, "x");
  }
  mark("prop", 0, 0.01, 0.45);
  for (const x of wheels) {
    const rear = x > 0;
    const a: [number, number, number] = [rear ? 0.55 : 0.27, 0.515, 0.08];
    pipe(dark, 0.045, a, [(a[0] + x) / 2, 0.46, 0.08], [x, 0.41, 0.08]);
    cyl(metal, x + (rear ? -0.2 : 0.2), 0.43, 0.08, 0.069, 0.11, "x");
  }
  finish("axles", 0, -0.58, 0);
  // The wheel end and front brake each focus on one example in isolation.
  for (const x of wheels)
    for (const s of sides) {
      const v = x < 0 && s === 1 ? "both" : "truck";
      const y = 0.423;
      mark("tyre", 0, 0, 0.409, v);
      sleeve(rubber, x, y, s * 0.897, 0.412, 0.241, 0.282, "z", 72);
      for (const side of sides) {
        ring(trim, x, y, s * 0.897 + side * 0.134, 0.371, 0.013, "z");
        ring(trim, x, y, s * 0.897 + side * 0.135, 0.282, 0.009, "z");
      }
      for (let i = 0; i < 48; i++) {
        const t = alpha(i, 48);
        for (const j of [-1, 0, 1]) {
          const a = t + 0.024 * j;
          box(
            trim,
            x + 0.412 * Math.cos(a),
            y + 0.412 * Math.sin(a),
            s * 0.897 + j * 0.098,
            0.029,
            0.04,
            0.093,
            0,
            a,
          );
        }
      }
      mark("rim", 0, 0, -0.18, v);
      sleeve(dark, x, y, s * 0.897, 0.251, 0.222, 0.284, "z");
      ring(metal, x, y, s * 1.041, 0.235, 0.017, "z");
      for (let i = 0; i < 6; i++) {
        const t = alpha(i, 6);
        box(
          metal,
          x + 0.145 * Math.cos(t),
          y + 0.145 * Math.sin(t),
          s * 1.04,
          0.184,
          0.07,
          0.028,
          0.008,
          t,
        );
      }
      mark("hub", 0, 0, -0.835, v);
      cyl(dark, x, y, s * 1.045, 0.106, 0.062, "z");
      cyl(metal, x, y, s * 1.085, 0.052, 0.04, "z");
      ring(bright, x, y, s * 1.102, 0.043, 0.004, "z");
      mark("nuts", 0, 0, 0.84, v);
      for (let i = 0; i < 6; i++) {
        const t = alpha(i, 6);
        cyl(
          bright,
          x + 0.077 * Math.cos(t),
          y + 0.077 * Math.sin(t),
          s * 1.093,
          0.015,
          0.037,
          "z",
          6,
        );
      }
    }
  finish("wheels", 0, -0.44, 0);
  for (const s of sides) {
    const x = -1.43,
      y = 0.423,
      z = s * 0.888,
      v = s === 1 ? "both" : "truck";
    mark("disc", 0, 0, -0.23, v);
    sleeve(metal, x, y, z, 0.168, 0.063, 0.026, "z", 72);
    sleeve(dark, x, y, z + 0.023 * s, 0.09, 0.048, 0.054, "z");
    for (const r of [0.103, 0.146, 0.16])
      ring(bright, x, y, z + 0.013 * s, r, 0.0013, "z");
    for (const m of sides) {
      mark("pads", 0.016, 0.025, m * 0.071, v);
      box(rubber, x + 0.132, y, z + m * 0.026, 0.064, 0.135, 0.019, 0.008);
      box(dark, x + 0.132, y, z + m * 0.039, 0.073, 0.152, 0.009, 0.004);
    }
    mark("caliper", 0.185, 0, 0, v);
    box(0x874738, x + 0.19, y, z, 0.042, 0.17, 0.122, 0.013);
    for (const m of sides) {
      box(0x9b5042, x + 0.14, y, z + m * 0.059, 0.114, 0.177, 0.032, 0.011);
      for (const sign of sides)
        cyl(
          0x884838,
          x + 0.137,
          y + sign * 0.04,
          z + m * 0.077,
          0.036,
          0.019,
          "z",
        );
    }
    mark("pins", 0.185, 0, 0.22, v);
    for (const m of sides)
      cyl(bright, x + 0.162, y + m * 0.067, z, 0.006, 0.163, "z");
  }
  finish("brakes", -0.46, -0.066, 0.544);
  mark("wheel", 0.26, 0.322);
  ring(trim, -0.398, 1.35, 0.493, 0.199, 0.02, "x");
  cyl(dark, -0.398, 1.35, 0.493, 0.055, 0.074, "x");
  box(dark, -0.398, 1.35, 0.493, 0.032, 0.04, 0.387, 0.008);
  mark("column", 0.06, 0.19);
  pipe(
    metal,
    0.024,
    [-0.398, 1.35, 0.493],
    [-0.611, 1.24, 0.493],
    [-1.524, 0.639, 0.5],
  );
  mark("gear", -0.16);
  box(dark, -1.576, 0.614, 0.504, 0.185, 0.145, 0.132, 0.022);
  cyl(metal, -1.6, 0.58, 0.51, 0.076, 0.154);
  mark("arm", -0.17, -0.127);
  box(dark, -1.67, 0.493, 0.515, 0.21, 0.036, 0.054, 0.014);
  mark("rods", 0, -0.31);
  pipe(
    trim,
    0.021,
    [-1.766, 0.493, 0.518],
    [-1.653, 0.427, -0.727],
    [-1.43, 0.424, -0.777],
  );
  cyl(dark, -1.278, 0.403, 0, 0.018, 1.58, "z");
  for (const s of sides) cyl(metal, -1.278, 0.403, s * 0.786, 0.033, 0.068);
  finish("steering", 0.12, 1.38, 0.712);
  // Cut six actual bores through the block.
  mark("block");
  const deck = new T.Shape();
  deck.moveTo(-0.5, -0.25);
  deck.lineTo(0.5, -0.25);
  deck.lineTo(0.5, 0.25);
  deck.lineTo(-0.5, 0.25);
  deck.closePath();
  for (let i = 0; i < 6; i++) {
    const hole = new T.Path();
    hole.absarc(-0.4 + i * 0.16, 0, 0.067, 0, 2 * Math.PI, true);
    deck.holes.push(hole);
  }
  add(
    new T.ExtrudeGeometry(deck, {
      depth: 0.38,
      bevelEnabled: false,
      curveSegments: 24,
    }).rotateX(-Math.PI / 2),
    dark,
    -1.35,
    0.635,
    0,
  );
  for (const s of sides)
    for (let i = 0; i < 6; i++) {
      const x = -1.75 + i * 0.16;
      cyl(trim, x, 0.835, s * 0.25, 0.04, 0.02, "z");
      box(0x627077, x - 0.076, 0.816, s * 0.254, 0.013, 0.302, 0.026);
    }
  mark("head", 0, 0.46);
  box(metal, -1.35, 1.066, 0, 1.023, 0.119, 0.553, 0.022);
  for (const s of sides)
    for (let i = 0; i < 6; i++) {
      const x = -1.75 + i * 0.16;
      cyl(bright, x, 1.136, s * 0.222, 0.022, 0.023, "y", 6);
      cyl(trim, x, 1.06, s * 0.278, 0.041, 0.021, "z");
    }
  mark("cover", 0, 0.72);
  box(trim, -1.35, 1.182, 0, 0.992, 0.127, 0.336, 0.042);
  for (let i = 0; i < 6; i++)
    box(metal, -1.75 + i * 0.16, 1.243, 0, 0.03, 0.016, 0.275, 0.004);
  cyl(dark, -1.666, 1.262, 0.059, 0.054, 0.039);
  mark("pistons", 0, 0.344, 0.443);
  for (let i = 0; i < 6; i++) {
    const x = -1.75 + i * 0.16;
    cyl(metal, x, 0.945, 0, 0.065, 0.106);
    for (let j = 0; j < 3; j++)
      ring(dark, x, 0.963 + j * 0.012, 0, 0.064, 0.003, "y");
    cyl(trim, x, 0.996, 0, 0.038, 0.006);
    cyl(dark, x, 0.92, 0, 0.019, 0.129, "x");
    box(dark, x, 0.813, 0, 0.034, 0.167, 0.041, 0.008);
    sleeve(metal, x, 0.725, 0, 0.047, 0.024, 0.055);
  }
  mark("crank", 0, -0.277);
  cyl(dark, -1.35, 0.689, 0, 0.042, 1.103, "x");
  for (let i = 0; i < 6; i++) {
    const x = -1.75 + i * 0.16;
    for (const s of sides)
      cyl(metal, x + s * 0.046, 0.696, 0, 0.086, 0.026, "x");
    cyl(bright, x, 0.725, 0, 0.023, 0.077, "x");
  }
  mark("pulley", -0.382, -0.277);
  for (const x of [-1.894, -1.942]) cyl(trim, x, 0.689, 0, 0.168, 0.039, "x");
  cyl(metal, -1.975, 0.689, 0, 0.073, 0.054, "x");
  cyl(dark, -2.011, 0.689, 0, 0.028, 0.032, "x", 6);
  mark("sump", 0, -0.667);
  box(dark, -1.35, 0.556, 0, 0.953, 0.153, 0.45, 0.038);
  box(metal, -1.35, 0.622, 0, 0.999, 0.034, 0.49, 0.014);
  cyl(trim, -1.191, 0.474, 0.092, 0.029, 0.019, "y", 6);
  finish("engine", -0.12, 0.65, 0);
  // Six installed injectors, then a single enlarged axial stack per RM172E
  // FU-18. Mated parts are spaced independently to expose nested features.
  mark("holder", 0, 0, 0, "truck");
  for (let i = 0; i < 6; i++) {
    const x = -1.75 + i * 0.16;
    cyl(dark, x, 1.154, -0.214, 0.03, 0.168);
    cyl(metal, x, 1.225, -0.214, 0.039, 0.051, "y", 6);
    cyl(orange, x, 1.275, -0.214, 0.018, 0.064);
    cyl(bright, x, 1.25, -0.185, 0.011, 0.076, "z");
  }
  const nozzlePart = (name: string, x: number) => mark(name, x, 0, 0, "detail");
  const brass = 0xc58d48;
  nozzlePart("nut", -4.52);
  sleeve(dark, -0.79, 0, 0, 0.216, 0.163, 0.84);
  sleeve(metal, -1.257, 0, 0, 0.207, 0.097, 0.11, "x", 6);
  for (const x of [-1.19, -0.48, -0.425]) ring(metal, x, 0, 0, 0.215, 0.008);
  nozzlePart("nozzle", -3.3);
  sleeve(metal, -0.939, 0, 0, 0.152, 0.048, 0.404);
  sleeve(dark, -1.264, 0, 0, 0.088, 0.034, 0.286);
  sleeve(metal, -1.457, 0, 0, 0.055, 0.016, 0.102);
  for (const x of [-1.101, -1.017, -0.81]) ring(brass, x, 0, 0, 0.151, 0.006);
  for (let i = 0; i < 6; i++) {
    const a = alpha(i, 6);
    cyl(
      trim,
      -0.737,
      0.107 * Math.sin(a),
      0.107 * Math.cos(a),
      0.015,
      0.005,
      "x",
    );
  }
  nozzlePart("needle", -2.27);
  const needle = [
    [0, -1.48],
    [0.022, -1.439],
    [0.027, -1.06],
    [0.047, -1.03],
    [0.047, -0.776],
    [0.026, -0.751],
    [0.026, -0.672],
    [0, -0.67],
  ].map(([r, h]) => new T.Vector2(r, h));
  add(new T.LatheGeometry(needle, 48).rotateZ(-Math.PI / 2), bright, 0, 0, 0);
  ring(brass, -0.954, 0, 0, 0.046, 0.004);
  nozzlePart("distance", -1.997);
  sleeve(metal, -0.691, 0, 0, 0.154, 0.041, 0.084);
  for (let i = 0; i < 4; i++) {
    const a = alpha(i, 4);
    cyl(
      trim,
      -0.691,
      0.106 * Math.cos(a),
      0.106 * Math.sin(a),
      0.019,
      0.086,
      "x",
    );
  }
  nozzlePart("dowels", -1.65);
  for (const s of sides) cyl(brass, -0.651, s * 0.106, 0, 0.016, 0.17, "x");
  nozzlePart("pin", -1.29);
  cyl(dark, -0.59, 0, 0, 0.091, 0.051, "x");
  cyl(metal, -0.551, 0, 0, 0.049, 0.092, "x");
  nozzlePart("spring", -0.988);
  coil(dark, -0.272, 0, 0, 0.073, 0.531, 0.016, 11);
  for (const x of [-0.535, -0.01]) ring(metal, x, 0, 0, 0.073, 0.015);
  nozzlePart("shim", -0.694);
  sleeve(brass, 0.021, 0, 0, 0.105, 0.032, 0.029);
  nozzlePart("capsule", -0.347);
  cyl(metal, 0.383, 0, 0, 0.102, 0.619, "x");
  cyl(brass, 0.084, 0, 0, 0.04, 0.172, "x");
  for (const x of [0.137, 0.163, 0.596, 0.62])
    ring(dark, x, 0, 0, 0.101, 0.007);
  mark("plug", -0.19, 0.54, 0, "detail");
  cyl(dark, 0.68, 0, 0, 0.103, 0.069, "x", 6);
  cyl(metal, 0.618, 0, 0, 0.052, 0.095, "x");
  for (let i = 0; i < 4; i++) ring(dark, 0.58 + 0.016 * i, 0, 0, 0.053, 0.005);
  nozzlePart("adjust", -0.046);
  sleeve(brass, 0.727, 0, 0, 0.106, 0.034, 0.024);
  nozzlePart("seal", 0.746);
  ring(rubber, 0.316, 0, 0, 0.229, 0.022);
  nozzlePart("holder", 2.043);
  sleeve(dark, -0.433, 0, 0, 0.155, 0.109, 0.399);
  for (let i = 0; i < 11; i++)
    ring(metal, -0.608 + i * 0.024, 0, 0, 0.155, 0.008);
  sleeve(metal, -0.022, 0, 0, 0.204, 0.106, 0.438);
  sleeve(dark, 0.556, 0, 0, 0.228, 0.109, 0.734);
  for (const x of [0.218, 0.261, 0.357, 0.875])
    ring(metal, x, 0, 0, 0.227, 0.008);
  cyl(metal, 1.367, 0, 0, 0.183, 0.92, "x");
  cyl(dark, 1.837, 0, 0, 0.196, 0.235, "x", 6);
  sleeve(brass, 2.053, 0, 0, 0.102, 0.042, 0.206);
  for (let i = 0; i < 7; i++)
    ring(metal, 1.981 + i * 0.024, 0, 0, 0.102, 0.008);
  sleeve(metal, 1.811, 0.238, 0, 0.097, 0.046, 0.238, "y", 6);
  sleeve(brass, 1.811, 0.41, 0, 0.068, 0.028, 0.128, "y");
  // FU-16 external retention. The fork and bolt lift off the long axis.
  nozzlePart("seat", -4.95);
  sleeve(brass, -1.334, 0, 0, 0.19, 0.093, 0.036);
  mark("clamp", 2.38, 0.67, 0, "detail");
  for (const z of [-0.228, 0.228]) {
    box(dark, 1.15, 0, z, 0.48, 0.18, 0.093, 0.022);
    box(metal, 1.15, 0.34, z, 0.36, 0.71, 0.095, 0.022);
  }
  box(dark, 1.15, 0.62, 0, 0.398, 0.23, 0.545, 0.045);
  sleeve(metal, 1.15, 0.62, 0, 0.141, 0.073, 0.42);
  mark("washer", 3.13, 0.67, 0, "detail");
  sleeve(brass, 1.378, 0.62, 0, 0.152, 0.072, 0.033);
  mark("bolt", 3.98, 0.67, 0, "detail");
  cyl(metal, 1.466, 0.62, 0, 0.14, 0.14, "x", 6);
  cyl(dark, 0.979, 0.62, 0, 0.064, 0.835, "x");
  for (let i = 0; i < 12; i++)
    ring(metal, 0.58 + 0.023 * i, 0.62, 0, 0.063, 0.008);
  finish("injectors", -0.2, 1.583, -0.327);

  mark("rail", 0, 0.153);
  box(metal, -1.35, 1.161, 0.311, 0.837, 0.012, 0.035);
  for (let i = 0; i < 6; i++) {
    const x = -1.75 + i * 0.16;
    cyl(brass, x, 1.18, 0.311, 0.016, 0.02, "y", 6);
    mark("tips", 0, -0.123);
    cyl(dark, x, 1.008, 0.311, 0.011, 0.105);
    mark("bodies");
    cyl(bright, x, 1.102, 0.311, 0.019, 0.123);
    cyl(brass, x, 1.127, 0.311, 0.031, 0.046, "y", 6);
    mark("rail", 0, 0.153);
  }
  finish("glow", -0.1, 1.32, 1.62);

  // Sedimenter, primer and drain, FU-2 and FU-4.
  const fx = -0.942,
    fz = 0.65;
  mark("can");
  cyl(0xe3e3d7, fx, 0.964, fz, 0.097, 0.235);
  for (const y of [0.865, 0.879, 1.07])
    ring(dark, fx, y, fz, 0.096, 0.005, "y");
  cyl(0x295849, fx, 0.994, fz, 0.098, 0.03);
  mark("gasket", 0, 0.056);
  ring(rubber, fx, 1.082, fz, 0.082, 0.006, "y");
  mark("head", 0, 0.122);
  cyl(dark, fx, 1.102, fz, 0.11, 0.063);
  mark("support", -0.062, 0.144, -0.169);
  box(metal, fx, 1.111, fz - 0.096, 0.197, 0.089, 0.034, 0.009);
  for (const s of sides)
    ring(dark, fx + 0.069 * s, 1.114, fz - 0.117, 0.013, 0.004, "z");
  mark("head", 0, 0.122);
  for (const s of sides) {
    cyl(metal, fx + s * 0.123, 1.106, fz, 0.018, 0.079, "x");
    cyl(brass, fx + s * 0.15, 1.106, fz, 0.021, 0.01, "x");
  }
  mark("primer", 0, 0.233);
  cyl(metal, fx, 1.14, fz, 0.063, 0.029);
  cyl(trim, fx, 1.166, fz, 0.058, 0.039);
  for (const y of [1.153, 1.162, 1.171, 1.18])
    ring(dark, fx, y, fz, 0.057, 0.005, "y");
  cyl(dark, fx, 1.198, fz, 0.066, 0.025);
  mark("ring", 0, -0.057);
  ring(rubber, fx, 0.841, fz, 0.045, 0.005, "y");
  mark("switch", 0, -0.155);
  cyl(dark, fx, 0.817, fz, 0.053, 0.045, "y", 8);
  cyl(bright, fx, 0.852, fz, 0.034, 0.066);
  pipe(
    trim,
    0.006,
    [fx + 0.042, 0.82, fz],
    [fx + 0.126, 0.847, fz],
    [fx + 0.132, 0.906, fz],
  );
  mark("connector", 0.105, -0.123);
  box(brass, fx + 0.132, 0.916, fz, 0.022, 0.04, 0.023, 0.005);
  mark("drainRing", 0, -0.213);
  ring(rubber, fx, 0.796, fz, 0.021, 0.004, "y");
  mark("drain", 0, -0.284);
  cyl(brass, fx, 0.772, fz, 0.018, 0.053);
  box(dark, fx, 0.781, fz, 0.084, 0.015, 0.021, 0.003);
  // The electrical pair is shown beside the filter in the isolated view.
  mark("heater", -0.202, 0.12);
  sleeve(brass, fx - 0.105, 1.101, fz + 0.04, 0.034, 0.014, 0.099, "x", 6);
  for (let j = 0; j < 5; j++)
    ring(metal, fx - 0.11 + 0.011 * j, 1.101, fz + 0.04, 0.029, 0.004);
  mark("vacuum", -0.365, 0.12);
  cyl(dark, fx - 0.19, 1.101, fz + 0.04, 0.052, 0.067, "x");
  cyl(brass, fx - 0.249, 1.101, fz + 0.04, 0.014, 0.052, "x");
  cyl(bright, fx - 0.194, 1.155, fz + 0.04, 0.015, 0.04);
  mark("relay", 0.18, 0.15, 0, "detail");
  box(trim, fx + 0.216, 1.109, fz, 0.093, 0.091, 0.094, 0.009);
  box(dark, fx + 0.216, 1.07, fz, 0.098, 0.018, 0.098, 0.004);
  for (const a of sides)
    for (const b of sides)
      box(
        brass,
        fx + 0.216 + a * 0.026,
        1.045,
        fz + b * 0.026,
        0.014,
        0.038,
        0.005,
      );
  mark("fuses", 0.184, 0.258, 0, "detail");
  for (const k of sides) {
    box(
      k === 1 ? orange : 0x4789ac,
      fx + 0.216 + k * 0.035,
      1.18,
      fz,
      0.049,
      0.043,
      0.019,
      0.004,
    );
    for (const h of sides)
      box(
        metal,
        fx + 0.216 + k * 0.035 + h * 0.015,
        1.148,
        fz,
        0.011,
        0.023,
        0.005,
      );
  }
  finish("filter", 0.33, 0.75, 1.02);

  mark("shell");
  box(dark, 1.914, 0.529, 0, 0.643, 0.331, 1.06, 0.074);
  box(trim, 1.914, 0.531, 0, 0.673, 0.019, 1.088, 0.009);
  mark("straps", 0, -0.371);
  for (const z of [-0.34, 0.34])
    pipe(
      metal,
      0.024,
      [1.57, 0.636, z],
      [1.629, 0.356, z],
      [1.913, 0.343, z],
      [2.199, 0.356, z],
      [2.263, 0.634, z],
    );
  mark("pickup", 0, 0.341);
  cyl(metal, 1.915, 0.692, 0, 0.099, 0.029);
  for (const s of sides)
    pipe(
      brass,
      0.013,
      [1.921, 0.467, s * 0.035],
      [1.921, 0.726, s * 0.035],
      [1.794, 0.754, s * 0.035],
    );
  mark("screen", -0.37, 0.117, 0.257);
  box(brass, 1.885, 0.448, 0.035, 0.177, 0.038, 0.076, 0.015);
  for (let i = -4; i < 5; i++)
    box(trim, 1.885 + 0.016 * i, 0.468, 0.035, 0.006, 0.003, 0.061, 0.001);
  cyl(metal, 1.921, 0.473, 0.035, 0.021, 0.027);
  mark("filler", 0.278, 0.118, -0.304);
  pipe(trim, 0.04, [2, 0.591, 0], [2, 0.81, -0.592], [2, 1.027, -0.865]);
  cyl(metal, 2, 1.027, -0.884, 0.059, 0.046, "z");
  mark("cap", 0.278, 0.118, -0.54);
  cyl(trim, 2, 1.027, -0.927, 0.067, 0.046, "z", 20);
  box(dark, 2, 1.027, -0.954, 0.098, 0.025, 0.026, 0.005);
  mark("breather", -0.31, 0.53, -0.236);
  pipe(
    metal,
    0.014,
    [1.77, 0.708, -0.219],
    [1.77, 0.784, -0.222],
    [1.85, 0.891, -0.554],
    [2, 0.996, -0.828],
  );
  mark("valve", -0.31, 0.235, -0.236);
  cyl(brass, 1.77, 0.698, -0.219, 0.034, 0.076);
  ring(trim, 1.77, 0.699, -0.219, 0.042, 0.009, "y");
  function floatUnit(x: number, y: number, z: number, scale: number) {
    cyl(metal, x, y, z, 0.081, 0.024);
    for (let j = 0; j < 6; j++)
      cyl(
        brass,
        x + 0.067 * Math.cos(alpha(j, 6)),
        y + 0.015,
        z + 0.067 * Math.sin(alpha(j, 6)),
        0.007,
        0.016,
        "y",
        6,
      );
    box(trim, x, y + 0.027, z, 0.052, 0.033, 0.036, 0.006);
    box(dark, x, y - 0.075 * scale, z, 0.043, 0.149 * scale, 0.046, 0.005);
    pipe(
      metal,
      0.006,
      [x, y - 0.121 * scale, z],
      [x + 0.086, y - 0.179 * scale, z],
      [x + 0.186, y - 0.22 * scale, z],
    );
    cyl(bright, x + 0.187, y - 0.22 * scale, z, 0.036, 0.105, "z");
  }
  mark("sender", 0.12, 0.64, 0.254);
  floatUnit(1.835, 0.701, 0.285, 1);
  mark("flange", 0.12, 0.223, 0.254);
  sleeve(rubber, 1.835, 0.69, 0.285, 0.082, 0.056, 0.009, "y");
  mark("plug", 0.286, -0.431, 0.32);
  cyl(brass, 2.079, 0.342, 0.145, 0.036, 0.046, "y", 6);
  cyl(dark, 2.079, 0.375, 0.145, 0.023, 0.03);
  mark("seal", 0.286, -0.276, 0.32);
  sleeve(brass, 2.079, 0.363, 0.145, 0.034, 0.024, 0.008, "y");
  mark("guard", 0, -0.673);
  box(metal, 1.914, 0.315, 0, 0.704, 0.041, 1.114, 0.019);
  for (let i = -2; i < 3; i++)
    box(dark, 1.914, 0.292, i * 0.174, 0.56, 0.023, 0.058, 0.008);
  for (const z of sides)
    box(dark, 1.914, 0.365, z * 0.547, 0.699, 0.134, 0.027, 0.01);
  mark("pads", 0, 0.186);
  for (const z of sides)
    box(rubber, 1.914, 0.698, z * 0.445, 0.44, 0.033, 0.053, 0.01);
  // Auxiliary diagram, BO-97. Position is indicative only.
  mark("sub", -1.014, 0, 0);
  box(dark, 0.824, 0.542, 0, 0.72, 0.208, 0.785, 0.056);
  box(metal, 0.824, 0.524, 0, 0.748, 0.015, 0.811, 0.007);
  for (let i = -2; i < 3; i++)
    box(trim, 0.77, 0.642, 0.12 * i, 0.325, 0.016, 0.033, 0.006);
  mark("subBands", -1.014, -0.423);
  for (const z of sides)
    pipe(
      metal,
      0.018,
      [0.419, 0.621, 0.27 * z],
      [0.535, 0.43, 0.27 * z],
      [1.123, 0.43, 0.27 * z],
      [1.218, 0.621, 0.27 * z],
    );
  mark("subSender", -1.014, 0.59, 0.195);
  floatUnit(0.853, 0.656, 0.17, 0.67);
  mark("subTube", -1.155, 0.403, -0.13);
  cyl(brass, 0.853, 0.656, -0.108, 0.056, 0.02);
  pipe(
    metal,
    0.013,
    [0.853, 0.477, -0.108],
    [0.853, 0.709, -0.108],
    [0.709, 0.756, -0.108],
  );
  mark("subHose", -0.639, 0.129, -0.387);
  pipe(
    trim,
    0.034,
    [0.941, 0.586, -0.34],
    [1.108, 0.694, -0.539],
    [1.8, 0.916, -0.743],
    [2, 0.979, -0.81],
  );
  mark("subPlug", -1.136, -0.39, 0.075);
  cyl(brass, 0.936, 0.425, 0.091, 0.035, 0.03, "y", 6);
  ring(trim, 0.936, 0.441, 0.091, 0.027, 0.008, "y");
  finish("tank", 0.901, 0.33, 0);

  // Low pressure feed (green), return (copper) and flexible joins.
  const supply = 0x377d72,
    spill = 0xb5703a;
  mark("main", 0, -0.09, 0.198);
  pipe(
    supply,
    0.019,
    [1.794, 0.754, 0.035],
    [1.44, 0.657, 0.29],
    [0.63, 0.624, 0.52],
    [-0.37, 0.641, 0.52],
    [-0.583, 0.838, 0.584],
  );
  mark("inlet", 0.108, 0.198, 0.198);
  pipe(
    trim,
    0.022,
    [-0.583, 0.838, 0.584],
    [-0.561, 1.046, 0.621],
    [fx + 0.15, 1.106, fz],
  );
  mark("clips", 0, 0.386, 0.198);
  for (const sign of sides)
    for (const dx of [0.154, 0.166])
      ring(metal, fx + sign * dx, 1.106, fz, 0.024, 0.005);
  mark("clean", -0.142, 0.198, 0.198);
  pipe(
    supply,
    0.022,
    [fx - 0.15, 1.106, fz],
    [-1.3, 1.112, 0.635],
    [-1.514, 1.091, 0.52],
    [-1.57, 1.024, 0.448],
  );
  mark("union", -0.38, 0.26, 0.198);
  sleeve(brass, -1.57, 1.023, 0.448, 0.041, 0.019, 0.067, "y", 6);
  mark("overflow", -0.379, -0.128, -0.175);
  sleeve(metal, -1.439, 1.004, 0.39, 0.043, 0.017, 0.069, "y", 6);
  sleeve(brass, -1.439, 1.034, 0.39, 0.026, 0.009, 0.023, "y");
  mark("bypass", -0.19, -0.19, -0.17);
  pipe(
    spill,
    0.018,
    [-1.439, 1.033, 0.39],
    [-1.28, 1.056, 0.381],
    [-0.837, 0.892, 0.303],
    [-0.6, 0.787, 0.282],
  );
  mark("return", 0, -0.356, -0.192);
  pipe(
    spill,
    0.018,
    [-0.6, 0.787, 0.282],
    [-0.388, 0.632, 0.329],
    [0.587, 0.568, 0.369],
    [1.452, 0.576, 0.202],
    [1.794, 0.754, -0.035],
  );
  finish("lines", 0.17, -0.659, 1.06);
  // Six rigid routes. Endpoint positions are schematic, not a port assignment.
  for (let j = 0; j < 6; j++) {
    const x = -1.75 + j * 0.16,
      py = 0.807 + j * 0.022,
      pz = 0.41 + j * 0.017;
    mark("line" + (j + 1), (j - 2.5) * 0.181, 0.035 * j, 0.104 * j);
    pipe(
      j % 2 ? 0x74929a : 0x4a7378,
      0.012,
      [-1.301, py, pz],
      [-1.172 + 0.046 * j, py + 0.072, pz],
      [x + 0.121, 1.359 + j * 0.025, 0.249],
      [x, 1.448 + j * 0.025, -0.156],
      [x, 1.302, -0.214],
    );
    mark("unions", 0.07, 0.43, -0.058);
    sleeve(brass, x, 1.304, -0.214, 0.027, 0.013, 0.056, "y", 6);
    sleeve(brass, -1.3, py, pz, 0.014, 0.009, 0.039, "x", 6);
    mark("leakage", 0, -0.172, -0.31);
    sleeve(spill, x, 1.249, -0.15, 0.031, 0.016, 0.029, "z");
    if (j < 5) cyl(spill, x + 0.08, 1.249, -0.15, 0.011, 0.116, "x");
    mark("bolts", 0, -0.505, -0.475);
    sleeve(metal, x, 1.249, -0.114, 0.029, 0.009, 0.027, "z", 6);
    sleeve(dark, x, 1.249, -0.166, 0.014, 0.008, 0.079, "z");
    for (const side of sides) {
      mark("washers", 0, side > 0 ? -0.325 : -0.052, side > 0 ? -0.389 : -0.21);
      sleeve(brass, x, 1.249, -0.15 + side * 0.019, 0.028, 0.016, 0.006, "z");
    }
  }
  mark("tail", 0.397, -0.326, -0.16);
  pipe(
    rubber,
    0.016,
    [-0.928, 1.249, -0.15],
    [-0.776, 1.21, -0.145],
    [-0.624, 1.047, 0.16],
    [-0.6, 0.787, 0.282],
  );
  finish("pipes", 0.36, 1.024, 0.468);

  // Common-shaft turbo. Scrolls are stylised, with the two fluids routed separately.
  for (const s of sides) {
    const x = -1.36 + s * 0.153,
      y = 0.99,
      z = -0.527,
      c = s < 0 ? metal : 0x835841;
    mark(s < 0 ? "compressor" : "turbine", s * 0.406);
    ring(c, x, y, z, 0.126, 0.056);
    sleeve(c, x + s * 0.048, y, z, 0.13, 0.069, 0.076);
    sleeve(c, x + s * 0.129, y, z, 0.087, 0.068, 0.095);
    ring(bright, x + s * 0.174, y, z, 0.085, 0.006);
    pipe(
      c,
      0.051,
      [x, y + 0.075, z - 0.091],
      [x, y + 0.139, z - 0.018],
      [x, y + 0.147, z + 0.169],
    );
    for (let i = 0; i < 8; i++)
      cyl(
        dark,
        x + s * 0.089,
        y + 0.106 * Math.cos(alpha(i, 8)),
        z + 0.106 * Math.sin(alpha(i, 8)),
        0.011,
        0.011,
        "x",
        6,
      );
    mark("rotor");
    cyl(dark, x, y, z, 0.097, 0.014, "x");
    for (let i = 0; i < 11; i++) {
      const t = alpha(i, 11);
      const blade = new T.BoxGeometry(0.057, 0.082, 0.007)
        .rotateY(0.39 * s)
        .rotateX(t);
      add(
        blade,
        bright,
        x + s * 0.03,
        y + 0.057 * Math.cos(t),
        z + 0.057 * Math.sin(t),
      );
    }
  }
  cyl(brass, -1.36, 0.99, -0.527, 0.023, 0.506, "x");
  mark("centre", 0, 0, -0.351);
  sleeve(dark, -1.36, 0.99, -0.527, 0.089, 0.028, 0.2);
  for (const s of sides)
    ring(metal, -1.36 + s * 0.089, 0.99, -0.527, 0.094, 0.012);
  mark("intake", -0.392, 0.308);
  pipe(
    dark,
    0.052,
    [-1.513, 1.137, -0.358],
    [-1.57, 1.264, -0.317],
    [-1.826, 1.284, -0.285],
    [-1.852, 1.202, -0.19],
  );
  mark("water", 0, 0.322, -0.236);
  pipe(
    metal,
    0.015,
    [-1.36, 1.054, -0.527],
    [-1.36, 1.155, -0.546],
    [-1.134, 1.231, -0.57],
  );
  mark("oil", 0, -0.275, -0.204);
  pipe(
    brass,
    0.02,
    [-1.36, 0.908, -0.527],
    [-1.36, 0.734, -0.527],
    [-1.283, 0.639, -0.312],
  );
  finish("turbo", -0.11, 0.81, -0.941);
  mark("down", -0.59, 0.18);
  pipe(
    dark,
    0.045,
    [-1.047, 0.99, -0.527],
    [-0.933, 0.932, -0.521],
    [-0.792, 0.353, -0.419],
    [0.176, 0.381, -0.398],
  );
  mark("silencer");
  cyl(metal, 0.474, 0.381, -0.398, 0.138, 0.638, "x");
  for (const x of [0.175, 0.766]) ring(dark, x, 0.381, -0.398, 0.138, 0.009);
  mark("tail", 0.59, -0.06);
  pipe(
    dark,
    0.045,
    [0.784, 0.381, -0.398],
    [1.41, 0.696, -0.41],
    [1.976, 0.387, -0.644],
    [2.51, 0.362, -0.65],
  );
  sleeve(metal, 2.55, 0.362, -0.65, 0.052, 0.044, 0.096);
  finish("exhaust", 0.15, -0.224, -1.29);
  mark("case");
  box(trim, -1.824, 0.91, 0.663, 0.372, 0.282, 0.276, 0.017);
  for (let i = 0; i < 6; i++)
    box(dark, -1.977 + i * 0.061, 0.897, 0.804, 0.045, 0.201, 0.009);
  mark("lid", 0, 0.13);
  box(metal, -1.824, 1.06, 0.663, 0.376, 0.036, 0.279, 0.009);
  for (let i = 0; i < 6; i++)
    cyl(trim, -1.975 + i * 0.061, 1.08, 0.68, 0.021, 0.015);
  mark("posts", 0, 0.211);
  for (const s of sides)
    cyl(s > 0 ? red : trim, -1.824 + s * 0.123, 1.101, 0.746, 0.029, 0.056);
  mark("clamp", 0, 0.358);
  box(dark, -1.824, 1.105, 0.663, 0.036, 0.029, 0.32, 0.006);
  for (const s of sides)
    cyl(metal, -1.824, 0.94, 0.663 + s * 0.16, 0.008, 0.366);
  finish("battery", -1.09, 0.69, 1.042);

  // Offset armature and clutch axes, RM172E ST-15.
  const sy = 0.727,
    sz = 0.34;
  mark("field");
  sleeve(metal, -0.933, sy, sz, 0.089, 0.073, 0.252);
  for (const x of [-1.052, -0.819]) ring(dark, x, sy, sz, 0.088, 0.005);
  mark("armature", -0.316);
  cyl(dark, -0.922, sy, sz, 0.015, 0.382, "x");
  cyl(metal, -0.936, sy, sz, 0.063, 0.166, "x");
  for (let i = 0; i < 24; i++) {
    const t = alpha(i, 24);
    cyl(
      brass,
      -0.936,
      sy + 0.062 * Math.cos(t),
      sz + 0.062 * Math.sin(t),
      0.005,
      0.173,
      "x",
    );
  }
  cyl(brass, -1.039, sy, sz, 0.035, 0.042, "x");
  mark("brushes", -0.585);
  sleeve(trim, -1.065, sy, sz, 0.086, 0.041, 0.026);
  cyl(dark, -1.087, sy, sz, 0.088, 0.023, "x");
  for (const s of sides)
    box(brass, -1.065, sy + 0.054 * s, sz, 0.031, 0.03, 0.031);
  mark("idler", 0.115);
  gear(-0.785, sy + 0.045, sz, 0.032, 14);
  mark("switch", -0.064, 0.226);
  cyl(dark, -0.964, sy + 0.139, sz, 0.059, 0.205, "x");
  cyl(brass, -1.079, sy + 0.163, sz, 0.014, 0.041, "x");
  cyl(metal, -0.844, sy + 0.139, sz, 0.021, 0.064, "x");
  coil(bright, -0.8, sy + 0.139, sz, 0.025, 0.049, 0.004, 7);
  mark("clutch", 0.209, 0.127);
  cyl(dark, -0.781, sy + 0.139, sz, 0.048, 0.127, "x");
  cyl(metal, -0.788, sy + 0.139, sz, 0.018, 0.247, "x");
  gear(-0.799, sy + 0.139, sz, 0.051, 22);
  mark("pinion", 0.401, 0.127);
  box(metal, -0.714, sy + 0.064, sz, 0.047, 0.265, 0.165, 0.023);
  sleeve(dark, -0.686, sy + 0.139, sz, 0.05, 0.025, 0.056);
  gear(-0.643, sy + 0.139, sz, 0.033, 10);
  finish("starter", 0.251, 0.08, 1.63);

  function gear(x: number, y: number, z: number, r: number, n: number) {
    cyl(dark, x, y, z, r, 0.037, "x");
    for (let i = 0; i < n; i++) {
      const a = alpha(i, n);
      add(
        new T.BoxGeometry(0.034, r * 0.22, (Math.PI * r) / n).rotateX(a),
        metal,
        x,
        y + r * Math.cos(a),
        z + r * Math.sin(a),
      );
    }
  }
  const ay = 0.818,
    az = -0.339;
  mark("pulley", -0.257);
  cyl(dark, -1.91, ay, az, 0.065, 0.062, "x");
  for (const x of [-1.942, -1.919, -1.894])
    ring(metal, x, ay, az, 0.067, 0.006);
  cyl(brass, -1.954, ay, az, 0.021, 0.023, "x", 6);
  mark("frame", -0.115);
  sleeve(metal, -1.819, ay, az, 0.124, 0.098, 0.102);
  for (let i = 0; i < 20; i++) {
    const t = alpha(i, 20);
    cyl(
      brass,
      -1.817,
      ay + 0.099 * Math.cos(t),
      az + 0.099 * Math.sin(t),
      0.011,
      0.091,
      "x",
    );
    cyl(
      dark,
      -1.82,
      ay + 0.124 * Math.cos(t),
      az + 0.124 * Math.sin(t),
      0.006,
      0.079,
      "x",
    );
  }
  mark("rotor", 0.088);
  cyl(dark, -1.812, ay, az, 0.019, 0.291, "x");
  cyl(brass, -1.806, ay, az, 0.067, 0.105, "x");
  gear(-1.806, ay, az, 0.071, 12);
  mark("rectifier", 0.253);
  sleeve(dark, -1.727, ay, az, 0.119, 0.041, 0.065);
  for (let i = 0; i < 6; i++) {
    const t = alpha(i, 6);
    cyl(
      brass,
      -1.69,
      ay + 0.077 * Math.cos(t),
      az + 0.077 * Math.sin(t),
      0.016,
      0.03,
      "x",
    );
  }
  mark("regulator", 0.372);
  box(trim, -1.681, ay + 0.049, az, 0.028, 0.099, 0.056, 0.006);
  cyl(brass, -1.66, ay + 0.073, az, 0.012, 0.042, "x");
  mark("cover", 0.49);
  cyl(metal, -1.64, ay, az, 0.121, 0.044, "x");
  for (let i = 0; i < 14; i++) {
    const t = alpha(i, 14);
    add(
      new T.BoxGeometry(0.005, 0.054, 0.012).rotateX(t),
      trim,
      -1.618,
      ay + 0.076 * Math.cos(t),
      az + 0.076 * Math.sin(t),
    );
  }
  finish("alternator", -0.835, 0.179, -1.57);

  mark("core");
  box(trim, -2.137, 0.91, 0, 0.099, 0.486, 1.134, 0.02);
  for (const s of sides)
    for (let i = 0; i < 56; i++)
      box(
        metal,
        -2.137 + s * 0.052,
        0.908,
        (i - 27.5) * 0.0198,
        0.012,
        0.465,
        0.006,
      );
  mark("tanks", 0, 0.128);
  box(dark, -2.137, 1.191, 0, 0.134, 0.082, 1.146, 0.018);
  cyl(brass, -2.137, 1.241, 0.353, 0.048, 0.028);
  mark("tanks", 0, -0.128);
  box(dark, -2.137, 0.639, 0, 0.134, 0.072, 1.146, 0.018);
  mark("fan", 0.516);
  for (let i = 0; i < 8; i++) {
    const t = alpha(i, 8);
    const blade = new RoundedBoxGeometry(0.016, 0.211, 0.062, 1, 0.007)
      .rotateY(0.49)
      .rotateX(t);
    add(
      blade,
      bright,
      -2.049,
      0.903 + Math.cos(t) * 0.129,
      Math.sin(t) * 0.129,
    );
  }
  cyl(dark, -2.049, 0.903, 0, 0.063, 0.033, "x");
  mark("hub", 0.866);
  cyl(metal, -2.012, 0.903, 0, 0.074, 0.049, "x");
  for (let i = 0; i < 16; i++) {
    const t = alpha(i, 16);
    cyl(
      dark,
      -2.012,
      0.903 + 0.074 * Math.cos(t),
      0.074 * Math.sin(t),
      0.005,
      0.046,
      "x",
    );
  }
  mark("water", 1.18);
  cyl(dark, -1.958, 0.903, 0, 0.089, 0.066, "x");
  cyl(metal, -1.89, 0.903, 0, 0.028, 0.086, "x");
  gear(-1.859, 0.903, 0, 0.071, 10);
  mark("thermostat", 1.2, 0.269, 0.178);
  cyl(brass, -1.944, 1.05, 0.242, 0.052, 0.012, "x");
  coil(metal, -1.89, 1.05, 0.242, 0.03, 0.089, 0.005, 6);
  cyl(brass, -1.89, 1.05, 0.242, 0.015, 0.101, "x");
  finish("radiator", -0.846, 0.607, -0.52);
  mark("bell", -0.302);
  const bell = new T.CylinderGeometry(0.169, 0.258, 0.338, 56, 1, true);
  add(bell.rotateZ(-Math.PI / 2), dark, -0.698, 0.66, 0);
  for (let i = 0; i < 12; i++) {
    const a = alpha(i, 12);
    cyl(
      metal,
      -0.868,
      0.66 + 0.25 * Math.cos(a),
      0.25 * Math.sin(a),
      0.012,
      0.045,
      "x",
      6,
    );
  }
  mark("case");
  cyl(metal, -0.122, 0.604, 0, 0.179, 0.843, "x");
  for (let i = 0; i < 9; i++)
    cyl(dark, -0.49 + i * 0.085, 0.605, 0, 0.19, 0.019, "x");
  mark("transfer", 0.416);
  box(trim, 0.412, 0.555, 0.054, 0.331, 0.39, 0.467, 0.04);
  for (const s of sides)
    cyl(metal, 0.412 + s * 0.179, 0.515, 0.08, 0.096, 0.065, "x");
  finish("gearbox", 0.352, 0.496, 0.303);
  return assemblies;
}
