// RM184E MT-3, MT-13, MT-48, MT-52 establish topology. All dimensions,
// tooth counts and resulting speeds are illustrative, never service data.
export const spacing = 0.88;
const output = 38,
  lower = 17,
  idler = 20,
  pitch = spacing / 60;
const a = (output + idler) * pitch,
  b = (lower + idler) * pitch;
const y = (b * b - a * a - spacing * spacing) / (2 * spacing);
const z = Math.sqrt(a * a - y * y);
// Index both contact points in the same tooth frame used by gearTools.
// Local tooth zero points toward -Z. A crest meets a gap half a pitch away.
function index(dy: number, count: number) {
  return (
    ((count + idler) * Math.atan2(dy, -z)) / (2 * Math.PI) + idler / 2 - 0.5
  );
}
const phase = index(y, output);
export const reverseTrain = {
  x: 1.212,
  y,
  z,
  pitch,
  output,
  lower,
  idler,
  phase,
  lowerPhase: index(y + spacing, lower) - phase,
};
export const pairs = {
  first: [41, 18],
  second: [36, 24],
  third: [31, 29],
  fifth: [24, 36],
  input: [26, 34],
} as const;
export function pitchRadius([above, below]: readonly [number, number]) {
  return (spacing * above) / (above + below);
}
