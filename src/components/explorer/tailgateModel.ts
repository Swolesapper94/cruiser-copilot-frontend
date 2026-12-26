import { coach, aperture, sides } from "./coachTools";

export function liftGate() {
  const {
    tracks,
    part,
    ring,
    box,
    plate,
    hinge,
    stay,
    wiper,
    latch,
    link,
    lever,
    lock,
    tube,
  } = coach("liftGate");
  const shell = aperture(3.34, 1.63, 0, 0, 0.164);
  shell.holes.push(
    aperture(3.062, 1.106, 0, 0.131, 0.161),
    aperture(0.58, 0.17, 0, -0.602),
  );
  plate(shell, "paint", 0, 0, 0, 0.114);
  for (const s of sides)
    box("paint", s * 0.958, -0.606, 0.061, 1.104, 0.089, 0.05);
  part("upper", 0, 0.566, 0, -2.431, 0.809, -0.103);
  for (const s of sides) hinge(s * 0.997, 0);
  part("hinges", 0, 1.41, 0, -2.431, 2.043);
  for (const s of sides) stay(s * 1.842, 1.488);
  part("stays", 0, 0.586, 0, -2.431, 0.921);
  plate(aperture(3.011, 1.048, 0, 0, 0.138), "glass", 0, 0, 0, 0.046);
  for (let i = -5; i <= 5; i++)
    box("copper", 0, i * 0.08, 0.025, 2.899, 0.006, 0.005);
  part("glass", 0, 0.694, 0, 2.002, 1.611, 0, 0.63);
  const lip = aperture(3.128, 1.164, 0, 0, 0.187);
  lip.holes.push(aperture(2.964, 1.016, 0, 0, 0.134));
  plate(lip, "seal", 0, 0, 0, 0.106);
  part("gasket", 0, 0.694, 0, 2.017, 0.187);
  wiper();
  part("wipe", -0.799, -0.02, 0.113, 0.106, 1.693);
  lever();
  part("handle", 0, -0.039, 0.077, -0.02, 1.013);
  lock();
  part("key", 0.316, -0.046, 0.113, -0.017, 0.514);
  latch();
  part("control", 0, -0.048, -0.134, -0.036, -0.011);
  link(-0.254, 0, 0, -0.082);
  link(0, -0.074, 0.251, 0);
  part("rods", 0, -0.078, -0.149, -0.01, -0.456);
  latch();
  part("lock", 0, -0.23, -0.077, -0.029, -0.928);
  box("steel", 0, 0, 0, 0.295, 0.054, 0.166);
  tube("polished", 0.025, [
    [-0.068, 0, 0],
    [-0.067, 0.137, 0],
    [0.069, 0.137, 0],
    [0.068, 0, 0],
  ]);
  part("striker", 0, -0.336, -0.089, 0, -1.387);
  const panel = aperture(3.338, 0.962);
  panel.holes.push(aperture(0.971, 0.55));
  plate(panel, "paint", 0, 0, 0, 0.135);
  box("oxide", 0, 0, -0.079, 1.013, 0.589, 0.02);
  for (const s of sides)
    box("paint", s * 1.098, 0, 0.073, 0.933, 0.386, 0.043, 0.022);
  box("chrome", 0, 0.381, 0.083, 3.3, 0.045, 0.043);
  part("lower", 0, -0.774, 0, -2.209, -1.025, -0.32);
  for (const s of sides) {
    ring("steel", 0.057, 0.358, 0.026, s * 1.091, 0, 0, "x");
    box("oxide", s * 1.091, 0.099, 0, 0.188, 0.226, 0.059);
  }
  part("pivot", 0, -1.276, 0, -2.203, -1.983);
  lever();
  part("pull", 0, -0.527, -0.101, 0.015, -1.975);
  for (const s of sides) link(s * 0.091, 0, s * 1.489, -0.028);
  part("links", 0, -0.6, -0.114, 2.314, -0.745);
  for (const s of sides) latch(s * 1.525);
  part("ends", 0, -0.628, -0.034, 2.314, -1.053);
  for (const y of [-0.021, 0.021]) box("seal", 0, y, 0, 3.298, 0.039, 0.139);
  part("seal", 0, -0.269, -0.058, -2.226, -0.328);
  box("vinyl", 0, 0, 0, 3.204, 0.234, 0.067);
  box("suede", 0, -0.711, 0, 3.179, 0.86, 0.063);
  for (let i = -9; i <= 9; i++)
    box("weave", i * 0.157, -0.711, 0.034, 0.022, 0.702, 0.012);
  part("trim", 0, -0.065, -0.23, 2.314, -1.591, -0.289);
  return tracks;
}
export function swingGate() {
  const { tracks, part, ring, box, plate, hinge, wiper, latch, link, lever } =
    coach("swingGate");
  for (const s of sides) {
    const w = s > 0 ? 1.445 : 1.845,
      x = s * (w / 2 + 0.006);
    const door = aperture(w, 2.623, 0, 0, 0.098);
    door.holes.push(
      aperture(w - 0.217, 1.126, 0, 0.628, 0.137),
      aperture(w - 0.526, 0.639, 0, -0.604),
    );
    plate(door, "paint", 0, 0, 0, 0.111);
    box("paint", 0, -0.604, -0.077, w - 0.462, 0.686, 0.046);
    box("chrome", 0, -0.116, 0.061, w - 0.015, 0.027, 0.023);
    box("oxide", 0, -1.088, 0.055, w - 0.014, 0.124, 0.05);
    part(s > 0 ? "right" : "left", x, 0, 0, s * 2.77, 0.148, -0.543);
  }
  for (const x of [-1.837, 1.449]) for (const y of [-0.884, 0.569]) hinge(x, y);
  part("hinges", 0, 0, 0, 0.021, -0.101);
  for (const x of [-1.719, 1.312]) {
    box("oxide", x, 0, 0, 0.161, 0.108, 0.095);
    ring("brass", 0.05, 0.05, 0.022, x + 0.252, 0);
    box("steel", x + 0.123, 0, 0, 0.232, 0.037, 0.037);
  }
  part("checks", 0, -0.597, -0.056, 0, -0.611);
  for (const s of sides)
    plate(
      aperture(s > 0 ? 1.197 : 1.597, 1.095, 0, 0, 0.118),
      "glass",
      s > 0 ? 0.728 : -0.927,
      0,
      0,
      0.042,
    );
  part("glass", 0, 0.628, 0, -1.98, 2.241, 0, 0.668);
  for (const s of sides) {
    const w = s > 0 ? 1.298 : 1.698;
    const lip = aperture(w, 1.188, 0, 0, 0.148);
    lip.holes.push(aperture(w - 0.145, 1.025, 0, 0, 0.101));
    plate(lip, "seal", s > 0 ? 0.728 : -0.927, 0, 0, 0.075);
  }
  part("rubber", 0, 0.628, 0, 1.934, 2.241);
  lever();
  part("pull", 0.242, -0.257, -0.15, 0.773, 0.584);
  latch();
  part("control", 0.187, -0.249, -0.065, 0.71, -0.071);
  link(0.049, -0.224, -0.018, 1.16);
  link(0.046, -0.321, 0, -1.163);
  part("links", 0.151, 0, -0.059, 0.315, 0);
  for (const s of sides) {
    latch();
    part(s > 0 ? "top" : "bottom", 0.17, s * 1.202, -0.04, 0.388, s * 1.408);
  }
  lever();
  ring("chrome", 0.066, 0.104, 0, -0.274);
  box("seal", -0.274, 0, 0.056, 0.013, 0.073, 0.015);
  part("handle", -0.399, -0.216, 0.125, -0.975, 0.447);
  link(-0.432, 0, 0.032, -0.19);
  part("rod", -0.105, -0.218, -0.065, -0.833, -0.032);
  latch();
  part("latch", -0.072, -0.425, -0.051, -0.989, -0.564);
  for (const x of [-0.022, 0.02]) box("seal", x, 0, 0, 0.039, 2.592, 0.121);
  part("seal", 0, 0, 0.036, -0.115, 0.023);
  for (const x of [-0.839, 0.896]) wiper(x);
  part("wipe", 0, -0.047, 0.152, 0.341, -1.134);
  for (const s of sides) {
    box("vinyl", s * 0.811, 0, 0, s > 0 ? 1.329 : 1.586, 1.143, 0.064);
    for (let i = -3; i <= 3; i++)
      box("suede", s * 0.811, i * 0.127, 0.038, 1.11, 0.116, 0.033);
  }
  part("trim", -0.083, -0.625, -0.151, -0.155, -2.337);
  return tracks;
}
