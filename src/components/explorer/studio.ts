import { wheelbase, type BodyReference } from "./dimensions";
import * as T from "three";

// A compact linear-light reflection studio. Built locally so offline copies
// use the same softboxes, flag strips and horizon as the online renderer.
export function studioEnvironment() {
  const width = 512,
    height = 256,
    data = new Uint16Array(width * height * 4);
  const half = T.DataUtils.toHalfFloat;
  for (let row = 0; row < height; row++) {
    const el = Math.PI * ((row + 0.5) / height - 0.5),
      y = Math.sin(el);
    for (let col = 0; col < width; col++) {
      const angle = ((col + 0.5) / width - 0.5) * Math.PI * 2;
      const x = Math.cos(el) * Math.cos(angle),
        z = Math.cos(el) * Math.sin(angle);
      const panel = (a: number, b: number) =>
        Math.max(0, 1 - Math.pow(Math.abs(a), 14)) *
        Math.max(0, 1 - Math.pow(Math.abs(b), 12));
      // Dark flags between the sources give curved metal a readable edge.
      // A large divided window lights the flank and a low strip traces the sill.
      const horizon = 0.5 + 0.5 * Math.tanh(41 * (y + 0.12));
      const floor = 0.046 + 0.51 * Math.max(-y, 0) ** 0.8;
      const sky = 0.014 + 0.48 * Math.max(0, y);
      const base = floor * (1 - horizon) + sky * horizon;
      const key = x < 0 ? 4.1 * panel((y - 0.52) / 0.26, (z + 0.13) / 0.56) : 0;
      const strip =
        z > 0
          ? 5.4 * panel((y - 0.185 + 0.06 * x) / 0.056, (x - 0.37) / 0.55)
          : 0;
      const back =
        z < 0
          ? 2.5 * panel((y - 0.302 - 0.04 * x) / 0.064, (x + 0.05) / 0.6)
          : 0;
      const high =
        y > 0.45 ? 5.5 * panel((x - 0.157) / 0.68, (z - 0.19) / 0.25) : 0;
      const wall =
        x > 0 ? 1.7 * panel((y - 0.145) / 0.24, (z + 0.49) / 0.16) : 0;
      const windowPlane = x > 0 && z > 0 ? 1.0 : 0.0;
      const frame =
        (Math.cos(29 * angle) < -0.925 ? 0.04 : 1) *
        (Math.abs(y - 0.432) < 0.012 ? 0.06 : 1);
      const windowLight =
        windowPlane *
        frame *
        panel((y - 0.428) / 0.23, (angle - 0.77) / 0.71) *
        4.1;
      const low =
        z > 0
          ? 1.28 * panel((y + 0.148 + 0.045 * x) / 0.035, (x - 0.46) / 0.56)
          : 0;
      const door =
        z > 0 ? 2.94 * panel((y + 0.014) / 0.053, (x - 0.8) / 0.28) : 0;
      // Vertical cards on both sides pick out changes in panel curvature.
      // Leave an unlit interval between them for the glass and shoulder.
      const card = Math.abs(z) > 0.52
        ? panel((x + 0.49) / 0.103, (y - 0.19) / 0.38)
          + 0.56 * panel((x + 0.19) / 0.047, (y - 0.15) / 0.31) : 0;
      const warm = 0.84 * key + wall + 0.67 * strip + low + door;
      const cool = 0.63 * high + 0.75 * back + windowLight + 1.82 * card;
      const o = (row * width + col) * 4;
      data[o] = half(0.97 * base + warm + 0.849 * cool);
      data[o + 1] = half(base + 0.976 * warm + 0.928 * cool);
      data[o + 2] = half(1.028 * base + 0.922 * warm + cool);
      data[o + 3] = half(1);
    }
  }
  const texture = new T.DataTexture(
    data,
    width,
    height,
    T.RGBAFormat,
    T.HalfFloatType,
  );
  texture.mapping = T.EquirectangularReflectionMapping;
  texture.minFilter = texture.magFilter = T.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

// Ambient contact under the body and the four wheels. The floor follows
// wheel separation, with the broad chassis occlusion fading as the cab lifts.
export function wheelContacts(body: BodyReference, outset = 0) {
  return [body.frontTrack, body.rearTrack].flatMap((track, i) =>
    [-1, 1].map(side => ({
      x: (i ? 1 : -1) * wheelbase / 2000,
      z: side * (track / 2000 + outset),
    })),
  );
}
export function contactMap(body: BodyReference, width = body.section / 1000, outset = 0) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  ctx.translate(512, 256);
  ctx.scale(128, 128);
  function patch(x: number, z: number, w: number, d: number, alpha: number) {
    ctx.save();
    ctx.translate(x, z);
    ctx.scale(w, d);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    for (const [t, a] of [
      [0, 1],
      [0.38, 0.88],
      [0.67, 0.48],
      [0.86, 0.13],
      [1, 0],
    ])
      g.addColorStop(t, `rgba(10,11,13,${a * alpha})`);
    ctx.fillStyle = g;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  patch(0.14, -0.06, 3.1, 1.46, 0.29);
  patch(0, 0, 2.85, 1.04, 0.59);
  for (const x of [-wheelbase / 2000, wheelbase / 2000])
    patch(x, 0, 1.06, 1.09, 0.46);
  for (const { x, z } of wheelContacts(body, outset)) {
    patch(x, z, 0.48, width * 1.27, 0.63);
    patch(x, z, 0.23, width * 0.82, 0.88);
    patch(x, z, 0.124, width * 0.62, 0.98);
  }
  return new T.CanvasTexture(canvas);
}
