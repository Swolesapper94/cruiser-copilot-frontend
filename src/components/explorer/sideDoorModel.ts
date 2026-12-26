import { coach, pressing, aperture, sides, type Outline } from "./coachTools";
export function sideDoor(rear: boolean) {
  const {
    tracks,
    box,
    ring,
    tube,
    plate,
    bead,
    hinge,
    latch,
    link,
    lock,
    lever,
    part,
    sloped,
    gear,
    motor,
    panel,
  } = coach(rear ? "rearDoor" : "frontDoor");
  const outer: Outline = rear
    ? [
        [-1, -1],
        [-1, 1.04],
        [-0.93, 1.1],
        [0.93, 1.1],
        [1, 0.14],
        [1, -0.29],
        [0.87, -0.36],
        [0.71, -0.54],
        [0.58, -0.76],
        [0.5, -1],
      ]
    : [
        [-1, -1],
        [-1, 0.14],
        [-0.45, 1.03],
        [-0.34, 1.1],
        [0.94, 1.1],
        [1, -1],
      ];
  const pane: Outline = rear
    ? [
        [-0.913, 0.09],
        [-0.915, 1],
        [0.448, 1],
        [0.448, 0.09],
      ]
    : [
        [-0.93, 0.09],
        [-0.905, 0.142],
        [-0.383, 0.966],
        [-0.319, 1],
        [0.858, 1],
        [0.883, 0.09],
      ];
  const fixed: Outline = [
    [0.515, 0.09],
    [0.515, 1],
    [0.853, 1],
    [0.913, 0.09],
  ];
  const pressingShape = pressing(outer);
  pressingShape.holes.push(
    pressing(pane),
    aperture(0.69, 0.542, -0.477, -0.516),
    aperture(rear ? 0.44 : 0.753, 0.368, 0.335, -0.485),
    aperture(0.352, 0.119, 0.256, -0.114, 0.035),
  );
  if (rear) pressingShape.holes.push(pressing(fixed));
  plate(pressingShape, "paint", 0, 0, 0, 0.068);
  bead(outer, "paint", 0.022, 0.044);
  for (const s of sides) {
    box("paint", s * 0.14, -0.409, 0.041, 0.047, 0.49, 0.044);
    ring("steel", 0.031, 0.016, 0.012, s * 0.599, -0.143, 0.045);
  }
  box("paint", -0.104, -0.878, 0.044, rear ? 1.17 : 1.62, 0.039, 0.034);
  part("shell", 0, 0, 0, -1.436, 0.155, -0.58);
  const lower: Outline = [
    [-0.982, -0.984],
    [-0.982, 0.055],
    [0.982, 0.055],
    ...outer.slice(5),
  ];
  const cover = pressing(lower);
  cover.holes.push(aperture(0.382, 0.13, 0.634, -0.115, 0.031));
  plate(cover, "paint", 0, 0, 0, 0.031);
  for (const z of sides) {
    box("paint", 0, -0.256, z * 0.024, 1.95, 0.04, 0.034);
    box("seal", -0.108, -0.657, z * 0.033, rear ? 1.458 : 1.715, 0.106, 0.033);
    box("chrome", -0.108, -0.69, z * 0.049, rear ? 1.457 : 1.711, 0.011, 0.014);
  }
  part("skin", 0, 0, -0.199, -3.65, -0.94, -0.69);
  for (const y of [-0.358, 0.358]) hinge(0, y);
  part("hinges", -1, -0.43, -0.07, -2.704, 0.284);
  box("oxide", 0, 0, 0, 0.159, 0.123, 0.139);
  box("steel", -0.15, 0, 0, 0.325, 0.042, 0.056);
  ring("brass", 0.05, 0.064, 0.022, -0.319);
  part("check", -0.91, -0.369, -0.066, -2.85, -0.488);
  panel("casting", 0.137, 0.255, 0.027);
  tube("polished", 0.024, [
    [0, -0.064, 0],
    [0.148, -0.062, 0.068],
    [0.15, 0.06, 0.068],
    [0, 0.061, 0],
  ]);
  part("striker", 1.05, -0.197, -0.068, 1.532, -0.426);
  latch();
  if (rear) box("orange", 0.132, -0.088, 0.089, 0.067, 0.12, 0.044);
  part("latch", 0.879, -0.197, -0.082, 0.963, -0.436);
  lever();
  part("handle", 0.634, -0.115, -0.235, 0.317, -0.468);
  if (!rear) {
    lock();
    part("key", 0.898, -0.115, -0.24, -0.172, -0.456);
  }
  link(-0.62, -0.16, 0.85, -0.154);
  link(0.653, -0.106, 0.902, -0.252, -0.054);
  box("seal", 0.042, -0.155, 0.003, 0.42, 0.046, 0.045);
  part("rods", 0, 0, -0.118, 0.77, -0.739);
  lever(0, 0, 0.33);
  box("orange", 0.119, 0.022, 0.099, 0.031, 0.046, 0.008);
  part("inside", -0.62, -0.16, 0.248, 2.118, -0.516);
  if (rear) {
    box("oxide", 0, 0, 0, 0.062, 1.53, 0.097);
    box("chrome", -0.013, 0, 0.054, 0.013, 1.52, 0.02);
    part("division", 0.48, 0.221, 0, 1.644, 1.13);
    plate(pressing(fixed), "glass", 0, 0, 0, 0.043);
    part("fixed", 0, 0, -0.035, 1.427, 0.904, 0, 0.68);
    bead(fixed, "seal", 0.039);
    part("rubber", 0, 0, 0, 2.076, 0.914);
  }
  bead(pane.slice(0), "seal", 0.033, 0, false);
  bead(pane, "oxide", 0.012, 0.039, false);
  for (const x of [-0.914, rear ? 0.449 : 0.884])
    box("seal", x, -0.228, 0, 0.046, 0.659, 0.071);
  part("run", 0, 0, 0, -3.96, 1.17);
  plate(pressing(pane), "glass", 0, 0, 0, 0.044);
  box(
    "glass",
    rear ? -0.232 : -0.02,
    0.041,
    0,
    rear ? 1.342 : 1.802,
    0.095,
    0.043,
  );
  part("glass", 0, 0, -0.065, 0.978, 0.884, 0, 0.68);
  for (const s of sides) box("steel", 0, 0, s * 0.039, 1.107, 0.081, 0.013);
  box("seal", 0, 0, 0, 1.087, 0.065, 0.066);
  part("channel", -0.137, -0.018, -0.066, 0.475, 0.442);
  for (const s of sides) {
    sloped("steel", 0, 0, s * 0.027, 1.372, 0.086, 0.039, s * 0.462);
    for (const d of sides)
      ring("ivory", 0.055, 0.064, 0.019, d * 0.614, d * s * 0.306, s * 0.049);
    box("oxide", 0, s * 0.314, -0.026, 1.397, 0.049, 0.065);
  }
  ring("brass", 0.084, 0.156, 0.027);
  gear("steel", -0.45, -0.199, 0.085, 0.167, 0.043, 0.044, 23, "z", 4);
  part("reg", -0.105, -0.372, -0.074, 0.395, -1.764);
  sloped("oxide", 0, 0, 0, 0.366, 0.059, 0.067, -0.534);
  ring("resin", 0.064, 0.117, 0, 0.154, -0.096, 0.084);
  ring("chrome", 0.073, 0.056, 0.024, -0.156, 0.095);
  ring("steel", 0.05, 0.015, 0.041, -0.156, 0.095, -0.059);
  part("crank", -0.409, -0.645, 0.222, 2.292, -1.229);
  motor(0.113, 0.18);
  ring("oxide", 0.158, 0.125, 0.035, 0.209, 0, 0);
  part("motor", -0.714, -0.551, -0.068, 2.224, -1.808);
  for (const s of sides)
    box(s > 0 ? "seal" : "chrome", 0, 0, s * 0.02, 1.956, 0.044, 0.034);
  part("waist", 0, 0.079, -0.171, -1.359, 1.855);
  if (!rear) {
    for (const x of [-0.722, -0.488, 0.626])
      box("seal", x, 0, 0, 0.15, 0.039, 0.054);
    part("drains", 0, -0.989, -0.086, -1.255, -1.611);
  }
  const membrane = pressing(lower.map(([x, y]) => [x * 0.938, y * 0.928]));
  membrane.holes.push(aperture(0.354, 0.16, -0.62, -0.16, 0.032));
  plate(membrane, "ivory", 0, 0, 0, 0.013);
  part("film", 0, 0, 0.088, 4.283, 0.687, 0, 0.48);
  const card = pressing(lower);
  card.holes.push(aperture(0.336, 0.156, -0.62, -0.16, 0.036));
  plate(card, "suede", 0, 0, 0, 0.112);
  box("vinyl", 0, 0.028, 0.059, 1.98, 0.096, 0.089, 0.034);
  for (let i = 0; i < 14; i++)
    box("weave", -0.52 + i * 0.069, -0.309, 0.061, 0.06, 0.401, 0.025);
  box("vinyl", -0.19, -0.804, 0.098, 1.189, 0.215, 0.119, 0.051);
  ring("seal", 0.157, 0.056, 0, -0.771, -0.699, 0.089);
  for (let i = -6; i <= 6; i++)
    box(
      "oxide",
      -0.771,
      -0.699 + i * 0.02,
      0.122,
      2 * Math.sqrt(0.019 - i * i * 0.0004),
      0.01,
      0.01,
    );
  const arm = () => {
    box("vinyl", 0, 0, 0, 0.899, 0.145, 0.201, 0.054);
    box("resin", -0.262, 0.061, 0.045, 0.241, 0.029, 0.101);
  };
  if (rear) {
    box("vinyl", -0.031, -0.424, 0.137, 0.899, 0.145, 0.201, 0.054);
    part("card", 0, 0, 0.179, 4.283, -0.776);
  } else {
    part("card", 0, 0, 0.179, 4.283, -0.776);
    arm();
    part("arm", -0.031, -0.424, 0.317, 4.283, -2.094);
    plate(
      pressing([
        [-0.151, 0],
        [0.166, 0],
        [0.166, 0.371],
      ]),
      "seal",
      0,
      0,
      0,
      0.051,
    );
    box("oxide", -0.065, 0.093, -0.198, 0.12, 0.159, 0.38, 0.055);
    box("paint", -0.074, 0.203, -0.461, 0.489, 0.294, 0.181, 0.075);
    box("chrome", -0.078, 0.207, -0.56, 0.424, 0.234, 0.022, 0.01);
    part("mirror", -0.796, 0.08, -0.213, -4.556, 0.283);
  }
  return tracks;
}
