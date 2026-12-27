import * as T from "three";
import { machining, tau, type Finish } from "./machining";

// All local shapes use the component datum. The two sets of coordinates
// describe the fitted position and the separated inspection position.
export function bench(id: string) {
  const m = machining(id),
    { box, sleeve, put, radial, tracks } = m;
  function part(
    name: string,
    x: number,
    y: number,
    z: number,
    X: number,
    Y: number,
    Z = 0,
    opacity = 1,
  ) {
    m.group(name, Y - y, X - x, Z - z);
    const mesh = tracks[tracks.length - 1].mesh;
    mesh.geometry.translate(x, y, z);
    if (opacity < 1) {
      mesh.material.transparent = true;
      mesh.material.opacity = opacity;
      mesh.material.depthWrite = false;
    }
  }
  function ring(
    f: Finish,
    r: number,
    d: number,
    hole = 0,
    x = 0,
    y = 0,
    z = 0,
    axis = "z",
    n = 36,
  ) {
    sleeve(f, x, y, r, hole, d, axis, z, n);
  }
  function rim(
    f: Finish,
    w: number,
    h: number,
    d: number,
    b: number,
    x = 0,
    y = 0,
    z = 0,
  ) {
    for (const s of [-1, 1]) {
      box(f, x, y + (s * (h - b)) / 2, z, w, b, d, b * 0.24);
      box(f, x + (s * (w - b)) / 2, y, z, b, h - b * 1.7, d, b * 0.24);
    }
  }
  function panel(f: Finish, w: number, h: number, d: number, r = 0.025) {
    box(f, 0, 0, 0, w, h, d, r);
  }
  function sloped(
    f: Finish,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    angle: number,
  ) {
    put(new T.BoxGeometry(w, h, d).rotateZ(angle), f, x, y, z);
  }
  function plug(n = 4, f: Finish = "ivory") {
    const w = n * 0.097 + 0.07;
    rim(f, w, 0.235, 0.306, 0.039);
    box(f, 0, 0, -0.13, w, 0.22, 0.04);
    box(f, 0, 0.14, -0.005, 0.125, 0.05, 0.15);
    for (let i = 0; i < n; i++)
      box("brass", (i - (n - 1) / 2) * 0.097, 0, 0.016, 0.032, 0.056, 0.219);
  }
  function relay(f: Finish = "slate") {
    box(f, 0, 0.05, 0, 0.365, 0.378, 0.353, 0.027);
    box("resin", 0, -0.138, 0, 0.402, 0.046, 0.397);
    for (const x of [-1, 1])
      for (const z of [-1, 1])
        box("brass", x * 0.11, -0.225, z * 0.104, 0.074, 0.15, 0.02);
  }
  function motor(r = 0.21, l = 0.48) {
    ring("steel", r, l);
    for (const s of [-1, 1])
      ring("oxide", r + 0.011, 0.055, 0, 0, 0, (s * l) / 2);
    ring("casting", r * 0.63, 0.09, 0, 0, 0, l * 0.5 + 0.05);
    ring("polished", r * 0.17, 0.17, 0, 0, 0, l * 0.5 + 0.14);
    for (const s of [-1, 1])
      box("brass", 0.09 * s, 0, -l / 2 - 0.075, 0.053, 0.022, 0.13);
  }
  function core(w: number, h: number, depth = 0.16, f: Finish = "steel") {
    for (const s of [-1, 1])
      box("casting", s * w * 0.5, 0, 0, 0.099, h + 0.055, depth + 0.038, 0.038);
    const rows = Math.ceil(h / 0.087);
    for (let i = 0; i <= rows; i++)
      box(f, 0, h * (i / rows - 0.5), 0, w, 0.028, depth, 0.004);
    for (let i = 0; i < w / 0.029; i++)
      box(f, i * 0.029 - w / 2, 0, 0, 0.006, h, depth * 0.92, 0);
  }
  function dial(r: number, angle: number | null) {
    ring("resin", r, 0.092);
    ring("oxide", r + 0.012, 0.053, r - 0.017, 0, 0, 0.063);
    for (let i = 0; i <= 40; i++) {
      const a = 3.87 - i * 0.116,
        h = (i % 5 ? 0.056 : 0.138) * r;
      sloped(
        "ivory",
        Math.cos(a) * r * 0.81,
        Math.sin(a) * r * 0.81,
        0.051,
        h,
        r * 0.027,
        0.01,
        a,
      );
    }
    if (angle !== null)
      sloped(
        "orange",
        Math.cos(angle) * r * 0.318,
        Math.sin(angle) * r * 0.318,
        0.08,
        r * 0.91,
        0.024,
        0.019,
        angle,
      );
    ring("oxide", r * 0.126, 0.049, 0, 0, 0, 0.084);
  }
  function blades(r: number, n: number) {
    ring("oxide", r * 0.26, 0.138);
    ring("resin", r + 0.03, 0.114, r);
    radial(n, (c, s, a) =>
      put(
        new T.BoxGeometry(0.73 * r, 0.194 * r, 0.035)
          .rotateX(0.54)
          .rotateZ(a + 0.27),
        "resin",
        0.62 * r * c,
        0.62 * r * s,
      ),
    );
  }
  function prism(w: number, h: number, f: Finish = "glass", x = 0, y = 0) {
    box(f, x, y, 0, w, h, 0.081, 0.033);
    for (let i = 1; i < w / 0.043; i++)
      box(f, x - w / 2 + 0.043 * i, y, 0.043, 0.018, h - 0.046, 0.024, 0.009);
    for (let i = 1; i < h / 0.092; i++)
      box(f, x, y - h / 2 + 0.092 * i, 0.048, w - 0.04, 0.012, 0.014, 0.005);
  }
  function knob(r = 0.148) {
    ring("resin", r, 0.16);
    ring("oxide", r * 0.93, 0.027, 0, 0, 0, 0.085);
    radial(26, (c, s) =>
      ring("seal", 0.008, 0.125, 0, c * r, s * r, 0, "z", 6),
    );
    box("ivory", 0, 0.73 * r, 0.102, 0.017, 0.056, 0.01);
  }
  function coil(r: number, count: number, l: number, f: Finish = "steel") {
    const pts = Array.from(
      { length: count * 12 + 1 },
      (_, i) =>
        new T.Vector3(
          r * Math.cos((i * tau) / 12),
          r * Math.sin((i * tau) / 12),
          l * (i / (count * 12) - 0.5),
        ),
    );
    m.path(f, Math.min(0.012, (l / count) * 0.37), pts, pts.length);
  }
  return {
    ...m,
    part,
    ring,
    rim,
    panel,
    sloped,
    plug,
    relay,
    motor,
    core,
    dial,
    blades,
    prism,
    knob,
    coil,
  };
}
