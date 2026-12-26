import { coach, sides, aperture } from "./coachTools";
import type { Finish } from "./machining";

function upholstery(id: string) {
  const m = coach(id),
    { box, tube, ring } = m;
  function head(x = 0) {
    for (const s of sides)
      ring("chrome", 0.029, 0.396, 0, x + s * 0.212, -0.254, 0, "y");
    box("vinyl", x, 0, 0, 0.857, 0.469, 0.345, 0.138);
    box("suede", x, 0, 0.081, 0.774, 0.389, 0.226, 0.094);
  }
  function cushion(w: number, upright: boolean, f: Finish = "suede") {
    const h = upright ? 1.602 : 1.467;
    const layer = (
      finish: Finish,
      x: number,
      y: number,
      z: number,
      a: number,
      b: number,
      c: number,
      r: number,
    ) =>
      upright
        ? box(finish, x, y, z, a, b, c, r)
        : box(finish, x, z, -y, a, c, b, r);
    const trim = f === "suede" ? "vinyl" : f;
    layer(trim, 0, 0, 0, w, h, 0.283, 0.129);
    for (const x of sides)
      layer(
        trim,
        x * (w * 0.5 - 0.139),
        0,
        0.082,
        0.293,
        h * 0.984,
        0.341,
        0.134,
      );
    for (let i = -2; i <= 2; i++)
      layer(f, 0, i * h * 0.174, 0.122, w - 0.504, h * 0.177, 0.144, 0.051);
    for (const x of sides) {
      const u = x * (w * 0.5 - 0.275);
      const line: [number, number, number][] = [
        [-0.399, 0.144],
        [-0.345, 0.189],
        [0.347, 0.189],
        [0.399, 0.141],
      ].map(([a, b]) => (upright ? [u, h * a, b] : [u, b, -h * a]));
      tube("weave", 0.011, line);
    }
  }
  return { ...m, head, cushion };
}
export function frontSeat() {
  const { tracks, part, box, ring, rim, plate, tube, motor, head, cushion } =
    upholstery("frontSeat");
  for (const x of sides)
    for (const z of sides) {
      const foot = aperture(0.195, 0.296, 0, 0, 0.047);
      foot.holes.push(aperture(0.082, 0.105, 0, 0, 0.039));
      plate(foot, "steel", x * 0.558, 0, z * 0.59, 0.044, "y");
      box("oxide", x * 0.558, 0.052, z * 0.489, 0.182, 0.106, 0.059);
    }
  part("feet", 0, 0, 0, -1.205, -1.797);
  for (const x of sides)
    for (const z of sides) {
      ring("steel", 0.032, 0.182, 0, x * 0.558, 0, z * 0.589, "y");
      ring("polished", 0.072, 0.053, 0, x * 0.558, 0.094, z * 0.589, "y", 6);
      ring("oxide", 0.076, 0.016, 0.031, x * 0.558, 0.056, z * 0.589, "y");
    }
  part("bolts", 0, -0.028, 0, -3.267, -1.805);
  for (const x of sides) {
    box("oxide", x * 0.558, 0, 0, 0.166, 0.049, 1.209);
    for (const s of sides)
      box("steel", x * 0.558 + s * 0.069, 0.051, 0, 0.031, 0.096, 1.213);
    for (let i = -7; i <= 7; i++)
      box("resin", x * 0.558 + 0.082, 0.065, i * 0.063, 0.014, 0.036, 0.039);
  }
  part("fixed", 0, 0.102, 0, -1.199, -1.087);
  for (const x of sides) {
    box("steel", x * 0.558, 0, 0, 0.107, 0.081, 1.021);
    box("oxide", x * 0.558, 0.052, 0, 0.181, 0.041, 1.024);
    for (const s of sides)
      ring("polished", 0.049, 0.097, 0.019, x * 0.558, -0.019, s * 0.389, "x");
  }
  part("slides", 0, 0.188, 0, -1.196, -0.41);
  for (const s of sides) {
    box("steel", s * 0.644, 0, 0, 0.026, 0.146, 0.259);
    for (const z of [-0.059, 0, 0.059])
      box("brass", s * 0.607, -0.061, z, 0.091, 0.04, 0.023);
  }
  part("pawls", 0, 0.185, 0.166, -3.194, -0.865);
  tube("oxide", 0.027, [
    [-0.644, 0, 0],
    [-0.629, 0, 0.451],
    [-0.474, 0.037, 0.687],
    [0.473, 0.037, 0.687],
    [0.634, 0, 0.451],
    [0.644, 0, 0],
  ]);
  box("seal", 0, 0.037, 0.721, 0.609, 0.103, 0.085, 0.042);
  part("bar", 0, 0.209, 0.181, -3.178, -1.066);
  motor(0.118, 0.381);
  for (const s of sides) {
    ring("steel", 0.027, 0.836, 0, s * 0.474);
    ring("brass", 0.071, 0.13, 0.028, s * 0.474);
    box("oxide", s * 0.299, 0, 0, 0.382, 0.082, 0.093);
  }
  part("drive", 0, 0.203, 0, -3.156, -0.13);
  const pan = aperture(1.493, 1.344, 0, 0, 0.167);
  pan.holes.push(aperture(1.173, 1.049, 0, 0, 0.101));
  plate(pan, "oxide", 0, 0, 0, 0.089, "y");
  for (const s of sides) box("steel", s * 0.694, 0.088, 0, 0.091, 0.152, 1.069);
  part("pan", 0, 0.301, 0, -1.212, 0.28);
  for (let i = -2; i <= 2; i++) {
    const line = Array.from(
      { length: 16 },
      (_, n): [number, number, number] => [
        i * 0.224 + (n % 2 ? 0.041 : -0.041),
        0.001,
        n * 0.078 - 0.577,
      ],
    );
    tube("steel", 0.014, line);
  }
  part("mat", 0, 0.423, 0, -3.174, 0.591);
  cushion(1.433, false, "sand");
  part("foam", 0, 0.582, 0, -1.206, 1.123);
  cushion(1.539, false);
  box("vinyl", 0, -0.15, 0, 1.515, 0.184, 1.452, 0.075);
  part("cover", 0, 0.662, 0, -1.207, 2.092);
  for (const s of sides) {
    ring("oxide", 0.196, 0.124, 0.068, s * 0.745, 0, 0, "x");
    ring("steel", 0.123, 0.166, 0.028, s * 0.742, 0, 0, "x");
    box("steel", s * 0.743, 0.162, 0, 0.058, 0.412, 0.129);
  }
  part("hinge", 0, 0.684, -0.593, 1.266, -0.948);
  rim("oxide", 1.369, 1.616, 0.113, 0.081);
  for (let i = -2; i <= 2; i++)
    tube("steel", 0.018, [
      [-0.628, i * 0.263, 0],
      [0, i * 0.263, 0.068],
      [0.632, i * 0.263, 0],
    ]);
  part("back", 0, 1.543, -0.607, 0.897, 0.568);
  cushion(1.592, true);
  part("pad", 0, 1.59, -0.571, 2.816, 0.572);
  head();
  part("head", 0, 2.734, -0.572, 1.823, 2.107);
  box("vinyl", 0, 0, 0, 0.107, 0.323, 1.333, 0.052);
  ring("resin", 0.104, 0.124, 0, 0.027, 0.033, -0.491, "x");
  box("oxide", 0.058, 0.067, -0.297, 0.094, 0.086, 0.369);
  part("shield", 0.771, 0.494, 0, 2.997, -1.04);
  return tracks;
}
export function rearSeats() {
  const { tracks, part, box, ring, tube, head, cushion, latch } =
    upholstery("rearSeats");
  for (const x of sides)
    for (const z of sides) {
      box("steel", x * 1.066, 0.049, z * 0.48, 0.254, 0.085, 0.287);
      ring("oxide", 0.07, 0.09, 0.033, x * 1.066, 0.113, z * 0.482, "y");
    }
  part("feet", 0, 0, 0, -2.045, -1.914);
  cushion(2.854, false);
  part("base", 0, 0.313, 0, -2.049, -0.706);
  for (const s of sides) {
    box("steel", s * 1.458, 0.158, 0, 0.077, 0.491, 0.208);
    ring("oxide", 0.157, 0.118, 0.051, s * 1.458, 0, 0, "x");
  }
  part("hinge", 0, 0.363, -0.567, -2.168, -1.286);
  cushion(2.83, true);
  part("back", 0, 1.218, -0.635, -2.047, 0.738);
  for (const x of sides) latch(x * 1.114, 0);
  part("latch", 0, 1.508, -0.843, -2.071, 1.889);
  for (const x of sides)
    box("vinyl", x * 1.527, 0, 0, 0.106, 0.273, 0.489, 0.051);
  part("covers", 0, 0.299, -0.509, -2.068, -0.768);
  for (const x of sides) head(x * 0.931);
  part("head", 0, 2.312, -0.631, -2.047, 2.584);
  cushion(1.414, true);
  box("vinyl", 0, -0.719, 0.614, 1.446, 0.272, 1.114, 0.118);
  box("suede", 0, -0.631, 0.613, 1.177, 0.226, 1.047, 0.093);
  part("jump", -0.819, 1.136, -2.324, 0.578, 1.067);
  ring("steel", 0.115, 0.372, 0.047, 0, 0, 0, "x");
  for (const x of sides)
    box("oxide", x * 0.191, -0.133, 0, 0.058, 0.299, 0.192);
  part("bracket", -1.552, 0.343, -2.283, 0.59, 2.418);
  tube("oxide", 0.037, [
    [-0.534, 0.227, 0],
    [-0.504, -0.124, 0],
    [-0.464, -0.218, 0],
    [0.468, -0.218, 0],
    [0.51, -0.123, 0],
    [0.534, 0.227, 0],
  ]);
  part("leg", -0.819, 0.211, -1.336, 0.397, -0.175);
  box("weave", 0, 0, 0, 0.098, 0.732, 0.021);
  box("resin", 0, 0.35, 0, 0.148, 0.128, 0.068);
  part("strap", -1.523, 1.425, -2.504, 1.644, 1.152);
  cushion(2.72, true);
  box("vinyl", 0, -0.723, 0.538, 2.717, 0.31, 1.212, 0.149);
  box("suede", 0, -0.633, 0.546, 2.284, 0.196, 1.114, 0.086);
  part("bench", 0, 1.116, -2.313, 2.644, -1.313);
  for (const x of sides)
    tube("oxide", 0.047, [
      [x, 0, -0.464],
      [x, 0.293, -0.395],
      [x, 0.34, 0.407],
      [x, 0, 0.471],
    ]);
  box("steel", 0, 0.286, 0, 2.122, 0.092, 0.093);
  part("stand", 0, 0, -1.786, 2.644, -2.516);
  return tracks;
}
export function restraints() {
  const { tracks, part, box, ring, plate, sloped, rim } = coach("restraints");
  const eye = () => {
    const p = aperture(0.29, 0.379);
    p.holes.push(aperture(0.204, 0.063, 0, -0.099, 0.028));
    p.holes.push(aperture(0.077, 0.077, 0, 0.091, 0.038));
    plate(p, "steel", 0, 0, 0, 0.053);
  };
  box("oxide", 0, 0, 0, 0.488, 0.544, 0.324, 0.068);
  ring("seal", 0.222, 0.488, 0, 0, 0, 0, "x");
  ring("steel", 0.143, 0.51, 0, 0, 0, 0, "x");
  part("reel", -0.901, -0.758, 0, -2.526, -0.848);
  eye();
  part("guide", -0.899, 1.265, 0, -2.553, 1.186);
  box("weave", -0.897, 0.219, 0, 0.124, 1.994, 0.017);
  sloped("weave", -0.274, 0.261, 0.079, 2.201, 0.125, 0.018, -0.958);
  sloped("weave", -0.258, -0.729, 0.073, 1.355, 0.126, 0.017, 0.323);
  part("web", 0, 0, 0, -0.389, 0.157);
  eye();
  box("resin", 0, -0.104, 0.035, 0.307, 0.052, 0.044);
  part("tongue", 0.362, -0.551, 0.119, 0.795, -0.478);
  sloped("seal", 0, -0.187, 0, 0.388, 0.099, 0.071, 1.281);
  box("resin", 0.048, 0.07, 0, 0.302, 0.406, 0.161, 0.042);
  box("red", 0.048, 0.251, 0.048, 0.222, 0.075, 0.046);
  part("buckle", 0.443, -0.754, 0.113, 1.513, -0.599);
  eye();
  part("anchor", -0.933, -1.023, 0.078, -1.345, -1.307);
  ring("steel", 0.037, 0.245);
  ring("polished", 0.085, 0.074, 0, 0, 0, 0.118, "z", 6);
  ring("oxide", 0.098, 0.028, 0.041, 0, 0, 0.065);
  part("bolt", -0.899, 1.356, 0.088, -1.982, 1.295);
  box("vinyl", 0, 0, 0, 0.359, 0.248, 0.141, 0.069);
  part("cap", -0.899, 1.344, 0.254, -1.376, 1.301);
  for (const [name, x, y, X, Y] of [
    ["row2", 1.164, 0.278, 2.611, 0.882],
    ["lap", -0.138, -0.963, -0.227, -1.427],
    ["row3", 1.177, -0.855, 2.622, -0.719],
  ] as const) {
    box("weave", 0, 0, 0, 0.125, 0.864, 0.023);
    rim("steel", 0.229, 0.171, 0.033, 0.034, 0, 0.443);
    box("resin", 0, -0.407, 0, 0.211, 0.243, 0.114);
    box("red", 0, -0.307, 0.061, 0.141, 0.045, 0.02);
    part(name, x, y, 0, X, Y);
  }
  return tracks;
}
