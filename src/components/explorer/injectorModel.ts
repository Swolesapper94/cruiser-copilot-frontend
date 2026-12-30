import rig from "./deliveryRig.json";
import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { applyFinish, finishes, hardware } from "./surfaces";
import type { Track } from "./model";

// Local +X runs from combustion end to leak-off. RM172E FU-16, FU-18–22
// establish order and interfaces. Radii, pitch and travel are illustrative.
type Point = [x: number, radius: number];
type Finish = keyof typeof colours;
const colours = {
  casting: 0xa29f96,
  polished: 0xebe8de,
  steel: 0xa9aeb0,
  oxide: 0x383737,
  brass: 0xcba05f,
  copper: 0xc78048,
  seal: 0x191d1e,
  coating: 0x344245,
  plastic: 0x272d2b,
};
const tau = 2 * Math.PI;
// The high-pressure inlet branches off the holder. The axial end is leak-off.
export const injectorInlet = rig.injector;
export function makeInjector(section = false): Track[] {
  const tracks: Track[] = [];
  let pieces: T.BufferGeometry[] = [];
  function put(geo: T.BufferGeometry, m: Finish, x = 0, y = 0, z = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (g !== geo) geo.dispose();
    g.deleteAttribute("uv");
    g.translate(x, y, z);
    const c = new T.Color(colours[m]),
      n = g.attributes.position.count;
    const rgb = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(rgb, 3 * i);
    g.setAttribute("color", new T.BufferAttribute(rgb, 3));
    applyFinish(g, finishes[m]);
    pieces.push(g);
  }
  function end(id: string, x: number, y = 0, z = 0) {
    const geo = mergeGeometries(pieces);
    pieces.forEach((p) => p.dispose());
    pieces = [];
    geo.computeBoundingBox();
    const mesh = new T.Mesh(geo, hardware(true));
    mesh.userData.assembly = "injectors";
    mesh.name = id;
    tracks.push({ mesh, travel: new T.Vector3(x, y, z), view: "detail" });
  }
  // The camera-facing half of the outer sleeves is physically absent in
  // section. Cap each cut wall so depth, shadows and picking agree.
  function turn(
    m: Finish,
    outline: Point[],
    outer = false,
    segments = 64,
    y = 0,
    z = 0,
  ) {
    const half = section && outer;
    const profile = [...outline, outline[0]].map(
      ([x, r]) => new T.Vector2(r, x),
    );
    const g = new T.LatheGeometry(
      profile,
      half ? segments / 2 : segments,
      half ? Math.PI / 2 : 0,
      half ? Math.PI : tau,
    );
    put(g.rotateZ(-Math.PI / 2), m, 0, y, z);
    if (half)
      for (const s of [-1, 1]) {
        const shape = new T.Shape(
          outline.map(([x, r]) => new T.Vector2(x, r * s)),
        );
        put(
          new T.ShapeGeometry(shape),
          m === "polished"
            ? "copper"
            : m === "oxide"
              ? "steel"
              : m === "seal"
                ? "seal"
                : "brass",
          0,
          y,
          z,
        );
      }
  }
  function bush(
    m: Finish,
    a: number,
    b: number,
    r: number,
    hole: number,
    outer = false,
    n = 64,
    y = 0,
    z = 0,
  ) {
    const k = Math.min(0.006, (b - a) * 0.2, (r - hole) * 0.23);
    turn(
      m,
      [
        [a, hole + k],
        [a, r - k],
        [a + k, r],
        [b - k, r],
        [b, r - k],
        [b, hole + k],
        [b - k, hole],
        [a + k, hole],
      ],
      outer,
      n,
      y,
      z,
    );
  }
  function arc(m: Finish, x: number, r: number, t: number, y = 0) {
    put(new T.TorusGeometry(r, t, 12, 64).rotateY(Math.PI / 2), m, x, y);
  }
  function thread(
    a: number,
    b: number,
    r: number,
    pitch: number,
    y = 0,
    outer = false,
  ) {
    const turns = (b - a) / pitch,
      steps = Math.ceil(turns * 36);
    const points = Array.from({ length: steps + 1 }, (_, i) => {
      const f = i / steps,
        angle = f * tau * turns;
      return new T.Vector3(
        a + (b - a) * f,
        y + r * Math.cos(angle),
        r * Math.sin(angle),
      );
    });
    const pipe = (p: T.Vector3[]) =>
      put(
        new T.TubeGeometry(
          new T.CatmullRomCurve3(p),
          p.length - 1,
          pitch * 0.245,
          6,
          false,
        ),
        "steel",
      );
    if (!section || !outer) pipe(points);
    else for (let i = 18; i < steps - 1; i += 36) pipe(points.slice(i, i + 19));
  }
  function pierced(
    m: Finish,
    a: number,
    b: number,
    r: number,
    holes: [number, number, number][],
  ) {
    const s = new T.Shape();
    s.absarc(0, 0, r, 0, tau, false);
    for (const [y, z, d] of holes) {
      const p = new T.Path();
      p.absarc(-z, y, d, 0, tau, true);
      s.holes.push(p);
    }
    const piece = new T.ExtrudeGeometry(s, {
      depth: b - a,
      curveSegments: 42,
      bevelThickness: 0.0015,
      bevelSize: 0.0015,
      bevelSegments: 2,
    });
    put(piece.rotateY(Math.PI / 2), m, a);
  }
  // Nut, seat and matched pair. The tip is closed at its end. No specific
  // spray-hole count, drilling angle or specification is inferred.
  bush("copper", -1.319, -1.277, 0.179, 0.088);
  end("seat", -5.32);
  bush("steel", -1.277, -1.173, 0.181, 0.086, true, 6);
  turn(
    "oxide",
    [
      [-1.174, 0.087],
      [-1.174, 0.183],
      [-1.153, 0.197],
      [-1.133, 0.205],
      [-0.42, 0.205],
      [-0.397, 0.197],
      [-0.39, 0.18],
      [-0.39, 0.16],
      [-1.113, 0.16],
      [-1.13, 0.15],
      [-1.13, 0.087],
    ],
    true,
  );
  for (const x of [-1.139, -1.104, -0.455, -0.425])
    bush("steel", x, x + 0.009, 0.207, 0.2, true);
  end("nut", -4.91);
  turn(
    "polished",
    [
      [-1.623, 0],
      [-1.616, 0.026],
      [-1.596, 0.034],
      [-1.566, 0.035],
      [-1.539, 0.067],
      [-1.526, 0.074],
      [-1.174, 0.074],
      [-1.152, 0.082],
      [-1.131, 0.082],
      [-1.131, 0.131],
      [-1.115, 0.145],
      [-1.095, 0.151],
      [-0.786, 0.151],
      [-0.77, 0.146],
      [-0.77, 0.052],
      [-1.038, 0.052],
      [-1.081, 0.041],
      [-1.48, 0.041],
      [-1.56, 0.019],
      [-1.586, 0.015],
      [-1.593, 0],
    ],
    true,
  );
  bush("steel", -1.106, -0.821, 0.152, 0.145, true);
  for (const x of [-1.49, -1.174])
    bush("oxide", x, x + 0.009, 0.075, 0.071, true);
  end("nozzle", -3.48);
  turn("polished", [
    [-1.55, 0],
    [-1.51, 0.024],
    [-1.465, 0.026],
    [-1.056, 0.026],
    [-1.028, 0.048],
    [-0.814, 0.048],
    [-0.805, 0.045],
    [-0.79, 0.045],
    [-0.781, 0.033],
    [-0.769, 0.026],
    [-0.655, 0.026],
    [-0.652, 0],
  ]);
  bush("steel", -1.026, -1.009, 0.0485, 0.042);
  end("needle", -2.45);
  const bores: [number, number, number][] = [
    [0, 0, 0.037],
    [0.102, 0, 0.019],
    [-0.102, 0, 0.019],
    [0, 0.095, 0.023],
  ];
  pierced("steel", -0.768, -0.684, 0.15, bores);
  end("distance", -2.09);
  for (const y of [-0.102, 0.102])
    bush("polished", -0.803, -0.611, 0.015, 0, false, 24, y);
  end("dowels", -1.79);
  turn("steel", [
    [-0.651, 0],
    [-0.651, 0.067],
    [-0.645, 0.076],
    [-0.609, 0.076],
    [-0.605, 0.051],
    [-0.563, 0.051],
    [-0.554, 0.044],
    [-0.554, 0],
  ]);
  end("pin", -1.511);
  const coil = Array.from({ length: 361 }, (_, i) => {
    const t = i / 360,
      theta = t * tau * 11;
    return new T.Vector3(
      -0.585 + 0.546 * t,
      0.073 * Math.cos(theta),
      0.073 * Math.sin(theta),
    );
  });
  put(
    new T.TubeGeometry(new T.CatmullRomCurve3(coil), 440, 0.017, 12),
    "oxide",
  );
  for (const x of [-0.585, -0.039]) arc("steel", x, 0.073, 0.016);
  end("spring", -1.205);
  bush("polished", -0.021, 0.011, 0.099, 0.029);
  end("shim", -0.921);
  turn("steel", [
    [-0.541, 0],
    [-0.541, 0.019],
    [-0.534, 0.022],
    [0.037, 0.022],
    [0.037, 0.07],
    [0.058, 0.07],
    [0.058, 0],
  ]);
  end("capsule", -0.14);
  tracks.at(-1)!.mesh.userData.drive = "pressurePin";
  // The capsule is one service item. In section, show its internal
  // second stage under the very same ontology ID.
  const second = Array.from({ length: 145 }, (_, i) => {
    const f = i / 144,
      theta = tau * 8 * f;
    return new T.Vector3(
      0.071 + 0.351 * f,
      0.057 * Math.cos(theta),
      0.057 * Math.sin(theta),
    );
  });
  put(
    new T.TubeGeometry(new T.CatmullRomCurve3(second), 168, 0.013, 8),
    "polished",
  );
  end("capsule", -0.14);
  tracks.at(-1)!.mesh.userData.drive = "secondSpring";
  turn(
    "steel",
    [
      [0.011, 0.025],
      [0.011, 0.09],
      [0.02, 0.102],
      [0.52, 0.102],
      [0.534, 0.097],
      [0.534, 0.053],
      [0.437, 0.053],
      [0.437, 0.079],
      [0.034, 0.079],
      [0.034, 0.025],
    ],
    true,
  );
  bush("oxide", 0.082, 0.455, 0.103, 0.098, true);
  for (const x of [0.041, 0.068, 0.465, 0.495])
    arc("polished", x, 0.102, 0.003);
  end("capsule", -0.14);
  // Plug screw stays with the capsule, distinct from the upper shim.
  bush("steel", 0.446, 0.538, 0.049, 0);
  thread(0.452, 0.528, 0.049, 0.014);
  bush("oxide", 0.537, 0.591, 0.095, 0.041, false, 6);
  bush("steel", 0.539, 0.551, 0.045, 0);
  end("plug", 0.073, 0.325);
  bush("polished", 0.593, 0.622, 0.1, 0.028);
  end("adjust", 0.134);
  if (section) {
    const sectionRing: Point[] = Array.from({ length: 28 }, (_, i) => [
      -0.027 + 0.021 * Math.sin((tau * i) / 28),
      0.207 + 0.021 * Math.cos((tau * i) / 28),
    ]);
    turn("seal", sectionRing.reverse(), true);
  } else arc("seal", -0.027, 0.207, 0.021);
  end("seal", 0.975);
  // Shoulder, threaded nose, recessed O-ring land and leak-off boss.
  bush("steel", -0.68, -0.39, 0.151, 0.111, true);
  thread(-0.663, -0.413, 0.152, 0.026, 0, true);
  // The early 23600-17010 silhouette narrows between the O-ring land
  // and the tee. Only external proportions come from the catalogue photo.
  turn(
    "oxide",
    [
      [-0.388, 0.111],
      [-0.388, 0.167],
      [-0.353, 0.198],
      [-0.326, 0.204],
      [-0.074, 0.204],
      [-0.061, 0.195],
      [-0.054, 0.185],
      [0, 0.185],
      [0.007, 0.207],
      [0.729, 0.207],
      [0.785, 0.205],
      [0.8, 0.198],
      [0.81, 0.131],
      [0.851, 0.116],
      [1.25, 0.116],
      [1.27, 0.158],
      [1.3, 0.17],
      [1.59, 0.17],
      [1.65, 0.158],
      [1.698, 0.119],
      [1.698, 0.061],
      [0.622, 0.061],
      [0.622, 0.111],
    ],
    true,
  );
  for (const x of [-0.085, 0.007, 0.765])
    bush("oxide", x, x + 0.009, 0.209, 0.198, true);
  bush("steel", 1.697, 1.711, 0.116, 0.061, true);
  bush("polished", 1.711, 1.73, 0.103, 0.061, true);
  // Inclined high pressure port, with a female passage and male threads.
  function port(
    a: number,
    b: number,
    r: number,
    bore: number,
    m: Finish,
    n = 50,
  ) {
    const k = 0.004;
    const points = [
      [bore, a],
      [r - k, a],
      [r, a + k],
      [r, b - k],
      [r - k, b],
      [bore, b],
      [bore, a],
    ].map(([r, h]) => new T.Vector2(r, h));
    put(
      new T.LatheGeometry(points, n).rotateZ(injectorInlet.angle),
      m,
      injectorInlet.x,
    );
  }
  port(0.085, 0.211, 0.145, 0.044, "oxide");
  port(0.209, 0.398, 0.119, 0.043, "oxide");
  port(0.39, 0.618, 0.103, 0.037, "oxide");
  const inlet = Array.from(
    { length: 265 },
    (_, i) =>
      new T.Vector3(
        0.104 * Math.sin((i * tau) / 33),
        0.404 + i * 0.00076,
        0.104 * Math.cos((i * tau) / 33),
      ),
  );
  put(
    new T.TubeGeometry(new T.CatmullRomCurve3(inlet), 264, 0.005, 7).rotateZ(
      injectorInlet.angle,
    ),
    "oxide",
    injectorInlet.x,
  );
  port(0.616, injectorInlet.seat, 0.083, 0.038, "steel");
  end("holder", 1.89);
  // One forged fork with an open throat and a real bolt passage (FU-16).
  const fork = new T.Shape();
  fork.moveTo(-0.237, -0.105);
  fork.quadraticCurveTo(-0.237, -0.164, -0.178, -0.164);
  fork.lineTo(-0.142, -0.164);
  fork.lineTo(-0.142, 0.096);
  fork.bezierCurveTo(-0.142, 0.173, 0.142, 0.173, 0.142, 0.096);
  fork.lineTo(0.142, -0.164);
  fork.lineTo(0.178, -0.164);
  fork.quadraticCurveTo(0.237, -0.164, 0.237, -0.105);
  fork.lineTo(0.237, 0.369);
  fork.lineTo(0.085, 0.635);
  fork.quadraticCurveTo(0, 0.727, -0.085, 0.635);
  fork.lineTo(-0.237, 0.369);
  fork.closePath();
  const eye = new T.Path();
  eye.absarc(0, 0.346, 0.091, 0, tau, true);
  fork.holes.push(eye);
  put(
    new T.ExtrudeGeometry(fork, {
      depth: 0.125,
      bevelSize: 0.016,
      bevelThickness: 0.014,
      bevelSegments: 4,
      curveSegments: 24,
    }).rotateY(Math.PI / 2),
    "casting",
    1.012,
  );
  bush("casting", 1.069, 1.234, 0.162, 0.081, false, 56, 0.346);
  bush("polished", 1.232, 1.255, 0.153, 0.075, false, 56, 0.346);
  bush("casting", 1.145, 1.195, 0.052, 0, false, 32, 0.583);
  for (const side of [-1, 1])
    bush("polished", 0.993, 1.023, 0.042, 0, false, 32, -0.083, side * 0.19);
  end("clamp", 1.91, 0.53);
  bush("polished", 1.255, 1.292, 0.148, 0.071, false, 64, 0.346);
  end("washer", 2.402, 0.53);
  bush("steel", 0.579, 1.292, 0.057, 0, false, 40, 0.346);
  thread(0.593, 0.912, 0.058, 0.023, 0.346);
  bush("steel", 1.292, 1.322, 0.136, 0, false, 54, 0.346);
  bush("oxide", 1.319, 1.44, 0.126, 0, false, 6, 0.346);
  bush("steel", 1.44, 1.443, 0.089, 0, false, 48, 0.346);
  end("bolt", 3.32, 0.53);
  return tracks;
}
