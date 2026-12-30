// Authoring coordinates shared by the physical pipe meshes and the animated
// trace. The steel bends are illustrative. No pump port is inferred from them.
export type Point3 = [number, number, number];
export const filterX = -0.942,
  filterZ = 0.65;
export const injectorX = (index: number) => -1.75 + index * 0.16;
export function pickup(sign: number): Point3[] {
  return [
    [1.921, 0.467, sign * 0.035],
    [1.921, 0.726, sign * 0.035],
    [1.794, 0.754, sign * 0.035],
  ];
}
export const mainRun: Point3[] = [
  [1.794, 0.754, 0.035],
  [1.44, 0.657, 0.29],
  [0.63, 0.624, 0.52],
  [-0.37, 0.641, 0.52],
  [-0.583, 0.838, 0.584],
];
export const inletRun: Point3[] = [
  [-0.583, 0.838, 0.584],
  [-0.561, 1.046, 0.621],
  [filterX + 0.15, 1.106, filterZ],
];
export const cleanRun: Point3[] = [
  [filterX - 0.15, 1.106, filterZ],
  [-1.3, 1.112, 0.635],
  [-1.514, 1.091, 0.52],
  [-1.57, 1.024, 0.448],
];
export function deliveryRun(index: number): Point3[] {
  const x = injectorX(index),
    py = 0.807 + index * 0.022,
    pz = 0.41 + index * 0.017,
    high = 1.29 + index * 0.008;
  return [
    [-1.3, py, pz],
    [-1.243, py, pz],
    [-1.125 + 0.048 * index, py + 0.096, pz],
    // Rise outboard of the plenum before crossing toward the injectors.
    // Leave the gap between 3 and 4 clear for the 1HD-T charge pipe.
    [x + .027, 1.135, .475 + index * .009],
    [x, high - .042, .454],
    [x, high - .006, .407],
    [x, high, .308],
    [x, high, 0.179],
    [x, high, -0.194],
    [x, high - 0.009, -0.345],
    [x, 1.223, -0.362],
    [x, 1.218, -0.291],
  ];
}
