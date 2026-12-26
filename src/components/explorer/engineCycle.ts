import graph from "./vehicle.json";

const { running, fuel } = graph.motion;
export const firing = fuel.order;
export const coupled = (id: string) => running.modes.includes(id);
export const degrees = running.eventDegrees;
export const period = running.degrees / degrees;
export const radians = 2 * Math.PI;
export const crankAngle = (t: number) => (t * degrees * Math.PI) / 180;
export const camAngle = (t: number) =>
  ((radians * t) / period) * running.camTurns;
export const pumpAngle = (t: number) =>
  ((radians * t) / period) * running.pumpTurns;
export const cycleAt = (t: number, n: number) =>
  (((t % period) - firing.indexOf(n) + period) % period) * degrees;
const smooth = (a: number, b: number, t: number) => {
  const x = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
};
// Didactic profiles in drawing units, never service timing or measured travel.
// Each lobe faces the bucket at the middle of that cylinder's gas exchange stroke.
export const camHeight = 1.573;
export const lobePhase = (n: number, intake: boolean) =>
  Math.PI + camAngle(firing.indexOf(n) + (intake ? 450 : 270) / degrees);
export const outline = Array.from({ length: 72 }, (_, i) => {
  const a = (i * radians) / 72;
  // Common tangents between the base circle and the rounded nose.
  const base = 0.211,
    centre = 0.215,
    tip = 0.097;
  const join = Math.acos((base - tip) / centre);
  const contact = Math.atan2(
    tip * Math.sin(join),
    centre + tip * Math.cos(join),
  );
  const theta = Math.min(a, radians - a);
  const radius =
    theta < contact
      ? centre * Math.cos(theta) +
        Math.sqrt(tip * tip - (centre * Math.sin(theta)) ** 2)
      : theta < join
        ? base / Math.cos(join - theta)
        : base;
  return { p: Math.sin(a) * radius, q: Math.cos(a) * radius };
});
// Support of the actual cam profile on a flat follower, including its bevel.
export function valveLift(t: number, n: number, intake: boolean) {
  const phase = lobePhase(n, intake) - camAngle(t);
  const c = Math.cos(phase),
    s = Math.sin(phase);
  let bottom = 0;
  for (const { p, q } of outline) bottom = Math.max(bottom, p * s - q * c);
  return Math.max(0, bottom + 0.009 - (camHeight - 1.3495));
}
export function injection(t: number, n: number, miss = 0) {
  if (n === miss) return { lift: 0, second: 0, spray: 0 };
  const a = cycleAt(t, n);
  const d = a > 360 ? a - running.degrees : a;
  const close = 1 - smooth(9, 19, d);
  const first = smooth(-14, -8, d) * close;
  const full = smooth(-4, 2, d) * close;
  const lift = 0.013 * first + 0.026 * full;
  return { lift, second: Math.max(0, lift - 0.013), spray: lift / 0.039 };
}
// A steady operating point, in relative drawing units. RM172E TC-3 describes
// the feedback, not a compressor map. These values are never service data.
export const simulations = running.simulations;
export function combustion(t: number, n: number, miss = 0) {
  if (n === miss) return 0;
  const d = cycleAt(t, n);
  // Ignition near TDC, a short bright burn and a longer expansion tail.
  return (1 - smooth(9, 67, d)) * 0.71 + (1 - smooth(18, 160, d)) * 0.29;
}
export function exhaustPulse(t: number, n: number, miss = 0) {
  const a = cycleAt(t, n);
  // Blowdown begins as the exhaust valve opens. A motored cylinder
  // still pumps air, but contributes little energy to the turbine.
  return (
    smooth(155, 193, a) * (1 - smooth(194, 348, a)) * (miss === n ? 0.08 : 1)
  );
}
export function turbinePulse(t: number, n: number, miss: number, load: number) {
  return exhaustPulse(t, n, miss) * (0.17 + 0.83 * load);
}
export function operatingPoint(load = 0.65, fault = "", cylinder = 1) {
  const miss = fault === "drag" ? cylinder : 0;
  const stuck = fault === "boost-control",
    locked = fault === "rotor-contact";
  const samples = 60,
    count = samples * period;
  const energy = Array.from({ length: count }, (_, i) =>
    firing.reduce(
      (sum, n) => sum + turbinePulse(i / samples, n, miss, load),
      0,
    ),
  );
  // Settle a periodic solution first. Interpolation and integrated shaft
  // travel make pause, backwards seeking and switching views reproducible.
  let speed = 0,
    pressure = 0,
    bypass = stuck ? 1 : 0,
    turns = 0;
  const table: {
    speed: number;
    pressure: number;
    bypass: number;
    turns: number;
    pulse: number;
  }[] = [];
  for (let k = -6 * count; k <= count; k++) {
    const i = (k + 6 * count) % count,
      pulse = energy[i];
    if (k >= 0) table.push({ speed, pressure, bypass, turns, pulse });
    // Boost acts on the diaphragm. Diverted gas does no work on the rotor.
    const demand = stuck ? 1 : smooth(0.5, 0.79, pressure);
    bypass += (demand - bypass) * 0.056;
    const drive = pulse * (1 - 0.74 * bypass);
    if (!locked) speed += (drive - speed) * 0.018;
    pressure += (speed * speed - pressure) * 0.033;
    if (k >= 0) turns += (speed * 1.36) / samples;
  }

  return {
    load,
    fault,
    miss,
    at(t: number) {
      const cycles = Math.floor(t / period);
      const pos = Math.min(count, (t - cycles * period) * samples),
        i = Math.min(count - 1, Math.floor(pos));
      const a = table[i],
        b = table[i + 1];
      const get = (k: keyof typeof a) => a[k] + (b[k] - a[k]) * (pos - i);
      return {
        angle: radians * (get("turns") + cycles * table[count].turns),
        speed: get("speed"),
        boost: get("pressure"),
        flow: get("pulse"),
        gate: 0.48 * get("bypass"),
        bypass: get("bypass"),
        miss,
        load,
      };
    },
  };
}
export const normal = operatingPoint();
export const turboAt = normal.at;
export type EngineFrame = ReturnType<typeof turboAt>;
export const centres: Record<string, [number, number]> = {
  crankGear: [-0.84, -1.13],
  idler: [0.091, -0.721],
  lower: [1.068, 0.26],
  upper: [-0.25, 2.48],
};
// Arc-length parameterisation of the two equal pulleys and both tangents.
export const teeth = 82;
export function beltPoint(t: number, offset: number) {
  const [x, y] = centres.lower,
    [u, v] = centres.upper;
  const radius = 0.69,
    length = Math.hypot(u - x, v - y),
    arc = Math.PI * radius;
  const start = Math.atan2(v - y, u - x) - Math.PI / 2;
  const loop = 2 * (length + arc);
  // Each full pulley turn advances 36 of the drawn teeth.
  const travel = ((pumpAngle(t) / radians) * 36) / teeth;
  const d = ((((offset - travel) % 1) + 1) % 1) * loop;
  const top = d >= length + arc,
    along = top ? d - length - arc : d;
  const dir = top ? -1 : 1;
  const angle =
    start + (top ? Math.PI : 0) + Math.max(0, along - length) / radius;
  const f = Math.min(1, along / length);
  return {
    x: (top ? u : x) + dir * (u - x) * f + radius * Math.cos(angle),
    y: (top ? v : y) + dir * (v - y) * f + radius * Math.sin(angle),
    angle,
  };
}
