import { wiring } from "./wiringModel";
import { makeAlternator } from "./electricMotorModel";
import { makePreheat } from "./electricControls";
import type { Track } from "./model";

// Terminal faces are oriented like the cited RM172E inspections. Positions
// are schematic. A/B distinguish interchangeable test points in the lesson.
export type Pin = {
  name: string;
  position: [number, number, number];
  dx: number;
  dy: number;
};
export function meterModel(kind: string) {
  const pins: Pin[] = [];
  const pin = (name: string, x: number, y: number, z: number, dx = 0, dy = 0) =>
    pins.push({ name, position: [x, y, z], dx, dy });
  const { tracks, box, sleeve, tube, group } = wiring("bench");
  const reuse = (items: Track[], names: string[]) => {
    for (const t of items) {
      if (names.includes(t.mesh.name)) tracks.push(t);
      else {
        t.mesh.geometry.dispose();
        t.mesh.material.dispose();
      }
    }
  };
  let pitch = -0.21,
    yaw = 0.42;
  const socket = (x: number, y: number, w: number, h: number) => {
    box("resin", x, y, 0, w, h, 0.47, 0.06);
    box("slate", x, y, 0.24, w + 0.04, h + 0.04, 0.082, 0.026);
    box("resin", x, y + h * 0.5 + 0.04, 0.16, 0.24, 0.09, 0.25);
  };
  function blade(x: number, y: number) {
    box("resin", x, y, 0.28, 0.265, 0.248, 0.046);
    box("oxide", x, y, 0.309, 0.188, 0.153, 0.022);
    box("brass", x, y, 0.344, 0.126, 0.051, 0.08);
  }
  if (kind === "rotor") {
    reuse(makeAlternator(), ["rotor", "field", "rings"]);
    pin("Ring A", 0.814, 0, 0.15, -0.11, -0.26);
    pin("Ring B", 0.93, 0, 0.15, 0.06, 0.24);
    pin("Rotor", -0.29, 0.14, 0.4, -0.11, -0.21);
  } else if (kind === "stator") {
    reuse(makeAlternator(), ["stator", "windings", "frame"]);
    yaw = 1.68;
    for (const side of [-1, 1]) {
      tube("copper", 0.032, [
        [0.29, 0.32, 0.425 * side],
        [0.49, 0.49, 0.46 * side],
        [0.59, 0.72, 0.52 * side],
      ]);
      sleeve("brass", 0.59, 0.72, 0.082, 0.035, 0.052, "x", 0.52 * side);
      pin(side < 0 ? "Lead A" : "Lead B", 0.61, 0.72, 0.52 * side, 0, -0.13);
    }
    pin("Frame", -0.368, -0.62, 0, -0.05, 0.14);
    group("tails");
  } else if (kind === "resistor") {
    reuse(makePreheat(), ["resistor"]);
    pitch = 0.22;
    pin("A", 0.612, -0.395, 0, -0.07, -0.1);
    pin("B", 0.852, -0.395, 0, 0.07, -0.1);
  } else if (kind === "superTimer" || kind === "delayTimer") {
    const fixed = kind === "delayTimer";
    const xs = fixed ? [-2, -1, 0, 1, 2] : [-3, -2, -1, 0, 1, 2, 3];
    socket(-0.26, 0, xs.length * 0.31 + 0.108, 0.81);
    for (const [i, c] of xs.entries()) {
      const x = c * 0.31 - 0.26;
      const top = c === 0 ? 0 : i + (c > 0 ? 0 : 1),
        bottom = i + (fixed ? 5 : 7);
      for (const [n, y] of [
        [top, 0.164],
        [bottom, -0.164],
      ]) {
        if (!n) continue;
        blade(x, y);
        if ((fixed ? [1, 3, 8] : [3, 4, 11]).includes(n))
          pin(
            String(n),
            x,
            y,
            0.39,
            c < 0 ? -0.035 : 0.035,
            y > 0 ? -0.16 : 0.165,
          );
      }
    }
    box("steel", 1.32, -0.025, 0, 0.28, 0.395, 0.091);
    sleeve("brass", 1.32, 0, 0.111, 0, 0.18, "z", 0.1, 6);
    pin("Ground", 1.32, 0, 0.19, 0, 0.2);
    group("harness");
  } else {
    // Separate the two keyed sockets so even small terminals can be tapped.
    const starter = kind === "starter",
      main = kind === "main";
    sleeve("oxide", -1.05, 0, 0.43, 0, 0.985, "x");
    sleeve("steel", -1.48, 0, 0.452, 0, 0.075, "x");
    sleeve("resin", -0.562, 0, 0.445, 0, 0.167, "x");
    for (let i = 0; i < 2; i++) {
      const top = i === 0,
        y = top ? 0.484 : -0.484;
      if (main && top) {
        for (const side of [-1, 1]) {
          const x = -1.05 + side * 0.245;
          sleeve("brass", x, 0.48, 0.072, 0, 0.32, "y");
          sleeve("steel", x, 0.531, 0.125, 0.066, 0.09, "y", 0, 6);
          pin(side < 0 ? "B" : "G", x, 0.64, 0, side * 0.049, -0.109);
        }
        continue;
      }
      socket(0.878, y, 0.819, 0.744);
      const names = top
        ? ["B", starter ? "MG" : "G"]
        : starter
          ? ["ST", "E"]
          : ["g", "E"];
      const horizontal = !starter && !main && !top;
      for (const [index, name] of names.entries()) {
        const side = index === 0 ? -1 : 1;
        const x = 0.878 + (horizontal ? side * 0.186 : 0),
          py = y - (horizontal ? 0 : side * 0.17);
        tube(top ? "resin" : "coating", top ? 0.067 : 0.04, [
          [-0.58, side * 0.07, 0.12],
          [0.027, y * 0.6 + side * 0.091, 0.05],
          [0.35, y + side * 0.064, -0.234],
          [x, py, -0.193],
        ]);
        blade(x, py);
        pin(name, x, py, 0.39, side * 0.124, side * 0.007);
      }
    }
    group("relay");
  }
  return {
    pins,
    tracks,
    pose: { pitch, yaw },
    dispose() {
      for (const { mesh } of tracks) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
    },
  };
}
