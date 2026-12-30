import rig from "./deliveryRig.json";
import { runningAt, type RunState } from "./runningPump";
import { highSetting } from "./governor";
import graph from "./vehicle.json";

const { running } = graph.motion;
const { cycle } = rig;
export const firing = cycle.order;
export const coupled = (id: string) => running.modes.includes(id);
export const degrees = cycle.eventDegrees;
export const period = cycle.degrees / degrees;
export const radians = 2 * Math.PI;
export const crankAngle = (t: number) => (t * degrees * Math.PI) / 180;
export const camAngle = (t: number) =>
  ((radians * t) / period) * cycle.camTurns;
export const pumpAngle = (t: number) =>
  ((radians * t) / period) * cycle.pumpTurns;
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
// Illustrative phase reference only. The port closes near compression TDC
// at base timing. The roller ring moves BOTH edges, the spill ring only one.
// One unit of t is one delivery interval (120 crank degrees).
export const liftAtTdc = 0.118;
const wrap = (v: number, span: number) => ((v % span) + span) % span;
export function pumpClock(t: number) {
  const turns = (t + liftAtTdc) / period;
  const revolutions = Math.floor(turns);
  return { turn: turns - revolutions, revolutions };
}
export type PumpTransfer = Pick<
  RunState,
  "rpm" | "throttle" | "warm" | "bench"
> & {
  t: number;
  playing: boolean;
};
export function connectPump(
  run: RunState,
  turn: number,
  revolutions: number,
  playing: boolean,
): PumpTransfer {
  const { rpm, throttle, warm } = run;
  let t = (turn + revolutions) * period - liftAtTdc;
  if (t < 0) t += period;
  return {
    rpm,
    throttle,
    warm,
    t,
    playing,
    ...(run.bench ? { bench: run.bench } : {}),
  };
}
export const simulations = running.simulations;
export type EngineSettings = {
  bench?: RunState["bench"];
  stand?: boolean;
  rpm: number;
  warm: number;
  fit: RunState["fit"];
};
export const defaults: EngineSettings = { rpm: 2200, warm: 1, fit: "example" };
function schedule(state: RunState) {
  const frame = runningAt(state, liftAtTdc / period);
  const { delivery: d, rise } = frame;
  const zero = liftAtTdc + rise * period;
  const start = d.start - zero;
  const end = d.end - zero;
  // Effective lift between the ports, in drawing units only.
  const charge =
    (Math.sin(Math.PI * d.end) ** 2 - Math.sin(Math.PI * d.start) ** 2) /
    (highSetting - Math.sin(Math.PI * d.start) ** 2);
  return { state, frame, start, end, charge };
}
type Schedule = ReturnType<typeof schedule>;
const relative = (t: number, n: number) =>
  wrap(t - firing.indexOf(n) + period / 2, period) - period / 2;
export function linePulse(t: number, n: number, pump: Schedule) {
  const d = relative(t, n);
  return d >= pump.start && d < pump.end ? 1 : 0;
}
export function injection(
  t: number,
  n: number,
  blocked = 0,
  pump: Schedule = normal.pump,
) {
  if (n === blocked) return { lift: 0, second: 0, spray: 0 };
  const d = relative(t, n) - pump.start;
  const length = pump.end - pump.start;
  // Short line/needle lag and a spring return after spill. This is a
  // teaching envelope, not measured nozzle delay or opening pressure.
  const close = 1 - smooth(length, length + 0.035, d);
  const first = smooth(0.005, 0.023, d) * close;
  const full = smooth(0.046, 0.071, d) * close;
  const lift = 0.013 * first + 0.026 * full;
  return { lift, second: Math.max(0, lift - 0.013), spray: lift / 0.039 };
}
export function combustion(
  t: number,
  n: number,
  miss = 0,
  pump: Schedule = normal.pump,
) {
  if (n === miss) return 0;
  const ignition = pump.start + 0.082;
  const d = wrap(t - firing.indexOf(n) - ignition, period) * degrees;
  return (
    pump.charge *
    ((1 - smooth(9, 67, d)) * 0.71 + (1 - smooth(18, 160, d)) * 0.29)
  );
}
export function exhaustPulse(t: number, n: number, miss = 0) {
  const a = cycleAt(t, n);
  return (
    smooth(155, 193, a) * (1 - smooth(194, 348, a)) * (miss === n ? 0.08 : 1)
  );
}
export function turbinePulse(
  t: number,
  n: number,
  miss: number,
  energy: number,
) {
  return exhaustPulse(t, n, miss) * energy;
}

// Steady operating point, solved against the cycle-mean intake signal.
// Exhaust pulses still drive the free turbo rotor (no fixed crank ratio).
// The pump diaphragm sees the smoothed manifold signal. Relative training
// curves only. No service angles, flow, pressure, torque or compressor map.
export function operatingPoint(
  load = 0.65,
  fault = "",
  cylinder = 1,
  settings = defaults,
) {
  // Either example loses a power stroke. Only a seized needle suppresses
  // spray. EM-30–31 is a separate compression check, not a pressure model.
  const blocked = fault === "drag" ? cylinder : 0;
  const miss = fault === "cylinder" ? cylinder : blocked;
  const stuck = fault === "boost-control",
    locked = fault === "rotor-contact";
  const samples = 60,
    count = samples * period;
  const pulses = Array.from({ length: count }, (_, i) =>
    firing.reduce((sum, n) => sum + exhaustPulse(i / samples, n, miss), 0),
  );
  const table: {
    speed: number;
    pressure: number;
    bypass: number;
    turns: number;
    pulse: number;
  }[] = [];
  function settle(energy: number, save: boolean) {
    let speed = 0,
      pressure = 0,
      bypass = stuck ? 1 : 0,
      turns = 0,
      mean = 0;
    for (let k = -5 * count; k <= count; k++) {
      const pulse = pulses[(k + 5 * count) % count] * energy;
      if (k >= 0 && save) table.push({ speed, pressure, bypass, turns, pulse });
      if (k >= 0 && k < count) mean += pressure / count;
      const demand = stuck ? 1 : smooth(0.5, 0.79, pressure);
      bypass += (demand - bypass) * 0.056;
      const drive = pulse * 1.24 * (1 - 0.74 * bypass);
      if (!locked) speed += (drive - speed) * 0.018;
      pressure += (speed * speed - pressure) * 0.033;
      if (k >= 0) turns += (speed * 1.36) / samples;
    }
    return mean;
  }
  function feed(boost: number) {
    const pump = schedule({
      ...settings,
      throttle: load,
      boost,
      fault,
      focus: "piston",
      view: "whole",
    });
    const rpm = settings.rpm / defaults.rpm;
    const air = Math.min(1, 0.73 + boost * 0.55);
    const energy = Math.min(
      1,
      (0.18 + 0.82 * pump.charge * air) * (0.8 + 0.2 * rpm),
    );
    return { pump, energy };
  }
  // Balance the intake pressure supplied by the turbine against the
  // pressure used for metering. Solve once per controls change so seeking
  // backward and replaying a case give exactly the same operating point.
  let lo = 0,
    hi = 1;
  for (let step = 0; step < 26; step++) {
    const p = (lo + hi) / 2;
    const next = settle(feed(p).energy, false);
    if (next > p) lo = p;
    else hi = p;
  }
  const pressure = locked ? 0 : (lo + hi) / 2;
  const { pump, energy } = feed(pressure);
  const meanBoost = settle(energy, true);
  return {
    load,
    fault,
    miss,
    blocked,
    pump,
    energy,
    settings,
    meanBoost,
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
        blocked,
        load,
        energy,
        pump,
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
