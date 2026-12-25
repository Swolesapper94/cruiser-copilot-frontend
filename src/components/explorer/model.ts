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
export function makeTruck() {
  const assemblies = new Map<
    Part,
    {
      mesh: T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>;
      offset: T.Vector3;
      center: T.Vector3;
      size: number;
    }
  >();
  let pieces: T.BufferGeometry[] = [];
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
    n = 24,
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
        points.length * 5,
        r,
        8,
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
    const g = mergeGeometries(pieces);
    // Separate schematic elements around the assembly centre without distorting them.
    g.computeBoundingBox();
    const origin = g.boundingBox!.getCenter(new T.Vector3());
    const deltas = new Float32Array(g.attributes.position.count * 3);
    let index = 0;
    for (const piece of pieces) {
      piece.computeBoundingBox();
      const shift = piece
        .boundingBox!.getCenter(new T.Vector3())
        .sub(origin)
        .multiplyScalar(0.8);
      for (let i = 0; i < piece.attributes.position.count; i++) {
        shift.toArray(deltas, index);
        index += 3;
      }
    }
    g.morphTargetsRelative = true;
    g.morphAttributes.position = [new T.BufferAttribute(deltas, 3)];
    pieces.forEach((p) => p.dispose());
    pieces = [];
    g.computeBoundingBox();
    const bounds = g.boundingBox!;
    const mesh = new T.Mesh(
      g,
      new T.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.62,
        metalness: 0.16,
      }),
    );
    mesh.name = id;
    assemblies.set(id, {
      mesh,
      offset: new T.Vector3(...offset),
      center: bounds.getCenter(new T.Vector3()),
      size: Math.max(...bounds.getSize(new T.Vector3()).toArray()),
    });
  }
  const sides = [-1, 1],
    wheels = [-1.43, 1.43];
  const alpha = (i: number, n: number) => (i * Math.PI * 2) / n;
  // Body panels with open wheel arches and a raked windscreen.
  box(paint, 0.72, 1.02, 0, 3.16, 0.53, 1.79, 0.09);
  box(paint, 0.95, 1.895, 0, 2.86, 0.115, 1.71, 0.055);
  box(glass, -0.651, 1.568, 0, 0.055, 0.69, 1.65, 0.025, -0.59);
  box(paint, 2.265, 1.56, 0, 0.16, 0.64, 1.78, 0.06);
  box(glass, 2.352, 1.57, 0, 0.018, 0.49, 1.53);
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
    for (const x of [0.12, 1.02])
      box(trim, x, 1.16, s * 0.96, 0.177, 0.044, 0.034, 0.015);
    for (const x of [-2.115, 0, 2.083])
      box(trim, x, 0.719, s * 0.96, x === 0 ? 1.935 : 0.42, 0.106, 0.045, 0.01);
    box(bright, 0, 0.76, s * 0.984, 1.913, 0.012, 0.012);
    box(metal, 0.007, 0.489, s * 0.986, 1.825, 0.056, 0.18, 0.019);
    box(trim, -0.742, 1.347, s * 0.982, 0.079, 0.069, 0.216);
    box(trim, -0.729, 1.41, s * 1.101, 0.132, 0.162, 0.222, 0.038);
    box(metal, -0.661, 1.41, s * 1.101, 0.009, 0.12, 0.17);
    box(red, 2.302, 1.025, s * 0.842, 0.135, 0.403, 0.185, 0.027);
    box(orange, 2.305, 1.142, s * 0.842, 0.14, 0.098, 0.191);
    box(bright, 2.305, 1.045, s * 0.842, 0.14, 0.058, 0.191);
  }
  finish("cabin", 0.26, 1.78, 0);
  box(paint, -1.617, 1.266, 0, 1.445, 0.115, 1.75, 0.052, 0.054);
  for (const s of sides)
    box(paint, -1.616, 1.32, s * 0.665, 1.237, 0.02, 0.054, 0.01, 0.054);
  finish("bonnet", -0.65, 2.44, 0);
  box(trim, -2.304, 0.964, 0, 0.146, 0.49, 1.84, 0.049);
  for (let i = 0; i < 6; i++)
    box(metal, -2.388, 0.84 + i * 0.061, 0, 0.04, 0.02, 0.959);
  for (const s of sides) {
    box(bright, -2.39, 1.004, s * 0.663, 0.065, 0.261, 0.336, 0.024);
    for (let i = 0; i < 6; i++)
      box(metal, -2.425, 1.002, s * (0.546 + i * 0.046), 0.005, 0.22, 0.009);
    box(orange, -2.361, 1.003, s * 0.883, 0.128, 0.26, 0.088, 0.018);
    box(bright, -2.421, 0.65, s * 0.635, 0.027, 0.091, 0.232, 0.01);
  }
  box(trim, -2.387, 0.658, 0, 0.242, 0.227, 1.966, 0.051);
  box(metal, -2.511, 0.649, 0, 0.024, 0.137, 0.421);
  box(trim, -2.42, 1.003, 0, 0.083, 0.126, 0.353, 0.026);
  add(new T.TorusGeometry(0.056, 0.01, 6, 26), bright, -2.466, 1, 0, [
    0,
    Math.PI / 2,
    0,
  ]);
  finish("grille", -1.25, 0.29, 0);
  for (const s of sides)
    box(dark, 0, 0.525, s * 0.514, 4.53, 0.158, 0.11, 0.021);
  for (const x of [-2.12, -0.69, 0.39, 1.01, 2.126])
    box(trim, x, 0.528, 0, 0.103, 0.112, 1.091);
  for (const x of wheels)
    for (const s of sides) {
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
    }
  finish("chassis", 0, -0.18, 0);
  for (const x of wheels) {
    cyl(trim, x, 0.409, 0, 0.077, 1.885, "z");
    cyl(dark, x, 0.407, 0.08, 0.18, 0.282, "x");
    cyl(metal, x, 0.407, 0.08, 0.185, 0.052, "x");
  }
  cyl(dark, 0, 0.422, 0.08, 0.054, 2.86, "x");
  finish("axles", 0, -0.58, 0);
  for (const x of wheels)
    for (const s of sides) {
      cyl(rubber, x, 0.423, s * 0.897, 0.416, 0.284, "z", 48);
      for (let i = 0; i < 42; i++) {
        const t = alpha(i, 42);
        box(
          trim,
          x + 0.407 * Math.cos(t),
          0.423 + 0.407 * Math.sin(t),
          s * 0.897,
          0.043,
          0.044,
          0.298,
          0,
          t,
        );
      }
      cyl(metal, x, 0.423, s * 1.045, 0.253, 0.03, "z", 40);
      cyl(trim, x, 0.423, s * 1.063, 0.212, 0.017, "z");
      for (let i = 0; i < 6; i++) {
        const t = alpha(i, 6);
        box(
          metal,
          x + 0.142 * Math.cos(t),
          0.423 + 0.142 * Math.sin(t),
          s * 1.078,
          0.164,
          0.072,
          0.036,
          0,
          t,
        );
        cyl(
          bright,
          x + 0.069 * Math.cos(t),
          0.423 + 0.069 * Math.sin(t),
          s * 1.116,
          0.014,
          0.022,
          "z",
          8,
        );
      }
      cyl(dark, x, 0.423, s * 1.091, 0.095, 0.046, "z");
      cyl(metal, x, 0.423, s * 1.12, 0.043, 0.021, "z");
    }
  finish("wheels", 0, -0.44, 0);
  box(dark, -1.35, 0.826, 0, 0.972, 0.478, 0.521, 0.044);
  box(metal, -1.35, 1.066, 0, 1.023, 0.119, 0.553, 0.026);
  box(trim, -1.35, 1.168, 0, 0.992, 0.12, 0.405, 0.043);
  box(dark, -1.35, 0.556, 0, 0.846, 0.153, 0.45, 0.038);
  for (let i = 0; i < 6; i++) {
    box(metal, -1.754 + i * 0.16, 1.231, 0, 0.05, 0.013, 0.33);
    cyl(trim, -1.752 + i * 0.16, 0.839, 0.261, 0.05, 0.034, "z");
  }
  for (const x of [-1.894, -1.942]) cyl(trim, x, 0.801, 0, 0.194, 0.041, "x");
  cyl(metal, -1.975, 0.801, 0, 0.073, 0.054, "x");
  finish("engine", -0.12, 0.65, 0);
  cyl(dark, -1.57, 0.865, 0.394, 0.114, 0.442, "x");
  for (let i = 0; i < 6; i++) {
    const x = -1.72 + i * 0.061;
    cyl(0xc19752, x, 0.985, 0.395, 0.022, 0.095);
    pipe(
      metal,
      0.009,
      [x, 1, 0.395],
      [x, 1.18, 0.381],
      [-1.76 + i * 0.16, 1.19, 0.25],
    );
  }
  cyl(trim, -1.829, 0.865, 0.394, 0.108, 0.09, "x");
  cyl(metal, -1.89, 0.865, 0.394, 0.139, 0.049, "x");
  cyl(dark, -1.927, 0.865, 0.394, 0.077, 0.062, "x");
  cyl(bright, -1.964, 0.865, 0.394, 0.031, 0.018, "x", 6);
  for (let i = 0; i < 18; i++) {
    const a = alpha(i, 18);
    const tooth = new T.BoxGeometry(0.048, 0.022, 0.023);
    tooth.rotateX(a);
    add(tooth, dark, -1.89, 0.865 + 0.143 * Math.cos(a), 0.394 + 0.143 * Math.sin(a));
  }
  box(metal, -1.541, 0.94, 0.394, 0.381, 0.076, 0.186, 0.015);
  for (const x of [-1.73, -1.653, -1.576, -1.499, -1.422]) {
    cyl(metal, x, 0.866, 0.394, 0.119, 0.014, "x");
    cyl(0xd3aa62, x, 0.865, 0.517, 0.015, 0.038, "z", 6);
  }
  box(metal, -1.308, 0.89, 0.394, 0.124, 0.184, 0.193, 0.02);
  cyl(trim, -1.31, 1.009, 0.394, 0.057, 0.075);
  cyl(0xc19752, -1.31, 1.077, 0.394, 0.025, 0.065);
  finish("pump", -0.45, 0.7, 1.22);
  for (let i = 0; i < 6; i++) {
    const x = -1.75 + i * 0.16;
    cyl(bright, x, 1.059, 0.311, 0.019, 0.16);
    cyl(0xcb9049, x, 1.127, 0.311, 0.031, 0.046, "y", 6);
  }
  box(metal, -1.35, 1.161, 0.311, 0.837, 0.012, 0.035);
  finish("glow", -0.1, 1.32, 1.62);
  cyl(bright, -0.942, 0.964, 0.65, 0.097, 0.235);
  cyl(dark, -0.942, 1.102, 0.65, 0.11, 0.063);
  cyl(trim, -0.942, 1.163, 0.65, 0.069, 0.058);
  finish("filter", 0.33, 0.75, 1.02);
  box(dark, 1.914, 0.529, 0, 0.643, 0.331, 1.06, 0.074);
  for (const z of [-0.34, 0.34])
    box(metal, 1.914, 0.53, z, 0.664, 0.34, 0.056, 0.044);
  pipe(trim, 0.04, [2, 0.591, 0], [2, 0.81, -0.592], [2, 1.027, -0.865]);
  finish("tank", 0.901, 0.33, 0);
  for (const s of [-0.46, -0.623]) {
    cyl(metal, -1.36, 0.952, s, 0.165, 0.14, "z");
    cyl(trim, -1.36, 0.952, s - 0.081, 0.084, 0.026, "z");
  }
  pipe(
    dark,
    0.056,
    [-1.36, 1.078, -0.451],
    [-1.52, 1.198, -0.454],
    [-1.892, 1.116, -0.47],
  );
  finish("turbo", -0.11, 0.81, -0.941);
  pipe(
    dark,
    0.044,
    [-1.36, 0.94, -0.621],
    [-1.081, 0.37, -0.4],
    [0.71, 0.35, -0.387],
    [1.41, 0.696, -0.41],
    [1.976, 0.387, -0.644],
    [2.51, 0.362, -0.65],
  );
  cyl(metal, 0.474, 0.381, -0.398, 0.138, 0.638, "x");
  finish("exhaust", 0.15, -0.224, -1.29);
  box(trim, -1.824, 0.91, 0.663, 0.372, 0.282, 0.276, 0.017);
  box(metal, -1.824, 1.06, 0.663, 0.376, 0.036, 0.279);
  for (const s of sides)
    cyl(s > 0 ? red : trim, -1.824 + s * 0.123, 1.101, 0.663, 0.029, 0.056);
  box(dark, -1.824, 0.94, 0.663, 0.036, 0.338, 0.299);
  finish("battery", -1.09, 0.69, 1.042);
  cyl(metal, -0.873, 0.727, 0.325, 0.09, 0.338, "x");
  cyl(trim, -0.869, 0.841, 0.324, 0.05, 0.181, "x");
  cyl(0xdabc79, -0.667, 0.729, 0.325, 0.052, 0.085, "x", 10);
  finish("starter", 0.251, 0.08, 1.63);
  box(trim, -2.137, 0.91, 0, 0.099, 0.539, 1.134, 0.02);
  for (let i = 0; i < 26; i++)
    box(metal, -2.194, 0.904, (i - 12.5) * 0.042, 0.016, 0.457, 0.015);
  for (let i = 0; i < 8; i++) {
    const t = alpha(i, 8);
    const blade = new T.BoxGeometry(0.024, 0.212, 0.056);
    blade.rotateX(t);
    add(blade, bright, -2.052, 0.902 + Math.cos(t) * 0.12, Math.sin(t) * 0.12);
  }
  cyl(dark, -2.025, 0.901, 0, 0.074, 0.062, "x");
  finish("radiator", -0.846, 0.607, -0.52);
  cyl(dark, -0.698, 0.66, 0, 0.258, 0.338, "x");
  cyl(metal, -0.122, 0.604, 0, 0.179, 0.843, "x");
  for (let i = 0; i < 9; i++)
    cyl(dark, -0.49 + i * 0.085, 0.605, 0, 0.19, 0.019, "x");
  box(trim, 0.412, 0.555, 0.054, 0.331, 0.39, 0.467, 0.04);
  finish("gearbox", 0.352, 0.496, 0.303);
  return assemblies;
}
