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
      const upper = 0.26 + Math.max(y, 0) * 0.31;
      const floor = 0.05 + 0.62 * Math.pow(Math.max(-y, 0), 0.75);
      const horizon = 0.5 + 0.5 * Math.tanh(18 * (y - 0.125));
      const base = floor * (1 - horizon) + upper * horizon;
      const key = 3.8 * panel((x + 0.52) / 0.23, z / 0.84) * (y > 0.25 ? 1 : 0);
      const bounce =
        3.9 * panel((y - 0.36) / 0.147, (x + 0.04) / 0.79) * (z > 0 ? 1 : 0);
      const rim = 7.8 * panel((y - 0.259) / 0.088, x / 0.91) * (z < 0 ? 1 : 0);
      const ceiling =
        1.4 * panel((x - 0.495) / 0.199, z / 0.7) * (y > 0.35 ? 1 : 0);
      const end =
        (x < 0 ? 3.9 : 2.8) * panel((y - 0.312) / 0.21, (z + 0.21) / 0.518);
      const cool = bounce + rim + ceiling,
        warm = key + end;
      const o = (row * width + col) * 4;
      data[o] = half(0.97 * base + warm + 0.849 * cool);
      data[o + 1] = half(base + 0.976 * warm + 0.928 * cool);
      data[o + 2] = half(1.056 * base + 0.917 * warm + cool);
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
export function contactMap() {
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
  patch(0.18, -0.05, 3.61, 1.67, 0.36);
  patch(0, 0, 2.91, 1.15, 0.64);
  for (const x of [-1.43, 1.43]) {
    patch(x, 0, 1.35, 1.23, 0.53);
    for (const z of [-0.881, 0.881]) {
      patch(x, z, 0.623, 0.43, 0.68);
      patch(x, z, 0.28, 0.219, 0.78);
      patch(x, z, 0.18, 0.18, 0.96);
    }
  }
  return new T.CanvasTexture(canvas);
}
