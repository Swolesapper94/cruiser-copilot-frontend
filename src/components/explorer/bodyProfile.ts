// Shared authoring coordinates for the closed 80-series shell, in metres.
// The side stations use rounded ratios from two independent walkaround
// reconstructions. See MODEL_FIDELITY.md for limits and reference planes.
export const frontSeam = -0.69;
export const middleSeam = 0.38;
export const rearSeam = 1.218;
export const hoodPivotX = frontSeam - 0.035;
export const cargoPivotX = 2.206;

export const screenEdge = (v: number) => frontSeam - 0.018 + 0.451 * v;
export const gateEdge = (v: number) => 2.336 + (cargoPivotX - 2.336) * v;
export const middlePost = (v: number) => middleSeam + 0.066 * v;
export const rearPost = (v: number) => rearSeam - 0.04 * v;

// Longitudinal sections at belt (v=0) through gutter (v=1). The rear
// quarter light has a squarer trailing return than the hatch itself.
export function windowSpan(i: number, v: number): [number, number] {
  if (i === 0) return [screenEdge(v) + 0.066, middlePost(v) - 0.043];
  if (i === 1) return [middlePost(v) + 0.043, rearPost(v) - 0.038];
  return [rearPost(v) + 0.084, 2.114 - 0.072 * v];
}

// Side landmarks are proportions of the B–C span, in projection. The
// division bar leans aft, while the rear shut line leans forward.
// Only the portion below the rain shield is visible in the survey.
const doorSpan = rearSeam - middleSeam;
export const rearDivision = (v: number) =>
  middleSeam + doorSpan * (0.73 + 0.074 * v);
export const rearHandle = middleSeam + doorSpan * 0.85;
export const frontHandle = middleSeam - 0.177;
export const pullHeight = 1.173;
export const stripBottom = 0.84;
export const stripHeight = 0.119;

// At each end the moulding cuts back along the edge of the wheel flare.
export function mouldingSpan(segment: number, v: number): [number, number] {
  switch (segment) {
    case 0: return [-2.314, -2.051 + 0.056 * v];
    case 1: return [frontSeam + 0.007, middleSeam - 0.006];
    case 2: return [middleSeam + 0.01, middleSeam + doorSpan * (0.61 + 0.09 * v)];
    default: return [2.005 - 0.064 * v, 2.252];
  }
}

// The radii of the fixed light and moving panes differ, especially at
// the sloping A post. Densify samples through each tangent at the ends.
export const windowRow = (v: number) => 0.5 - 0.5 * Math.cos(Math.PI * v);
export function glassBounds(i: number, v: number, h: number): [number, number] {
  const [l, r] = windowSpan(i, h);
  const t = Math.max(0, 1 - Math.min(v, 1 - v) / (i === 2 ? 0.14 : 0.082));
  const inset = 1 - Math.sqrt(Math.max(0, 1 - t * t));
  const nose = i === 0 && v > 0.5 ? 0.115 : i === 2 ? 0.076 : 0.036;
  return [l + nose * inset, r - (i === 2 ? 0.079 : 0.032) * inset];
}

export const roofFront = screenEdge(1) - 0.03;
export const roofRear = cargoPivotX + 0.018;
export const roofCenter = (roofFront + roofRear) / 2;
export const roofLength = roofRear - roofFront;

// Blend the crown into both eaves and roll the top into the header.
// Ribs fade into the pressing rather than intersecting a flat slab.
export function roofPoint(u: number, v: number): [number, number, number] {
  const a = 2 * v - 1,
    b = 2 * u - 1;
  const end = b ** 10;
  const edge = a ** 12;
  const x = roofCenter + (b * roofLength) / 2 - 0.037 * b ** 7 * a ** 6;
  const z = a * (0.806 - 0.028 * end);
  const shoulder = 0.036 * a * a + 0.038 * edge;
  const y = 2 - shoulder - (0.06 - 0.043 * edge) * end;
  return [x, y, z];
}

// Both apertures curve across the vehicle. At a=0 the profile is on
// the centre line. Absolute dimensions still come from fitBody.
export const glassBottom = 0.096,
  glassTop = 0.918;
export function glassSection(
  front: boolean,
  a: number,
  v: number,
  d = 0,
): [number, number, number] {
  const z = a * (0.857 - 0.105 * v + 0.018 * Math.sin(Math.PI * v));
  return front
    ? [screenEdge(v) - 0.089 * (1 - a * a) - d, 1.327 + 0.6 * v, z]
    : [gateEdge(v) + 0.032 * (1 - a * a) + d, 1.338 + 0.589 * v, z];
}

// Centre chords in the side projection, after fitting the selected
// reference. These are angles of the glass mesh, including the reveal.
export function modelRakes(fit: (x: number, y: number, z: number) => number[]) {
  const chord = (front: boolean) => {
    const [x, y] = fit(...glassSection(front, 0, glassBottom, 0.012));
    const [X, Y] = fit(...glassSection(front, 0, glassTop, 0.012));
    return Math.round((Math.atan2(Math.abs(X - x), Y - y) * 180) / Math.PI);
  };
  return { windscreen: chord(true), backlight: chord(false) };
}
