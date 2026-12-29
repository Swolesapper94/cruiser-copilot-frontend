import { bevel } from "./bevel";
import * as T from "three";
import { machining, tau } from "./machining";

// RM184E SA-41, 62, 64. X follows the beam, Z follows the pinion.
// Bearing and tooth forms show relationships, not a machinable gear profile.
export function makeAxle() {
  const {
    tracks,
    group,
    put,
    box,
    gear,
    turn,
    sleeve,
    fasteners,
    rollers,
    radial,
  } = machining("frontAxle");
  for (const s of [-1, 1]) {
    const L = s < 0 ? 2.051 : 3.304;
    sleeve("oxide", s * (0.81 + L * 0.5), 0, 0.293, 0.178, L, "x");
    sleeve("steel", s * (0.94 + L), 0, 0.411, 0.175, 0.28, "x");
    box("oxide", s * (L + 0.391), 0.309, 0, 0.534, 0.12, 0.691);
    sleeve("steel", s * (L + 0.391), 0.407, 0.366, 0.272, 0.106);
    for (let i = 0; i < 3; i++)
      sleeve("oxide", s * (L + 0.736 + i * 0.087), 0, 0.326, 0.281, 0.052, "x");
  }
  put(
    new T.SphereGeometry(1.078, 38, 22, Math.PI, Math.PI).scale(1, 1, 0.802),
    "oxide",
    0,
    0,
  );
  sleeve("steel", 0, 0, 1.096, 0.96, 0.186, "z", 0.011);
  fasteners("z", 0, 0, 0.103, 1.035, 12, 0.06);
  group("beam", 2.173, 0, -2.2);
  for (const s of [-1, 1]) {
    const x = s < 0 ? -2.933 : 4.19;
    sleeve("seal", x, 0, 0.198, 0.104, 0.126, "x");
    sleeve("copper", x + 0.057, 0, 0.142, 0.116, 0.036, "x");
    group("innerSeals", 1.729, 0, -1.175);
  }
  turn(
    "casting",
    0,
    0,
    [
      [1.072, 0],
      [1.091, 0.132],
      [0.883, 0.147],
      [0.534, 0.582],
      [0.394, 1.246],
      [0.287, 1.246],
      [0.32, 0.631],
      [0.815, 0.046],
    ],
    "z",
  );
  sleeve("oxide", 0, -0.244, 0.451, 0.299, 0.951, "z", 1.071);
  group("carrier", 0.587, 4.567, 0.215);
  const py = -0.244;
  sleeve("steel", 0, py, 0.474, 0.149, 0.144, "z", 1.832);
  sleeve("oxide", 0, py, 0.224, 0.139, 0.422, "z", 1.623);
  fasteners("z", 0, py, 1.921, 0.367, 4, 0.067);
  group("flange", -1.19, 2.106, 2.876);
  sleeve("seal", 0, py, 0.328, 0.213, 0.138, "z", 1.486);
  group("seal", -0.926, 1.423, 2.26);
  sleeve("steel", 0, py, 0.345, 0.145, 0.022, "z", 1.408);
  group("slinger", -0.985, 1.165, 2.101);
  sleeve("steel", 0, py, 0.395, 0.21, 0.042, "z", 1.578);
  sleeve("steel", 0, py, 0.395, 0.374, 0.078, "z", 1.547);
  group("deflector", -1.12, 1.728, 2.537);
  sleeve("oxide", 0, py, 0.212, 0.137, 0.149, "z", 1.984, 6);
  group("flangeNut", -1.26, 2.55, 3.226);
  sleeve("brass", 0, py, 0.242, 0.145, 0.022, "z", 0.694);
  group("depthWasher", -0.572, -0.258, 0.983);
  sleeve("steel", 0, py, 0.145, 0, 1.484, "z", 1.063);
  turn(
    "oxide",
    0,
    py,
    [
      [0.109, 0.416],
      [0.169, 0.417],
      [0.252, 0.697],
      [0.11, 0.697],
    ],
    "z",
  );
  spiralTeeth({ put, radial }, py, 12, false);
  for (let i = 0; i < 7; i++)
    sleeve("polished", 0, py, 0.152, 0, 0.018, "z", 1.604 + i * 0.03);
  group("pinion", -0.608, -0.416, 1.083);
  rollers(0, py, 1.289, 0.228, "z");
  group("nose", -0.962, 0.891, 1.944);
  rollers(0, py, 0.782, 0.267, "z");
  group("tail", -0.68, -0.04, 1.019);
  sleeve("oxide", 0, py, 0.202, 0.147, 0.346, "z", 1.046);
  group("spacer", -0.779, 0.441, 1.631);
  turn(
    "oxide",
    0,
    0,
    [
      [0.423, -0.398],
      [0.876, -0.398],
      [0.887, -0.302],
      [0.581, -0.211],
      [0.423, -0.211],
    ],
    "x",
    0,
    64,
  );
  spiralTeeth({ put, radial }, py, 46, true);
  sleeve("oxide", -0.277, 0, 0.716, 0.416, 0.201, "x");
  group("ring", 0, -1.589);
  fasteners("x", -0.16, 0, 0, 0.518, 10, 0.051);
  group("ringBolts", 0.917, -1.312);
  for (const s of [-1, 1]) {
    sleeve("oxide", s * 0.39, 0, 0.465, 0.145, 0.151, "x");
    sleeve("steel", s * 0.501, 0, 0.232, 0.129, 0.317, "x");
    box("oxide", 0, s * 0.384, 0, 0.685, 0.177, 0.292, 0.081);
  }
  group("case", 0.446, 0.02, -0.246);
  for (const s of [-1, 1]) {
    rollers(s * 0.601, 0, 0, 0.311, "x", s);
    group("bearings", 0.085, s * 2.083);
    sleeve("steel", s * 0.765, 0, 0.419, 0.269, 0.144, "x", 0, 12);
    group("adjusters", 0.076, s * 2.745);
    turn(
      "casting",
      s * 0.626,
      0,
      [
        [0.378, -0.135],
        [0.52, -0.135],
        [0.52, 0.135],
        [0.378, 0.135],
      ],
      "x",
      0,
      24,
      Math.PI,
      Math.PI,
    );
    for (const k of [-1, 1])
      sleeve("steel", s * 0.626, 0.112, 0.074, 0, 0.361, "y", s * 0.439 * k, 6);
    group("caps", 0.711, s * 2.269);
    box("steel", s * 0.771, 0.411, 0, 0.106, 0.114, 0.105);
    sleeve("oxide",s*0.77,0.493,0.045,0,0.09,"y",0,6);
    group("adjustLock",0.66,s * 2.824);
    bevel(put, "x", s);
    group(s > 0 ? "leftGear" : "rightGear", -0.08, s*0.628, 0.341);
    sleeve("brass",s*0.285,0,0.235,0.124,0.025,"x");
    group("sideWashers",0.218,s*0.808,0.193);
    gear("steel", s * 0.219, 0, 0, 0.132, 0.1, 0.158, 22, "x");
    group("sides", -0.54, s * 0.561, 0.439);
  }
  sleeve("polished", 0, 0, 0.054, 0, 0.86);
  group("pinShaft", -0.54, 0, -0.418);
  sleeve("polished", 0, 0, 0.046, 0, 0.778, "z");
  group("spiderCross",0.836,0.537);
  for (const s of [-1, 1]) {
    bevel(put,"y",s);
    group("spiders", s*0.414, 0, 0.474);
    sleeve("brass",0,s*0.316,0.155,0.056,0.029);
    group("pinWashers",s*0.721,0,0.474);
    bevel(put,"z",s);
    group("extra", 0.597, 0.403,s*0.666);
  }
  sleeve("steel", 0.755, 0, 0.297, 0.172, 0.256, "x");
  for(const x of [0.676,0.834]) sleeve("oxide",x,0,0.33,0.293,0.025,"x");
  group("sleeve", 0.377, 0.851);
  radial(12, (c,s,a)=>put(new T.BoxGeometry(0.115,0.074,0.055).rotateX(a),"steel",0.604,c*0.231,s*0.231));
  group("dog",0.016,1.028);
  turn(
    "brass",
    0.756,
    0,
    [
      [0.294, -0.074],
      [0.369, -0.074],
      [0.369, 0.074],
      [0.294, 0.074],
    ],
    "x",
    0,
    24,
    Math.PI - 0.369,
    3.878,
  );
  box("brass", 0.755, 0.505, 0, 0.121, 0.456, 0.16);
  group("fork", 1.133, 0.937);
  box("oxide", 0.694, 0.744, 0.151, 0.681, 0.39, 0.596, 0.076);
  sleeve("steel", 0.693, 0.78, 0.213, 0, 0.63, "z", 0.521);
  sleeve("brass", 0.889, 0.973, 0.083, 0, 0.287, "y", 0.211, 6);
  group("actuator", 1.245, 1.487);
  for (const s of [-1, 1]) {
    const len = s < 0 ? 2.86 : 4.117,
      x = s * (0.154 + len * 0.5);
    sleeve("steel", x, 0, 0.099, 0, len, "x");
    for (const end of [-1, 1])
      gear(
        "polished",
        x + end * (len * 0.5 - 0.131),
        0,
        0,
        0.111,
        0.079,
        0.263,
        18,
        "x",
      );
    group(s < 0 ? "right" : "left", -0.967, s * 1.134);
  }
  return tracks;
}

// SA-23 to 32. The joint is concentric with the swivel. The dust
// seal set, axle shaft oil seal and hub grease seal are different parts.
export function makeKnuckle() {
  const {
    tracks,
    group,
    put,
    sleeve,
    turn,
    fasteners,
    gear,
    radial,
    rollers,
    box,
    tube,
  } = machining("knuckle");
  sleeve("oxide", -1.316, 0, 0.42, 0.236, 1.642, "x");
  put(
    new T.SphereGeometry(0.892, 40, 26, 0, tau, 0.538, Math.PI - 1.076).rotateZ(
      -Math.PI / 2,
    ),
    "steel",
    0,
    0,
  );
  group("ball", 0, -2.915);
  for (const [i, name] of ["retainer", "felt", "wiper"].entries()) {
    const x = -0.578 + i * 0.065;
    sleeve(
      i === 0 ? "steel" : i === 1 ? "brass" : "seal",
      x,
      0,
      0.938,
      0.726,
      0.061,
      "x",
    );
    if (!i) fasteners("x", x, 0, 0, 0.856, 6, 0.055);
    group(name, 0, -1.986 + 0.515 * i);
  }
  turn(
    "oxide",
    0,
    0,
    [
      [0.89, -0.45],
      [1.027, -0.45],
      [1.038, -0.307],
      [1.019, 0.18],
      [0.72, 0.725],
      [0.701, 0.822],
      [0.562, 0.822],
      [0.577, 0.696],
      [0.892, 0.153],
    ],
    "x",
  );
  for (const s of [-1, 1]) {
    sleeve("oxide", 0, s * 0.913, 0.406, 0.256, 0.265);
    box("oxide", 0.319, s * 0.696, 0, 0.551, 0.335, 0.712, 0.115);
  }
  sleeve("steel", 0.77, 0, 0.797, 0.569, 0.168, "x");
  fasteners("x", 0.866, 0, 0, 0.704, 8, 0.07);
  group("body", 0.107, 0, -0.33);
  for (const s of [-1, 1]) {
    rollers(0, s * 0.812, 0, 0.235, "y", s);
    sleeve("steel", 0, s * 0.812, 0.311, 0.273, 0.123);
    group(s > 0 ? "top" : "bottom", s * 0.623);
    for (let i = 0; i < 2; i++)
      sleeve(
        i ? "copper" : "brass",
        0,
        s * (1.036 + i * 0.031),
        0.419,
        0.177,
        0.023,
        "y",
        0,
        8,
      );
    group(s > 0 ? "topShim" : "lowShim", s * 0.879);
    sleeve("oxide", 0, s * 1.146, 0.476, 0, 0.152, "y", 0, 8);
    sleeve("polished", 0, s * 0.991, 0.153, 0, 0.351);
    radial(
      4,
      (c, b) =>
        sleeve(
          "steel",
          0.339 * c,
          s * 1.258,
          0.072,
          0,
          0.17,
          "y",
          0.339 * b,
          6,
        ),
      Math.PI / 4,
    );
    if (s < 0) {
      tube("oxide", 0.142, [
        [0, -1.141, 0.123],
        [0.031, -1.181, 0.534],
        [-0.488, -1.109, 1.22],
      ]);
      sleeve("steel", -0.489, -1.11, 0.226, 0.091, 0.216, "y", 1.225);
    }
    group(s > 0 ? "cap" : "arm", s * 1.209);
  }
  gear("polished", -0.104, 0, 0, 0.242, 0.103, 0.351, 6, "x");
  group("race", -0.146, 1.657, 0.186);
  for (const s of [-1, 1])
    turn(
      "steel",
      -0.083 + s * 0.188,
      0,
      [
        [0.096, -0.013],
        [0.128, -0.013],
        [0.128, 0.013],
        [0.096, 0.013],
      ],
      "x",
      0,
      22,
      0.31,
      tau - 0.442,
    );
  group("clips", -0.884, 1.726, 0.468);
  for (const s of [-1, 1])
    sleeve("steel", -0.091 + s * 0.17, 0, 0.335, 0.236, 0.071, "x");
  radial(
    6,
    (c, s) => box("steel", -0.089, c * 0.292, s * 0.292, 0.296, 0.069, 0.068),
    tau / 12,
  );
  group("cage", 0, 2.184);
  radial(6, (c, s, _a, i) => {
    put(new T.SphereGeometry(0.107,24,16),"polished",-0.09,c*0.291,s*0.291);
    group("balls",0.105*c,2.967,0.105*s,i+1);
  });
  turn(
    "steel",
    0,
    0,
    [
      [0.41, -0.347],
      [0.473, -0.264],
      [0.464, 0.106],
      [0.303, 0.352],
      [0.167, 0.395],
      [0.146, 2.31],
      [0, 2.31],
      [0, 0.267],
      [0.377, 0.154],
      [0.4, -0.326],
    ],
    "x",
  );
  gear("steel", 2.152, 0, 0, 0.163, 0.111, 0.321, 25, "x");
  sleeve("oxide", 2.254, 0, 0.17, 0.127, 0.025, "x");
  group("bell", 0, 3.843);
  turn(
    "casting",
    0,
    0,
    [
      [0.209, 0.858],
      [0.695, 0.858],
      [0.695, 1.007],
      [0.374, 1.01],
      [0.331, 1.228],
      [0.277, 1.247],
      [0.277, 1.639],
      [0.225, 1.692],
      [0.225, 2.122],
      [0.181, 2.122],
      [0.181, 0.88],
    ],
    "x",
  );
  fasteners("x", 1.018, 0, 0, 0.61, 8, 0.063);
  for (let j = 0; j < 9; j++)
    sleeve("polished", 1.812 + j * 0.035, 0, 0.231, 0.222, 0.015, "x");
  group("spindle", 0, 6.537);
  sleeve("brass", 1.094, 0, 0.19, 0.15, 0.36, "x");
  group("bush", 0, 5.626);
  turn(
    "oxide",
    1,
    0,
    [
      [0.42, 0],
      [1.23, 0.141],
      [1.244, 0.228],
      [1.202, 0.228],
      [1.194, 0.175],
      [0.42, 0.033],
    ],
    "x",
    0,
    44,
    0.26,
    4.982,
  );
  sleeve("seal", 1.049, 0, 0.468, 0.335, 0.061, "x");
  group("shield", 0, 8.389);
  return tracks;
}

export function makeHub() {
  const {
    tracks,
    put,
    turn,
    group,
    sleeve,
    rollers,
    fasteners,
    gear,
    radial,
    box,
  } = machining("hub");
  turn(
    "casting",
    0,
    0,
    [
      [0.34, -0.779],
      [0.599, -0.779],
      [0.584, -0.291],
      [0.945, -0.284],
      [0.945, -0.089],
      [0.534, -0.089],
      [0.456, 0.59],
      [0.547, 0.604],
      [0.547, 0.771],
      [0.31, 0.771],
      [0.31, 0.135],
      [0.249, 0.085],
      [0.249, -0.105],
      [0.342, -0.158],
    ],
    "x",
  );
  group("barrel");
  for (const x of [-0.648, -0.451])
    sleeve("steel", x, 0, 1.475, 0.812, 0.105, "x");
  radial(36, (c, s, a) => {
    put(
      new T.BoxGeometry(0.098, 0.523, 0.041).rotateX(a),
      "oxide",
      -0.55,
      c * 1.147,
      s * 1.147,
    );
  });
  sleeve("oxide", -0.458, 0, 0.916, 0.605, 0.302, "x");
  group("disc", 0, -2.209);
  radial(6, (c, s) => {
    const y = c * 0.761,
      z = s * 0.761;
    sleeve("steel", -0.021, y, 0.052, 0, 0.661, "x", z, 14);
    sleeve("oxide", -0.363, y, 0.093, 0, 0.091, "x", z, 6);
    for (let k = 0; k < 7; k++)
      sleeve("polished", 0.096 + k * 0.029, y, 0.058, 0, 0.012, "x", z, 12);
  });
  group("studs", 0.141, 0.464);
  sleeve("seal", -0.762, 0, 0.37, 0.232, 0.113, "x");
  sleeve("brass", -0.822, 0, 0.323, 0.285, 0.027, "x");
  group("seal", 0, -1.587);
  for (const s of [-1, 1]) {
    const r = s < 0 ? 0.325 : 0.273;
    rollers(0.444 * s, 0, 0, r, "x", s);
    group(s < 0 ? "inner" : "outer", 0, s * 1.074);
    sleeve("steel", 0.417 * s, 0, r * 1.332, r * 1.153, r * 0.58, "x");
    group(s < 0 ? "inCup" : "outCup", 0, s * 0.661);
  }
  for (const [i, name] of ["washer", "adjust", "tab", "lock"].entries()) {
    const x = 0.513 + i * 0.075;
    if (i === 2) gear("brass", x, 0, 0, 0.298, 0.214, 0.026, 12, "x");
    else
      sleeve(
        i ? "steel" : "oxide",
        x,
        0,
        0.337,
        0.215,
        i ? 0.074 : 0.033,
        "x",
        0,
        i ? 6 : 32,
      );
    group(name, 0, 1.404 + i * 0.433);
  }
  sleeve("oxide", 0.884, 0, 0.522, 0.157, 0.202, "x");
  gear("steel", 0.965, 0, 0, 0.237, 0.141, 0.164, 22, "x");
  // The alternative couplings share the spindle axis, never two offset rows.
  group("flange", 0, 3.144);
  sleeve("casting", 1.021, 0, 0.544, 0.312, 0.458, "x");
  gear("polished", 1.049, 0, 0, 0.284, 0.149, 0.307, 18, "x");
  group("clutch", 0, 3.144);
  sleeve("oxide", 1.327, 0, 0.471, 0, 0.174, "x");
  sleeve("steel", 1.452, 0, 0.338, 0, 0.106, "x");
  box("copper", 1.539, 0, 0, 0.117, 0.577, 0.142);
  fasteners("x", 1.425, 0, 0, 0.413, 6, 0.045);
  group("dial", 0, 4.689);
  radial(6, (c, s) =>
    turn(
      "brass",
      1.011,
      0.411 * c,
      [
        [0.043, -0.062],
        [0.085, 0.066],
        [0.043, 0.066],
      ],
      "x",
      0.411 * s,
    ),
  );
  fasteners("x", 1.089, 0, 0, 0.411, 6, 0.081);
  group("cone", 0, 3.798);
  turn(
    "oxide",
    1.174,
    0,
    [
      [0.138, -0.019],
      [0.188, -0.019],
      [0.188, 0.019],
      [0.138, 0.019],
    ],
    "x",
    0,
    38,
    0.256,
    tau - 0.491,
  );
  group("snap", 0, 4.302);
  turn(
    "steel",
    1.186,
    0,
    [
      [0.201, -0.083],
      [0.231, -0.083],
      [0.231, 0.052],
      [0.198, 0.134],
      [0, 0.167],
      [0, 0.123],
      [0.183, 0.096],
      [0.201, 0.055],
    ],
    "x",
  );
  group("cap", 0, 4.802);
  return tracks;
}

// Teeth follow a tapered, curved path across each face. No ratio is
// encoded here. The inspection data comes from the indexed manual.
export function spiralTeeth(
  { put, radial }: Pick<ReturnType<typeof machining>, "put" | "radial">,
  py: number,
  count: number,
  ring: boolean,
) {
  radial(count, (_c, _s, angle) => {
    const g = new T.BoxGeometry(1, 1, 1, 1, 1, 7);
    const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const across = p.getX(k),
        height = p.getY(k),
        t = p.getZ(k) + 0.5;
      const a =
        angle +
        (ring ? 1 : -1) * (0.117 * t + 0.068 * t * t) +
        ((across * tau) / count) * (0.418 - 0.19 * height);
      const radius = ring
        ? 0.586 + 0.301 * t
        : 0.184 + 0.079 * t + height * 0.079;
      if (ring)
        p.setXYZ(
          k,
          -0.215 - 0.077 * t + height * 0.096,
          Math.cos(a) * radius,
          Math.sin(a) * radius,
        );
      else
        p.setXYZ(
          k,
          Math.cos(a) * radius,
          py + Math.sin(a) * radius,
          0.438 + t * 0.261,
        );
    }
    // Local box axes map to tangential, normal and longitudinal axes.

    const index = g.index!;
    if (!ring)
      for (let k = 0; k < index.count; k += 3) {
        const u = index.getX(k);
        index.setX(k, index.getX(k + 2));
        index.setX(k + 2, u);
      }
    g.computeVertexNormals();
    put(g, "steel", 0, 0);
  });
}
