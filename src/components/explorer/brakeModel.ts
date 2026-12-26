import * as T from "three";
import { gearTools } from "./gearTools";
import { tau } from "./machining";

export function makeFrontBrake() {
  return corner("frontBrake");
}
export function makeRearDisc() {
  return corner("rearDisc");
}
export function makeRearDrum() {
  return corner("rearDrum");
}

// BR-34, 41, 50 and 57. X points outboard. The parking drum inside
// the rear disc shares its axis but has no wheel cylinder or hydraulics.
function corner(id: "frontBrake" | "rearDisc" | "rearDrum") {
  const {
    group,
    tracks,
    hole,
    turn,
    plate,
    box,
    race,
    put,
    radial,
    tube,
    sleeve,
    spring,
    gear,
  } = gearTools(id);
  const front = id === "frontBrake",
    drum = id === "rearDrum";
  const bell = drum ? 1.19 : front ? 0.679 : 0.828;
  const face = drum ? 0.433 : front ? 0.319 : 0.545;
  const flange = new T.Shape();
  flange.absarc(0, 0, bell - 0.021, 0, tau);
  hole(flange, 0, 0, 0.294);
  radial(6, (c, s) => hole(flange, 0.468 * c, 0.468 * s, 0.061));
  if (!front) hole(flange, 0, -0.62, 0.044);
  plate(flange, "steel", face, 0, 0, 0.086, "x");
  turn(
    "oxide",
    0,
    0,
    [
      [bell - 0.084, drum ? -0.314 : -0.092],
      [bell + 0.022, drum ? -0.314 : -0.092],
      [bell + 0.022, face - 0.031],
      [bell - 0.021, face + 0.046],
      [bell - 0.057, face + 0.046],
      [bell - 0.084, face - 0.046],
    ],
    "x",
    0,
    72,
  );
  race(face + 0.049, 0, 0.638, 0.596, 0.009, "polished");
  if (drum) {
    race(-0.304, 0, 1.268, 1.119, 0.113, "steel");
    for (let i = 0; i < 3; i++)
      race(-0.147 + 0.085 * i, 0, 1.238, 1.201, 0.039, "oxide");
  }
  const offset = drum ? 2.181 : front ? 0 : 1.547;
  group(
    drum ? "drum" : "hat",
    drum ? 0 : front ? -0.822 : -0.37,
    offset + (drum ? 0 : 0.985),
  );
  if (!drum) {
    const b = front ? 0.127 : 0.096;
    for (const s of [-1, 1]) {
      race(s * (b - 0.033), 0, 1.321, bell - 0.044, 0.066, "steel", 0, 80);
      race(s * (b + 0.002), 0, 1.312, bell + 0.057, 0.008, "polished", 0, 96);
      for (const r of [1.284, bell + 0.092])
        race(s * (b + 0.007), 0, r, r - 0.008, 0.003, "steel", 0, 96);
    }
    radial(54, (c, s, a) =>
      put(
        new T.BoxGeometry(2 * b - 0.129, 1.324 - bell - 0.077, 0.024).rotateX(
          a,
        ),
        "oxide",
        0,
        (c * (1.32 + bell)) / 2,
        (s * (1.32 + bell)) / 2,
      ),
    );
    group("disc", front ? -0.753 : -0.372, offset);
    const py = 1.045;
    // Curved friction material and separate tabbed backing plates.
    for (const side of [-1, 1]) {
      const u = side * (b + 0.133),
        loc = front ? side * 0.645 : side * 0.662 + 0.737;
      const pad = new T.Shape();
      pad.moveTo(-0.593, -0.011);
      pad.lineTo(-0.593, 0.119);
      pad.lineTo(-0.512, 0.119);
      pad.lineTo(-0.447, 0.243);
      pad.quadraticCurveTo(0, 0.359, 0.447, 0.243);
      pad.lineTo(0.512, 0.119);
      pad.lineTo(0.593, 0.119);
      pad.lineTo(0.593, -0.011);
      pad.lineTo(0.493, -0.028);
      pad.lineTo(0.414, -0.202);
      pad.quadraticCurveTo(0, -0.121, -0.414, -0.202);
      pad.lineTo(-0.493, -0.028);
      pad.closePath();
      for (const s of [-1, 1]) if (front) hole(pad, 0.388 * s, 0.164, 0.045);
      plate(pad, "oxide", u, py, 0, 0.052, "x");
      for (const s of [-1, 1]) {
        turn(
          "seal",
          u - 0.076 * side,
          0,
          [
            [front ? 0.815 : 0.916, -0.048],
            [1.28, -0.048],
            [1.28, 0.048],
            [front ? 0.815 : 0.916, 0.048],
          ],
          "x",
          0,
          26,
          tau * 0.75 + (s < 0 ? -0.384 : 0.012),
          0.372,
        );
      }
      group(side < 0 ? "inner" : "outer", 0.335, loc);
      plate(pad, "steel", u + 0.044 * side, py, 0, 0.013, "x");
      box("oxide", u + 0.051 * side, py + 0.009, 0, 0.013, 0.227, 0.607, 0.005);
      for (let i = -3; i <= 3; i++)
        box(
          "polished",
          u + 0.062 * side,
          py + 0.009,
          i * 0.085,
          0.016,
          0.209,
          0.037,
          0.007,
        );
      group(front ? "shim" : "shims", 0.471, loc + side * 0.412);
    }
    box("steel", -b - 0.102, py - 0.036, 0.534, 0.163, 0.047, 0.079);
    box("steel", -b - 0.178, py - 0.099, 0.534, 0.03, 0.145, 0.079);
    group(front ? "wear" : "shims", 0.081, front ? -1.093 : -0.34, 0.286);
    const radius = front ? 0.172 : 0.244;
    for (const side of front ? [-1, 1] : [-1]) {
      for (const i of front ? [-1, 1] : [0]) {
        const h = i * 0.237,
          u = side * 0.473,
          loc = front ? side * 2.137 : -1.013;
        turn(
          "polished",
          u,
          py,
          [
            [radius * 0.75, -0.17],
            [radius, -0.17],
            [radius, 0.137],
            [radius * 0.88, 0.163],
            [0, 0.163],
            [0, 0.102],
            [radius * 0.75, 0.102],
          ].map(([r, p]) => [r, p * side] as [number, number]),
          "x",
          h,
        );
        race(
          u - side * 0.117,
          py,
          radius + 0.005,
          radius - 0.007,
          0.023,
          "oxide",
          h,
        );
        const away = front ? i * 0.373 : 0;
        group(
          front ? (side === 1 ? "out" : "in") + (i === 1 ? 2 : 1) : "piston",
          0.379 - i * 0.265,
          loc,
          away,
        );
        race(
          u - side * 0.032,
          py,
          radius + 0.029,
          radius - 0.003,
          0.043,
          "seal",
          h,
        );
        group("seal", 0.376 - i * 0.265, loc + side * 0.279, away);
        for (let j = 0; j < 3; j++)
          race(
            u - side * (0.174 - 0.032 * j),
            py,
            radius + 0.028 + j * 0.009,
            radius - 0.012,
            0.029,
            "seal",
            h,
          );
        race(
          u - side * 0.112,
          py,
          radius + 0.056,
          radius + 0.038,
          0.019,
          "polished",
          h,
        );
        group(
          front ? "boots" : "boot",
          0.375 - i * 0.265,
          loc - side * 0.395,
          away,
        );
        race(
          u + side * 0.039,
          py,
          radius + 0.078,
          radius + 0.017,
          0.336,
          "casting",
          h,
        );
        race(u + side * 0.198, py, radius + 0.046, 0, 0.096, "casting", h);
        race(u + side * 0.245, py, radius - 0.021, 0, 0.019, "steel", h);
      }
    }
    for (const s of [-1, 1]) {
      box("casting", 0, 1.36, 0.432 * s, 1.134, 0.178, 0.211, 0.061);
      for (const side of [-1, 1]) {
        if (side < 0 || front)
          box(
            "casting",
            0.522 * side,
            1.221,
            s * 0.291,
            0.261,
            0.336,
            0.427,
            0.091,
          );
        else
          box("casting", 0.423, 1.156, s * 0.236, 0.189, 0.461, 0.329, 0.085);
        if (front)
          race(side * 0.41, py + 0.168, 0.098, 0.04, 0.34, "casting", 0.39 * s);
      }
      if (front) {
        race(-0.613, 0.87, 0.14, 0.066, 0.171, "casting", 0.506 * s);
        box("casting", -0.621, 0.981, 0.453 * s, 0.117, 0.216, 0.177);
        race(0.584, 1.352, 0.066, 0, 0.081, "steel", 0.434 * s, 6);
      }
    }
    if (!front) box("casting", 0.427, 1.199, 0, 0.192, 0.26, 0.797, 0.079);
    group("body", front ? 1.589 : 1.724, front ? -0.456 : 0.694);
    sleeve("steel", -0.53, 1.467, 0.067, 0.022, 0.189, "y", -0.314, 6);
    sleeve("seal", -0.53, 1.583, 0.06, 0, 0.132, "y", -0.314);
    group("bleed", front ? 1.808 : 1.862, front ? -0.716 : 0.452);
    race(-0.759, py, 0.094, 0.031, 0.181, "brass", 0, 6);
    tube("steel", 0.033, [
      [-0.837, py, 0],
      [-1.021, py, 0],
      [-1.097, 1.272, 0.075],
      [-1.291, 1.46, 0.136],
      [-1.65, 1.454, 0.124],
    ]);
    group(front ? "pipe" : "line", 1.417, front ? -1.146 : -0.653);
    if (front) {
      for (const s of [-1, 1]) {
        race(0, py + 0.168, 0.036, 0, 1.356, "polished", 0.39 * s);
        race(0.691, py + 0.168, 0.065, 0, 0.036, "steel", 0.39 * s);
      }
      group("pins", 1.668, 1.248);
      tube("steel", 0.012, [
        [-0.633, 1.212, -0.401],
        [-0.661, 1.236, -0.475],
        [-0.62, 1.266, -0.284],
        [-0.633, 1.209, 0.406],
        [-0.633, 1.184, 0.431],
        [-0.648, 1.191, 0.29],
      ]);
      group("wire", 1.985, 1.322);
      for (const s of [-1, 1])
        tube("steel", 0.02, [
          [s * 0.198, 1.204, -0.398],
          [s * 0.254, 1.241, -0.352],
          [s * 0.193, 1.332, 0],
          [s * 0.249, 1.241, 0.345],
          [s * 0.192, 1.223, 0.409],
        ]);
      tube("steel", 0.021, [
        [-0.192, 1.332, 0],
        [0, 1.272, 0],
        [0.192, 1.332, 0],
      ]);
      group("spring", 2.244, 1.254);
      return tracks;
    }
    box("oxide", -0.435, 0.815, 0, 0.136, 0.144, 1.387);
    for (const s of [-1, 1]) {
      box("oxide", -0.374, 0.966, s * 0.654, 0.227, 0.413, 0.168);
      box("oxide", 0, 1.067, s * 0.661, 0.691, 0.132, 0.117);
      race(-0.529, 1.128, 0.132, 0.067, 0.347, "casting", 0.644 * s);
      race(-0.486, 0.814, 0.139, 0.065, 0.197, "oxide", 0.576 * s);
    }
    group("bracket", 1.268, -1.575, -0.423);
    for (const s of [-1, 1]) {
      const h = s * 0.636;
      box("steel", 0, 1.065, h, 0.672, 0.113, 0.059);
      group("supports", 0.564, 0.719, s * 0.247);
      race(-0.557, 1.129, 0.059, 0, 0.659, "polished", h);
      race(-0.864, 1.129, 0.094, 0, 0.129, "steel", h, 6);
      group(s === 1 ? "main" : "sub", 1.298, -2.874, 0.304 * s);
      for (let j = 0; j < 5; j++)
        race(
          -0.471 + j * 0.039,
          1.129,
          0.117 - j * 0.007,
          0.056,
          0.034,
          "seal",
          h,
        );
      group("bush", 1.28, -2.316, 0.304 * s);
    }
  }

  const r = bell - 0.112,
    y = drum ? 0 : -0.301,
    k = drum ? 1 : 0.71;
  // Separate webs, shoe tables and friction linings.
  race(-0.282, 0, r + 0.137, 0.301, 0.069, "oxide", 0, 75);
  for (const q of [0.511, r + 0.063])
    race(-0.237, 0, q, q - 0.054, 0.058, "steel");
  fastenBack();
  function fastenBack() {
    radial(
      4,
      (c, s) => race(-0.178, 0.403 * c, 0.053, 0, 0.067, "steel", s * 0.403, 6),
      tau / 8,
    );
  }
  group("back", y, drum ? -2.414 : -2.782);
  for (const s of [-1, 1]) {
    const a = (s === 1 ? 0 : Math.PI) - 1.124;
    for (const [outer, inner, w, f] of [
      [r, r - 0.061, 0.342 * k, "seal"],
      [r - 0.062, r - 0.104, 0.371 * k, "oxide"],
      [r - 0.102, r - 0.294 * k, 0.051, "steel"],
    ] as const)
      turn(
        f,
        0.088,
        0,
        [
          [inner, -w / 2],
          [outer, -w / 2],
          [outer, w / 2],
          [inner, w / 2],
        ],
        "x",
        0,
        45,
        a,
        2.248,
      );
    for (const v of [-1, 1])
      box(
        "steel",
        0.086,
        v * (r - 0.184 * k) * 0.858,
        s * (r - 0.189 * k) * 0.405,
        0.066,
        0.121,
        0.208 * k,
      );
    group(
      drum ? (s === 1 ? "front" : "rear") : "shoes",
      y,
      drum ? -0.712 : -1.307,
      s * (drum ? 0.329 : 0.298),
    );
    const h = (r - 0.175 * k) * s;
    race(0.05, 0, 0.031, 0, 0.512, "polished", h);
    spring(0.18, 0, h, 0.079, 0.149);
    race(0.262, 0, 0.091, 0.022, 0.031, "steel", h);
    group("hold", y, drum ? -0.433 : -0.946, s * (drum ? 0.773 : 0.414));
  }
  for (const s of [-1, 1]) {
    const v = s * (r - 0.312 * k);
    sleeve("steel", 0.189, v, 0.063, 0, 1.207 * k, "z");
    for (let i = 0; i < 10; i++)
      sleeve(
        "steel",
        0.189,
        v,
        0.072,
        0,
        0.033 * k,
        "z",
        (-0.337 + 0.047 * i) * k,
      );
    if (drum ? s > 0 : s < 0) {
      gear("brass", 0.189, v, 0.144 * k, 0.11, 0.044, 0.066, 18);
      sleeve("oxide", 0.189, v, 0.083, 0.052, 0.361 * k, "z", 0.367 * k);
      group("adjust", y + s * 0.755 * k, drum ? 0.224 : -0.376);
    } else {
      if (drum) box("steel", 0.176, v, 0, 0.118, 0.154, 0.437);
      else
        for (let j = 0; j < 7; j++)
          sleeve("steel", 0.189, v, 0.085, 0.066, 0.026, "z", 0.07 + 0.042 * j);
      group(
        drum ? "back" : "strut",
        drum ? y : y + 0.252,
        drum ? -2.414 : -0.626,
      );
    }
    const h = s * (r - 0.428 * k);
    const coords = Array.from(
      { length: 161 },
      (_, i): [number, number, number] => [
        0.231 + 0.046 * Math.sin(i * 0.614),
        h + 0.046 * Math.cos(i * 0.614),
        (0.005 * i - 0.4) * k,
      ],
    );
    put(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(coords.map((p) => new T.Vector3(...p))),
        220,
        0.013,
        7,
      ),
      "steel",
      0,
      0,
    );
    for (const v of [-1, 1])
      tube("steel", 0.015, [
        [0.231, h, v * 0.395 * k],
        [0.229, h, 0.581 * v * k],
        [0.155, h + 0.039 * s, 0.644 * v * k],
        [0.081, h, 0.602 * v * k],
      ]);
    group(
      drum ? (s === 1 ? "return" : "anchor") : "springs",
      y + s * 0.27 * k,
      drum ? 0.304 : -0.226,
    );
  }
  tube("oxide", 0.052, [
    [0.014, 0.649 * k, -0.563 * k],
    [0.017, 0.266 * k, -0.742 * k],
    [0.021, -0.533 * k, -0.584 * k],
  ]);
  race(0.052, 0.649 * k, 0.09, 0.033, 0.073, "polished", -0.569 * k);
  group("lever", y, drum ? -0.001 : -0.721, -0.901);
  sleeve("oxide", -0.242, -0.538 * k, 0.107, 0.055, 0.518, "z", -0.782 * k);
  for (let i = 0; i < 4; i++)
    sleeve(
      "seal",
      -0.242,
      -0.538 * k,
      0.119 - i * 0.011,
      0.051,
      0.057,
      "z",
      -0.981 * k - 0.061 * i,
    );
  if (drum) group("bell", y - 0.847, -1.264, -0.48);
  tube("seal", 0.037, [
    [-0.12, -0.538 * k, -0.589 * k],
    [-0.241, -0.538 * k, -1.203 * k],
    [-0.602, -0.633, -1.331],
    [-1.148, -0.715, -1.442],
  ]);
  if (drum) race(-0.133, -0.539, 0.152, 0.047, 0.081, "steel", -0.589);
  group("cable", y - 0.933, -1.425, -0.741);
  if (!drum) return tracks;
  sleeve("casting", 0, 0.821, 0.172, 0.117, 0.513, "z");
  race(-0.149, 0.821, 0.16, 0.049, 0.203, "casting");
  group("cylinder", 1.141, -1.086);
  race(-0.281, 0.861, 0.066, 0.024, 0.144, "steel", 0, 6);
  tube("steel", 0.029, [
    [-0.352, 0.861, 0],
    [-0.62, 0.894, 0],
    [-0.74, 1.267, 0.066],
    [-1.008, 1.368, 0.091],
  ]);
  group("pipe", 1.223, -1.538);
  sleeve("steel", -0.133, 1.036, 0.052, 0.027, 0.203, "y", 0, 6);
  sleeve("seal", -0.133, 1.167, 0.048, 0, 0.112);
  group("bleed", 1.652, -1.242);
  for (const s of [-1, 1]) {
    sleeve("seal", 0, 0.821, 0.117, 0.055, 0.075, "z", s * 0.127);
    group("cups", 1.14, -1.086, s * 0.318);
    sleeve("polished", 0, 0.821, 0.114, 0, 0.148, "z", s * 0.216);
    sleeve("steel", 0, 0.821, 0.063, 0, 0.157, "z", s * 0.344);
    group("pistons", 1.14, -1.086, s * 0.628);
    for (let i = 0; i < 3; i++)
      sleeve(
        "seal",
        0,
        0.821,
        0.161 - i * 0.023,
        0.066,
        0.042,
        "z",
        s * (0.26 + i * 0.047),
      );
    group("boots", 1.14, -1.086, s * 1.187);
  }
  for (let i = 0; i < 6; i++)
    sleeve("steel", 0, 0.821, 0.08, 0.059, 0.016, "z", -0.092 + i * 0.036);
  group("expander", 1.786, -0.551, 0.397);
  box("steel", 0.246, 0.673, 0.396, 0.051, 0.282, 0.164);
  race(0.263, 0.637, 0.062, 0.025, 0.065, "polished", 0.411);
  group("pawl", 0.392, 0.542, 0.512);
  spring(0.247, 0.431, 0.467, 0.052, 0.283, "y");
  group("spring", 0.31, 0.569, 0.527);
  return tracks;
}
