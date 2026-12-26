import {
  combustion,
  degrees,
  turbinePulse,
  firing,
  injection,
  operatingPoint,
  period,
  simulations,
} from "./engineCycle";

export type Scenario = { fault: string; cylinder: number };
export type Run = ReturnType<typeof operatingPoint>;
export type Channel = "Burn" | "Needle" | "Exhaust";
export const channels: Channel[] = ["Burn", "Needle", "Exhaust"];
// Deliberately local. No case, saved profile or diagnostic evidence is involved.
export function mystery(previous: string, random = Math.random): Scenario {
  const pool = simulations.filter((x) => x.mode !== previous);
  const selected = pool[Math.floor(random() * pool.length)];
  return {
    fault: selected.mode,
    cylinder: selected.perCylinder
      ? 1 + Math.floor(random() * firing.length)
      : 1,
  };
}
export function correctAnswer(answer: Scenario, guess: Scenario) {
  return (
    answer.fault === guess.fault &&
    (!simulations.find((s) => s.mode === answer.fault)?.perCylinder ||
      answer.cylinder === guess.cylinder)
  );
}
export function eventFor(channel: Channel, n: number) {
  const timing = firing.indexOf(n);
  switch (channel) {
    case "Burn":
      return { target: "bottom.piston" + n, time: timing + 38 / degrees };
    case "Needle":
      return { target: "injectors.needle", time: timing + 3 / degrees };
    case "Exhaust":
      return {
        target: "valvetrain.exhaust" + n,
        time: (timing + 210 / degrees) % period,
      };
  }
}
// Only quantities that are already visualized in the running assembly.
// All traces share the full crank cycle. No fabricated pressure, temperature
// or delivered fuel mass can be inferred from their relative amplitudes.
export function signal(run: Run, channel: Channel, n: number, t: number) {
  switch (channel) {
    case "Burn":
      return combustion(t, n, run.miss);
    case "Needle":
      return injection(t, n, run.miss).spray;
    case "Exhaust":
      return turbinePulse(t, n, run.miss, run.load);
  }
}
function line(read: (t: number) => number) {
  return Array.from(
    { length: 361 },
    (_, i) =>
      (i ? "L" : "M") +
      i +
      " " +
      (22 - 19 * read((i * period) / 360)).toFixed(2),
  ).join("");
}
export function traces(run: Run, channel: Channel) {
  const baseline = operatingPoint(run.load);
  return [
    ...Array.from({ length: 6 }, (_, index) => {
      const n = index + 1;
      return {
        n,
        label: "No. " + n,
        path: line((t) => signal(run, channel, n, t)),
        reference: line((t) => signal(baseline, channel, n, t)),
      };
    }),
    {
      n: 0,
      label: "Boost",
      path: line((t) => run.at(t).boost),
      reference: line((t) => baseline.at(t).boost),
    },
  ];
}
