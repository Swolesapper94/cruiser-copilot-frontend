import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { finishes, type Finish } from "./surfaces";
import { contour } from "./wheelOpening";
import { frontSeam, middleSeam, rearSeam } from "./bodyProfile";

// Fitted by fitBody with the rest of the vehicle. These are visual stations
// in the shell template, not service dimensions or equipment assertions.
type V = [number, number, number];
type Emit = (
  g: T.BufferGeometry,
  color: number,
  x: number,
  y: number,
  z: number,
  rotation?: V,
  surface?: Finish,
) => void;
const sides = [-1, 1];
const { PI, sin, cos } = Math;
const ebony = 0x272325,
  recess = 0x121116,
  dash = 0x423937,
  mocha = 0x685147,
  warm = 0x987b62,
  hide = 0xb59a7c,
  inset = 0xc5ae91,
  seam = 0x705444,
  wool = 0x5d5047,
  mat = 0x393436,
  web = 0x493f3d,
  satin = 0xbdb6ad,
  steel = 0x77706b,
  pipe = 0xd3ba98,
  walnut = 0x944315,
  red = 0xb43c29,
  ivory = 0xe4d7bb;
const wheelX = -0.166,
  wheelY = 1.307,
  wheelZ = 0.437,
  pitch = 0.41;

export function cabinTrim(emit: Emit) {
  function part(g: T.BufferGeometry, c: number, p: V, rot: V = [0, 0, 0]) {
    const finish =
      c === satin || c === steel
        ? finishes.polished
        : c === wool || c === web || c === mat
          ? finishes.weave
          : c === inset || c === pipe
            ? finishes.suede
            : c === walnut
              ? finishes.paint
              : finishes.vinyl;
    emit(g, c, ...p, rot, finish);
  }
  function box(c: number, p: V, size: V, r = 0, tilt = 0) {
    const g = r ? new RoundedBoxGeometry(...size, r > 0.044 ? 2 : 1, r) : new T.BoxGeometry(...size);
    part(g, c, p, [0, 0, tilt]);
  }
  function cord(c: number, r: number, ...p: V[]) {
    const v = p.map((a) => new T.Vector3(...a));
    const curve = p.length === 2 ? new T.LineCurve3(v[0], v[1]) : new T.CatmullRomCurve3(v);
    part(new T.TubeGeometry(curve, p.length === 2 ? 1 : p.length * 3, r, 7), c, [0, 0, 0]);
  }
  function disk(c: number, p: V, r: number, l: number, x = false) {
    part(new T.CylinderGeometry(r, r, l, 28), c, p, x ? [0, 0, PI / 2] : [PI / 2, 0, 0]);
  }
  // The owner walkaround shows a three-spoke wheel and contrasting rim.
  // Tilt the entire assembly, including the ferrules, about the column axis.
  function wheel() {
    const at = (d: number, y: number, z: number): V => [
      wheelX + d * cos(pitch) - y * sin(pitch),
      wheelY + y * cos(pitch) + d * sin(pitch),
      wheelZ + z,
    ];
    const rim = (r: number, t: number, c: number, d = 0) => {
      const g = new T.TorusGeometry(r, t, 9, 56).rotateY(PI / 2).rotateZ(pitch);
      part(g, c, at(d, 0, 0));
    };
    rim(0.184, 0.016, walnut);
    rim(0.184, 0.003, mocha, -0.015);
    for (const angle of [-PI / 2, 0.31, PI - 0.31]) {
      const y = sin(angle),
        z = cos(angle);
      const spoke = (offset: number, d: number, h: number, w: number, c: number) => {
        const g = new RoundedBoxGeometry(0.01, h, w, 1, 0.004).rotateX(-angle).rotateZ(pitch);
        part(g, c, at(d, offset * y, offset * z));
      };
      spoke(0.1, -0.004, 0.038, 0.157, satin);
      spoke(0.112, 0.002, 0.007, 0.072, mocha);
      spoke(0.16, -0.004, 0.044, 0.025, steel);
    }
    for (const [r, l, d, c] of [
      [0.049, 0.087, -0.044, ebony],
      [0.055, 0.013, 0.003, satin],
      [0.048, 0.018, 0.012, recess],
      [0.035, 0.016, 0.02, dash],
    ]) {
      part(new T.CylinderGeometry(r, r, l, 32), c, at(d, 0, 0), [0, 0, PI / 2 + pitch]);
    }
    rim(0.032, 0.002, satin, 0.029);
    for (let i = 0; i < 6; i++)
      disk(steel, at(0.023, 0.042 * sin((i * PI) / 3), 0.042 * cos((i * PI) / 3)), 0.003, 0.004, true);
  }

  function cluster() {
    const z = wheelZ;
    box(ebony, [-0.383, 1.347, z], [0.167, 0.191, 0.425], 0.049);
    box(recess, [-0.298, 1.347, z], [0.016, 0.152, 0.374], 0.007);
    for (const dz of [-0.073, 0.073]) {
      disk(steel, [-0.288, 1.347, z + dz], 0.065, 0.006, true);
      disk(recess, [-0.284, 1.347, z + dz], 0.062, 0.006, true);
      for (let i = 0; i <= 24; i++) {
        const a = -2.25 + (i * 4.5) / 24;
        part(
          new T.BoxGeometry(0.003, i % 3 ? 0.004 : 0.009, 0.002),
          ivory,
          [-0.28, 1.347 + 0.054 * cos(a), z + dz + 0.054 * sin(a)],
          [a, 0, 0],
        );
      }
      disk(steel, [-0.278, 1.347, z + dz], 0.007, 0.003, true);
      cord(red, 0.002, [-0.277, 1.347, z + dz], [-0.277, 1.318, z + dz + 0.036]);
      box(mat, [-0.279, 1.319, z + dz], [0.003, 0.009, 0.034]);
    }
    for (const sign of sides)
      for (const y of [1.318, 1.379]) {
        disk(dash, [-0.286, y, z + sign * 0.159], 0.023, 0.008, true);
        box(ivory, [-0.28, y, z + sign * 0.159], [0.004, 0.002, 0.018]);
      }
  }

  function fascia() {
    // The pod is on the column side. The glovebox and assist rail sit opposite.
    box(dash, [-0.53, 1.303, 0], [0.345, 0.196, 1.55], 0.059);
    box(mocha, [-0.519, 1.148, 0], [0.285, 0.189, 1.55], 0.043);
    box(ebony, [-0.486, 1.386, 0], [0.249, 0.058, 1.501], 0.026);
    box(dash, [-0.438, 1.426, 0.378], [0.272, 0.08, 0.561], 0.038, 0.023);
    box(mocha, [-0.363, 1.183, -0.44], [0.045, 0.169, 0.501], 0.019);
    box(recess, [-0.339, 1.232, -0.44], [0.007, 0.032, 0.094], 0.003);
    box(steel, [-0.333, 1.238, -0.44], [0.007, 0.011, 0.073], 0.003);
    cord(
      dash,
      0.025,
      [-0.358, 1.306, -0.245],
      [-0.311, 1.304, -0.294],
      [-0.311, 1.304, -0.586],
      [-0.358, 1.306, -0.634],
    );
    for (const z of [-0.69, -0.08, 0.08, 0.69]) {
      box(ebony, [-0.348, 1.342, z], [0.036, 0.091, 0.141], 0.013);
      for (let i = -2; i <= 2; i++) box(steel, [-0.327, 1.342 + i * 0.014, z], [0.012, 0.004, 0.12]);
      box(dash, [-0.321, 1.341, z], [0.01, 0.064, 0.008]);
    }
    box(dash, [-0.359, 1.156, 0], [0.144, 0.322, 0.362], 0.031, -0.15);
    stack(2);
    for (const s of sides) {
      disk(ebony, [-0.448, 1.273, 0.772 * s], 0.049, 0.016);
      for (let j = -2; j <= 2; j++)
        box(steel, [-0.448 + j * 0.014, 1.273, 0.781 * s], [0.005, 0.069, 0.009], 0, -0.21);
    }
    for (let i = 0; i < 4; i++)
      box(ebony, [-0.372, 1.198, 0.57 + 0.036 * i], [0.025, 0.045, 0.028], 0.005);
  }
  function stack(row: 0 | 1 | 2) {
    const y = 1.241 - 0.078 * row,
      x = -0.293 + 0.012 * row;
    box(ebony, [x, y, 0], [0.045, 0.071, 0.297], 0.011, -0.15);
    box(recess, [x + 0.024, y + 0.007, 0], [0.008, 0.027, 0.164]);
    for (const s of sides) disk(steel, [x + 0.029, y, s * 0.116], 0.018, 0.017, true);
    for (let j = -3; j <= 3; j++) box(mocha, [x + 0.026, y - 0.019, 0.022 * j], [0.012, 0.009, 0.016]);
    if (row === 0) {
      box(0x558cb2, [x + 0.03, y + 0.009, 0.04], [0.004, 0.008, 0.078]);
      box(red, [x + 0.03, y + 0.009, -0.04], [0.004, 0.008, 0.078]);
      box(ivory, [x + 0.035, y + 0.009, 0.014], [0.006, 0.017, 0.011]);
    }
    if (row === 1) box(0x7d9480, [x + 0.03, y + 0.009, 0], [0.004, 0.013, 0.079]);
  }
  function consoleTrim() {
    box(wool, [-0.235, 0.873, 0], [0.913, 0.248, 0.372], 0.061);
    box(mocha, [0.022, 1.005, 0], [0.656, 0.177, 0.317], 0.042);
    box(ebony, [-0.104, 1.089, 0], [0.321, 0.027, 0.251], 0.011);
    box(steel, [-0.108, 1.104, 0.052], [0.259, 0.009, 0.086], 0.004);
    box(recess, [-0.105, 1.11, 0.052], [0.226, 0.005, 0.042], 0.002);
    for (let i = 0; i < 6; i++)
      box(i === 0 ? red : ivory, [-0.2 + 0.036 * i, 1.106, 0.11], [0.013, 0.004, 0.008]);
    // Automatic selector and the shorter transfer lever are distinct.
    cord(satin, 0.012, [-0.181, 1.097, 0.052], [-0.156, 1.244, 0.052]);
    box(dash, [-0.153, 1.242, 0.052], [0.062, 0.064, 0.095], 0.021, -0.13);
    disk(steel, [-0.15, 1.242, 0.102], 0.017, 0.012);
    for (let j = 0; j < 5; j++)
      box(
        ebony,
        [-0.102, 1.107 + j * 0.012, -0.066],
        [0.15 - j * 0.022, 0.015, 0.083 - j * 0.009],
        0.007,
      );
    cord(steel, 0.009, [-0.101, 1.141, -0.066], [-0.077, 1.205, -0.066]);
    box(dash, [-0.074, 1.209, -0.066], [0.053, 0.054, 0.051], 0.022);
    box(dash, [0.199, 1.129, 0], [0.288, 0.145, 0.299], 0.033);
    box(warm, [0.199, 1.206, 0], [0.294, 0.062, 0.299], 0.024);
    box(ebony, [0.06, 1.164, 0], [0.012, 0.024, 0.066], 0.005);
    cord(
      ebony,
      0.016,
      [0.144, 1.073, 0.159],
      [0.105, 1.12, 0.162],
      [0.012, 1.16, 0.163],
      [-0.021, 1.172, 0.163],
    );
  }
  function pedal(driver: number, accelerator: boolean) {
    // Translate the pedal pair as a unit. Accelerator stays right of brake.
    const centre = driver * wheelZ;
    const [offset, width, h] = accelerator ? [-0.072, 0.046, 0.11] : [0.053, 0.114, 0.06];
    const z = centre + offset;
    cord(ebony, 0.011, [-0.528, 1.109, z], [-0.556, 0.979, z], [-0.49, 0.893, z]);
    box(ebony, [-0.482, 0.891, z], [0.029, h, width], 0.009, 0.31);
    for (let i = -2; i <= 2; i++)
      box(mocha, [-0.466, 0.891, z + i * width * 0.16], [0.004, h * 0.74, 0.003], 0, 0.31);
  }

  function seat(s: number) {
    const z = 0.437 * s;
    // Bolsters wrap the stitched centre panel. Separate rails and buckles
    // remain visible below the cushion with the door fully open.
    box(wool, [0.022, 0.883, z], [0.441, 0.194, 0.417], 0.044);
    box(mocha, [0.008, 0.932, z], [0.532, 0.091, 0.514], 0.036);
    box(hide, [-0.019, 1.008, z], [0.536, 0.152, 0.534], 0.066, -0.065);
    box(inset, [-0.042, 1.068, z], [0.445, 0.045, 0.313], 0.021, -0.065);
    box(hide, [0.208, 1.279, z], [0.155, 0.552, 0.509], 0.068, -0.169);
    for (const side of sides) {
      const a = z + 0.239 * side;
      cord(
        seam,
        0.003,
        [0.102, 1.109, a],
        [0.079, 1.178, a],
        [0.118, 1.373, a],
        [0.151, 1.484, a],
        [0.222, 1.514, a],
      );
      cord(seam, 0.003, [-0.248, 1.042, a], [-0.182, 1.089, a], [-0.005, 1.079, a], [0.127, 1.056, a]);
    }
    box(mocha, [0.287, 1.285, z], [0.027, 0.407, 0.406], 0.013, -0.169);
    box(warm, [0.295, 1.22, z], [0.037, 0.199, 0.366], 0.017, -0.169);
    box(seam, [0.31, 1.304, z], [0.02, 0.008, 0.355], 0.003, -0.169);
    box(inset, [0.139, 1.298, z], [0.089, 0.428, 0.324], 0.039, -0.169);
    for (const a of sides) {
      const edge = z + 0.154 * a;
      box(hide, [-0.004, 1.069, z + 0.202 * a], [0.493, 0.101, 0.113], 0.048, -0.076);
      box(warm, [0.143, 1.299, z + 0.199 * a], [0.156, 0.479, 0.134], 0.062, -0.177);
      cord(
        pipe,
        0.003,
        [-0.26, 1.069, edge],
        [-0.229, 1.112, edge],
        [-0.059, 1.097, edge],
        [0.081, 1.09, edge],
        [0.081, 1.218, edge],
        [0.118, 1.445, edge],
        [0.157, 1.517, edge],
      );
      cord(steel, 0.009, [0.25, 1.51, z + 0.072 * a], [0.277, 1.645, z + 0.072 * a]);
    }
    for (const y of [1.217, 1.369, 1.426])
      box(seam, [0.093 + (y - 1.3) * 0.17, y, z], [0.006, 0.004, 0.287]);
    box(hide, [0.277, 1.65, z], [0.146, 0.162, 0.303], 0.063, -0.12);
    box(warm, [0.218, 0.996, z + 0.251 * s], [0.135, 0.13, 0.047], 0.023);
    disk(mocha, [0.21, 0.996, z + 0.28 * s], 0.057, 0.017);
    disk(warm, [0.21, 0.996, z + 0.29 * s], 0.043, 0.01);
    box(mocha, [-0.12, 0.932, z + 0.255 * s], [0.112, 0.025, 0.026], 0.01, 0.05);
    // Second row cushion, separate back and luggage-facing edge of the latch.
    const b = s * 0.345;
    box(ebony, [0.78, 0.841, b], [0.434, 0.162, 0.602], 0.035);
    box(wool, [0.838, 0.88, b], [0.441, 0.128, 0.621], 0.032);
    box(mocha, [0.603, 0.887, b], [0.059, 0.072, 0.586], 0.017);
    box(warm, [0.773, 0.991, b], [0.46, 0.163, 0.681], 0.063, -0.057);
    box(inset, [0.756, 1.066, b], [0.388, 0.044, 0.518], 0.021, -0.057);
    box(hide, [0.998, 1.266, b], [0.156, 0.547, 0.68], 0.058, -0.154);
    box(wool, [1.077, 1.262, b], [0.039, 0.506, 0.637], 0.016, -0.154);
    box(inset, [0.922, 1.283, b], [0.063, 0.413, 0.522], 0.031, -0.154);
    for (const d of [-0.228, 0.228]) {
      cord(
        seam,
        0.0025,
        [0.551, 1.03, b + d],
        [0.586, 1.099, b + d],
        [0.862, 1.085, b + d],
        [0.899, 1.277, b + d],
        [0.934, 1.475, b + d],
      );
    }
    for (const dy of [-0.095, 0.033, 0.126]) {
      box(warm, [0.89 + dy * 0.154, 1.283 + dy, b], [0.007, 0.004, 0.439], 0.001, -0.154);
    }
    for (const d of [-0.226, 0.226]) {
      cord(
        pipe,
        0.003,
        [0.558, 1.072, b + d],
        [0.61, 1.099, b + d],
        [0.78, 1.088, b + d],
        [0.854, 1.09, b + d],
        [0.866, 1.187, b + d],
        [0.92, 1.472, b + d],
      );
    }
    box(mocha, [1.125, 1.462, b + 0.246 * s], [0.028, 0.055, 0.051], 0.009);
    box(hide, [1.063, 1.613, 0.44 * s], [0.146, 0.155, 0.285], 0.058, -0.12);
    for (const dz of [-0.066, 0.066])
      cord(steel, 0.009, [1.028, 1.495, 0.44 * s + dz], [1.06, 1.578, 0.44 * s + dz]);
  }

  function belt(s: number) {
    for (const [x, y] of [
      [middleSeam, 1.72],
      [rearSeam, 1.692],
    ]) {
      box(mocha, [x, y, 0.741 * s], [0.081, 0.101, 0.042], 0.019);
      box(web, [x - 0.022, (y + 0.853) / 2, 0.708 * s], [0.049, y - 0.853, 0.009], 0.003, 0.052);
      box(satin, [x - 0.018, 1.204, 0.697 * s], [0.055, 0.075, 0.013], 0.006);
      box(ebony, [x - 0.018, 1.192, 0.689 * s], [0.028, 0.024, 0.006]);
    }
    for (const [x, z] of [
      [0.091, 0.188],
      [0.862, 0.1],
    ]) {
      box(ebony, [x, 1.062, z * s], [0.042, 0.144, 0.034], 0.012, 0.217);
      box(red, [x - 0.015, 1.137, z * s], [0.031, 0.011, 0.032], 0.004, 0.217);
    }
  }
  function speaker(x: number, y: number, z: number, s: number, r: number) {
    disk(mocha, [x, y, z], r + 0.008, 0.02);
    disk(ebony, [x, y, z - 0.013 * s], r, 0.016);
    for (let i = -5; i <= 5; i++) {
      const d = i * 0.166 * r;
      box(wool, [x, y + d, z - 0.022 * s], [1.86 * Math.sqrt(r * r - d * d), 0.003, 0.003]);
    }
  }
  function door(s: number, rear: boolean) {
    const from = rear ? middleSeam : frontSeam,
      to = rear ? rearSeam : middleSeam;
    const x = (t: number) => from + (to - from) * t;
    // The rear card cuts back over the wheel housing. A recessed lower
    // pocket, padded armrest and pull sit inboard of the painted panel.
    const w = to - from - 0.072;
    box(mocha, [x(0.5), 1.156, 0.823 * s], [w, 0.305, 0.071], 0.031);
    box(warm, [x(0.5), 1.191, 0.785 * s], [w - 0.045, 0.149, 0.028], 0.014);
    box(dash, [x(0.5), 1.282, 0.819 * s], [w, 0.072, 0.093], 0.03);
    box(hide, [x(0.5), 1.179, 0.768 * s], [w - 0.096, 0.105, 0.013], 0.006);
    const centre = rear ? 0.374 : 0.5,
      width = rear ? w * 0.736 : w;
    box(mocha, [x(centre), 0.951, 0.824 * s], [width, 0.237, 0.068], 0.023);
    box(wool, [x(centre), 0.882, 0.787 * s], [width - 0.023, 0.086, 0.018], 0.009);
    if (rear) {
      box(mocha, [x(0.783), 1.01, 0.821 * s], [0.198, 0.102, 0.064], 0.023, 0.76);
    } else {
      box(dash, [x(0.612), 0.994, 0.755 * s], [0.657, 0.088, 0.092], 0.028);
      box(recess, [x(0.61), 1.037, 0.751 * s], [0.599, 0.008, 0.043], 0.004);
    }
    box(recess, [x(0.251), 1.201, 0.753 * s], [0.131, 0.062, 0.027], 0.013);
    box(satin, [x(0.254), 1.195, 0.738 * s], [0.091, 0.016, 0.013], 0.006);
    box(red, [x(0.209), 1.216, 0.739 * s], [0.017, 0.009, 0.005]);
    box(dash, [x(0.554), 1.091, 0.746 * s], [w * 0.73, 0.079, 0.086], 0.028);
    box(warm, [x(0.714), 1.133, 0.743 * s], [w * 0.355, 0.035, 0.077], 0.016);
    cord(
      mocha,
      0.024,
      [x(0.355), 1.232, 0.777 * s],
      [x(0.38), 1.227, 0.732 * s],
      [x(0.472), 1.125, 0.715 * s],
      [x(0.545), 1.107, 0.733 * s],
    );
    speaker(x(0.158), 0.996, 0.779 * s, s, rear ? 0.061 : 0.08);
    box(ivory, [x(rear ? 0.656 : 0.899), 0.89, 0.777 * s], [0.053, 0.025, 0.011], 0.005);

  }
  function switches(s: number, master: boolean) {
    box(ebony, [-0.37, 1.132, 0.747 * s], [0.163, 0.015, 0.076], 0.007);
    const count = master ? 4 : 1;
    for (let j = 0; j < count; j++) {
      const x = master ? -0.365 + 0.047 * (j % 2) : -0.366,
        z = master ? 0.747 + 0.016 * (j < 2 ? 1 : -1) : 0.747;
      box(mat, [x, 1.144, z * s], [0.038, 0.014, 0.025], 0.004, 0.126);
      box(ivory, [x + 0.008, 1.152, z * s], [0.003, 0.002, 0.012]);
    }
    if (master)
      for (let i = 0; i < 2; i++)
        box(mocha, [-0.416, 1.143, (0.732 + i * 0.031) * s], [0.026, 0.012, 0.023], 0.003);
  }

  function floor() {
    box(wool, [0.129, 0.738, 0], [1.647, 0.045, 1.426], 0.018);
    box(mat, [0.421, 0.779, 0], [0.296, 0.026, 1.31], 0.013);
    for (const s of sides) {
      box(dash, [0.699, 0.761, 0.755 * s], [0.497, 0.046, 0.106], 0.021);
      for (let j = -1; j <= 1; j++)
        box(mat, [0.69, 0.788, (0.757 + 0.022 * j) * s], [0.424, 0.006, 0.005], 0.002);
      box(wool, [-0.604, 0.913, s * 0.446], [0.191, 0.355, 0.615], 0.022, -0.073);
      box(wool, [-0.638, 0.924, s * 0.767], [0.119, 0.312, 0.059], 0.022);
      box(mat, [-0.441, 0.781, s * 0.43], [0.469, 0.018, 0.491], 0.009);
      for (let i = 0; i < 9; i++)
        box(wool, [-0.44, 0.792, (0.253 + i * 0.043) * s], [0.447, 0.004, 0.007]);
    }
  }
  function cargo() {
    box(wool, [1.574, 0.807, 0], [1.16, 0.066, 1.085], 0.018);
    box(wool, [2.039, 0.802, 0], [0.182, 0.066, 1.515], 0.015);
    box(mat, [1.081, 0.885, 0], [0.103, 0.095, 1.096], 0.017);
    box(mat, [1.65, 0.841, 0], [0.93, 0.011, 1.079], 0.005);
    for (const s of sides) {
      box(mocha, [1.683, 1.187, 0.799 * s], [0.978, 0.258, 0.093], 0.035);
      box(dash, [1.69, 1.309, 0.787 * s], [0.98, 0.065, 0.101], 0.025);
      box(warm, [1.692, 1.193, 0.751 * s], [0.816, 0.156, 0.029], 0.014);
      // Inner housings rise above the same arch envelope as the outer
      // stamping. The straight cargo deck ends at the inner faces.
      const tub = new T.Shape();
      tub.moveTo(0.91, 0.775);
      for (let i = 0; i <= 40; i++) {
        const u = i / 20 - 1;
        tub.lineTo(1.43 + 0.524 * u, Math.max(0.85, 0.718 + 0.423 * contour(u, true)));
      }
      tub.lineTo(1.954, 0.775);
      tub.closePath();
      const cover = new T.ExtrudeGeometry(tub, {
        depth: 0.26,
        bevelThickness: 0.019,
        bevelSize: 0.019,
        bevelSegments: 3,
      });
      part(cover, wool, [0, 0, s > 0 ? 0.543 : -0.803]);
      const liner = new T.Shape(tub.getPoints().map((p) => new T.Vector2(p.x * s, p.y)));
      part(new T.ShapeGeometry(liner), ebony, [0, 0, 0.824 * s], [0, s > 0 ? 0 : PI, 0]);
      box(wool, [2.007, 0.933, 0.679 * s], [0.244, 0.204, 0.293], 0.054);
      box(mocha, [1.993, 0.992, 0.745 * s], [0.233, 0.207, 0.041], 0.017);
      box(ebony, [1.989, 1.055, 0.723 * s], [0.052, 0.016, 0.014], 0.005);
      if (s === 1) {
        box(dash, [1.76, 1.189, 0.732], [0.504, 0.121, 0.019], 0.009);
        for (const x of [1.557, 1.962]) disk(satin, [x, 1.19, 0.721], 0.012, 0.009);
      } else speaker(1.706, 1.175, -0.728, s, 0.091);
      box(ivory, [2.04, 1.199, 0.726 * s], [0.077, 0.037, 0.017], 0.007);
      for (const x of [1.156, 1.98]) {
        box(ebony, [x, 0.845, 0.494 * s], [0.062, 0.015, 0.037], 0.006);
        cord(
          satin,
          0.005,
          [x - 0.022, 0.851, 0.494 * s],
          [x - 0.02, 0.864, 0.489 * s],
          [x + 0.018, 0.864, 0.489 * s],
          [x + 0.022, 0.851, 0.494 * s],
        );
      }
      // Fixed jamb and D pillar. Leave the hatch glass and both leaves free.
      box(mocha, [2.12, 1.548, 0.761 * s], [0.116, 0.653, 0.084], 0.039, 0.182);
      cord(
        ebony,
        0.014,
        [2.144, 0.831, 0.701 * s],
        [2.142, 1.231, 0.737 * s],
        [2.077, 1.741, 0.695 * s],
        [2.025, 1.835, 0.636 * s],
        [2.02, 1.842, 0],
      );
    }
    box(dash, [2.101, 0.844, 0], [0.093, 0.027, 1.44], 0.01);
    for (const offset of [-0.023, 0, 0.023])
      box(steel, [2.1 + offset, 0.859, 0], [0.007, 0.003, 1.372]);
  }
  function tailboard() {
    // The carpeted face turns up with the lower leaf. The cargo sill is fixed.
    box(mocha, [2.151, 0.725, 0], [0.041, 0.19, 1.516], 0.017);
    box(wool, [2.129, 0.724, 0], [0.012, 0.158, 1.425], 0.006);
    for (const s of sides) {
      box(ebony, [2.121, 0.729, 0.685 * s], [0.021, 0.084, 0.044], 0.008);
      disk(steel, [2.107, 0.729, 0.685 * s], 0.01, 0.009, true);
    }
  }
  function ceiling() {
    box(warm, [0.962, 1.879, 0], [2.36, 0.037, 1.464], 0.018);
    for (const s of sides) {
      box(inset, [-0.104, 1.847, 0.415 * s], [0.187, 0.039, 0.453], 0.017, 0.045);
      for (const x of [-0.026, 0.725, 1.61]) {
        const z = 0.706 * s;
        cord(
          hide,
          0.014,
          [x - 0.106, 1.866, z],
          [x - 0.091, 1.811, z],
          [x + 0.091, 1.811, z],
          [x + 0.106, 1.866, z],
        );
      }
    }
    box(dash, [-0.179, 1.783, 0], [0.042, 0.068, 0.233], 0.018);
    box(steel, [-0.157, 1.784, 0], [0.005, 0.051, 0.208], 0.002);
    cord(ebony, 0.011, [-0.179, 1.808, 0], [-0.171, 1.875, 0]);
    for (const x of [0.622, 1.767]) {
      box(mocha, [x, 1.854, 0], [0.084, 0.026, 0.158], 0.012);
      box(ivory, [x, 1.841, 0], [0.068, 0.013, 0.136], 0.006);
    }
  }
  return {
    floor,
    wheel,
    cluster,
    fascia,
    stack,
    consoleTrim,
    pedal,
    seat,
    belt,
    door,
    switches,
    cargo,
    tailboard,
    ceiling,
  };
}
