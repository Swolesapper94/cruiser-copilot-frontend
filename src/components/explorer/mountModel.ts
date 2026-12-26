import { coach, aperture, sides } from "./coachTools";

// Station map on the left, enlarged section on the right. The section
// illustrates load transfer. It does not prescribe a washer stack or torque.
export function mounts() {
  const { tracks, part, box, ring, plate, tube, turn } = coach("mounts");
  const stations = [-3.42, -2.586, -1.527, -0.349, 0.555, 1.246];
  for (const s of sides) {
    tube("oxide", 0.122, [
      [-3.72, 0, s * 0.763],
      [-3.184, 0.106, s * 0.728],
      [-2.626, 0, s * 0.746],
      [-1.193, 0, s * 0.872],
      [-0.233, 0.109, s * 0.789],
      [0.672, 0.093, s * 0.774],
      [1.45, 0, s * 0.805],
    ]);
    for (const x of stations) {
      box("steel", x, 0, s * 0.993, 0.236, 0.093, 0.344);
      ring("oxide", 0.154, 0.092, 0.068, x, 0, s * 1.171, "y");
    }
  }
  for (const x of [-3.488, -2.577, -0.177, 1.267])
    box("oxide", x, -0.03, 0, 0.157, 0.19, 1.507);
  part("rails", 0, 0, 0, 0, 0);
  function bush(x: number, z: number, r: number, h: number) {
    turn(
      "seal",
      x,
      0,
      [
        [r * 0.341, -h * 0.6],
        [r * 0.608, -h * 0.6],
        [r * 0.608, -h * 0.41],
        [r * 0.943, -h * 0.41],
        [r, -h * 0.296],
        [r, h * 0.348],
        [r * 0.901, h * 0.441],
        [r * 0.366, h * 0.441],
      ],
      "y",
      z,
    );
    ring("oxide", r * 0.922, h * 0.076, r * 0.319, x, h * 0.456, z, "y");
  }
  for (const [n, name, lower, side] of [
    [0, "front", false, 0],
    [1, "twoUpper", false, 0],
    [1, "twoRight", true, 1],
    [1, "twoLeft", true, -1],
    [2, "three", false, 0],
    [2, "threeLow", true, 0],
    [3, "four", false, 0],
    [3, "fourLow", true, 0],
    [4, "rearR", false, 1],
    [4, "rearL", false, -1],
    [5, "end", false, 0],
  ] as const) {
    const x = stations[n];
    for (const s of sides)
      if (!side || s === side)
        bush(0, s * 1.17, n === 1 ? 0.171 : 0.151, lower ? 0.151 : 0.222);
    part(name, x, lower ? -0.14 : 0.175, 0, x, lower ? -1.244 : 0.996);
  }
  for (const s of sides) {
    ring("steel", 0.034, 0.594, 0, 0, 0, s * 1.169, "y");
    ring("polished", 0.078, 0.076, 0, 0, 0.296, s * 1.169, "y", 6);
  }
  part("frontBolt", stations[0], 0.07, 0, stations[0], 1.748);
  const section = aperture(1.39, 1.099);
  section.holes.push(aperture(0.447, 0.447, 0, 0, 0.223));
  plate(section, "steel", 0, 0, 0, 0.098, "y");
  for (const x of sides)
    box("oxide", 0.656 * x, -0.148, 0, 0.062, 0.333, 1.044);
  part("bracket", 2.989, 0, 0, 2.989, 0);
  ring("polished", 0.148, 1.043, 0.081, 0, 0, 0, "y");
  part("sleeve", 2.989, 0, 0, 1.934, 1.112);
  bush(0, 0, 0.489, 0.582);
  part("upper", 2.989, 0.329, 0, 2.989, 1.012);
  bush(0, 0, 0.451, 0.377);
  part("lower", 2.989, -0.271, 0, 2.989, -0.913);
  for (const s of sides) {
    ring("steel", 0.476, 0.065, 0.092, 0, s * 0.533, 0, "y");
    ring("polished", 0.482, 0.083, 0.437, 0, s * 0.498, 0, "y");
  }
  part("cups", 2.989, 0.083, 0, 2.989, -0.032);
  ring("steel", 0.071, 1.663, 0, 0, 0, 0, "y");
  ring("polished", 0.144, 0.127, 0, 0, 0.825, 0, "y", 6);
  ring("oxide", 0.123, 0.146, 0.072, 0, -0.709, 0, "y", 6);
  for (let i = 0; i < 11; i++)
    ring("steel", 0.079, 0.019, 0.06, 0, -0.81 + i * 0.031, 0, "y");
  part("fastener", 2.989, 0, 0, 4.138, 0.005);
  return tracks;
}
