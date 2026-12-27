import {
  combustion,
  degrees,
  turbinePulse,
  firing,
  injection,
  linePulse,
  type EngineSettings,
  operatingPoint,
  period,
  simulations,
} from "./engineCycle";

export type Scenario = { fault: string; cylinder: number };
export type Run = ReturnType<typeof operatingPoint>;
export type Channel = "Delivery" | "Burn" | "Needle" | "Exhaust";
export const channels: Channel[] = ["Delivery", "Needle", "Burn", "Exhaust"];
// Deliberately local. No case, saved profile or diagnostic evidence is involved.
export function candidates(fit: EngineSettings["fit"]) {
  return simulations.filter(
    (s) => fit !== "absent" || s.mode !== "cold-advance",
  );
}
export function mystery(
  previous: string,
  random = Math.random,
  fit: EngineSettings["fit"] = "example",
): Scenario {
  const pool = candidates(fit).filter((x) => x.mode !== previous);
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
// Pick a point within the current event even when advance moves it across
// the 720° seam. For a stuck needle use its expected opening time.
export function liftMark(p: Run["pump"], stage: string) {
  if (stage === "Pre-lift") return p.start + 0.026;
  if (stage === "Reseat") return p.end + 0.045;
  return Math.max(p.start + 0.072, Math.min(3 / degrees, p.end - 0.002));
}
export function eventFor(channel: Channel, n: number, run?: Run) {
  const timing = firing.indexOf(n);
  switch (channel) {
    case "Delivery":
      return {
        target: "pump.plunger",
        time:
          (timing + (run ? (run.pump.start + run.pump.end) / 2 : 0) + period) %
          period,
      };
    case "Burn":
      return { target: "bottom.piston" + n, time: timing + 38 / degrees };
    case "Needle":
      return {
        target: "injectors.needle",
        time:
          (timing +
            (run ? liftMark(run.pump, "Main lift") : 3 / degrees) +
            period) %
          period,
      };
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
    case "Delivery":
      return linePulse(t, n, run.pump);
    case "Burn":
      return combustion(t, n, run.miss, run.pump);
    case "Needle":
      return injection(t, n, run.blocked, run.pump).spray;
    case "Exhaust":
      return turbinePulse(t, n, run.miss, run.energy);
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
  const baseline = healthy(run);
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

export function healthy(run: Run) {
  return run.fault ? operatingPoint(run.load, "", 1, run.settings) : run;
}

// Pick the same hardware shown in the assembly. The vertical marker is
// always the healthy value at identical throttle, speed and temperature.
export function readings(run: Run) {
  const { state, frame, charge } = run.pump;
  const g = frame.governor;
  const rows = [
    ["Housing pressure", frame.timing.pressure, "pump.feed"],
    ["Timer travel", frame.timing.fraction, "pump.timer"],
    ["Intake signal", state.boost, "turbo.intake"],
    ["Diaphragm pressure", g.pressure, "pump.boost"],
    ["Governor request", g.request, "pump.governor"],
    ["Fuel stroke", charge, "pump.plunger"],
  ] as const;
  return [
    ...rows,
    ...(state.fit === "absent"
      ? []
      : [["Cold stop", frame.coldFloor, "pump.acsd"] as const]),
  ];
}

export const finding: Record<string, string> = {
  cylinder:
    "The injector opens but this cylinder contributes no burn. In this example sealing pressure is too low for ignition. Verify compression at the specified cranking speed and consider spray quality and timing.",
  drag: "The pump sends a pulse, but the needle stays seated. The missed burn reduces the energy driving the turbo.",
  "boost-control":
    "Exhaust bypasses the turbine even at light load. The rotor still turns, but less boost reaches the pump.",
  "rotor-contact":
    "Both wheels stop. The intake signal drops and the compensator limits fuel under load.",
  "timer-drag":
    "Housing pressure builds as speed rises, but the timer stays at base. All six delivery windows shift later.",
  "regulator-drift":
    "Low housing pressure leaves the timer near base even at speed. Compare the feed pump and timer together.",
  "speed-control":
    "The governor cuts back too early. Raise RPM at fixed throttle and compare the governor request with the fuel stroke.",
  "membrane-leak":
    "Pressure reaches the intake but is lost at the compensator. The spill ring limits delivery under load.",
  "spill-binding":
    "The governor requests more fuel, but the spill ring stays at short delivery. Compare the pump request and fuel stroke.",
  "cold-advance":
    "The cold stop stays engaged when warm. At low RPM, compare timer travel and fast idle as you raise fuel temperature.",
};
export function clues(run: Run) {
  const base = healthy(run);
  return readings(run).map(([name, value, target], i) => ({
    name,
    value,
    target,
    reference: readings(base)[i][1],
  }));
}
