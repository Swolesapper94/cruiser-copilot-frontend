import { standFaults, type BenchPoint } from "./pumpBench";
import { demandForCharge } from "./meterScale";
import { coldAt } from "./coldStart";
import {
  advanceAt,
  startTimer,
  timerTargets,
  timerFocus,
  hasTimer,
  type TimerPart,
} from "./advance";
import { governorPose } from "./governor";
import {
  deliveryAt,
  hasBoost,
  meterTargets,
  type MeterState,
  type MeterPart,
} from "./metering";
import { connections } from "./graph";
import type { Profile } from "./fuelBook";

export const coldTargets = {
  waxBody: "pump.acsd",
  waxRod: "pump.acsd",
  coldLever: "pump.acsd",
  idleLever: "pump.acsd",
  idleBracket: "pump.acsd",
} as const;
export type ColdPart = keyof typeof coldTargets;
export const runTargets = { ...timerTargets, ...meterTargets, ...coldTargets };
export type RunPart = TimerPart | MeterPart | ColdPart;
export type RunView = "whole" | "cold" | "control" | "delivery";
export type RunState = {
  view: RunView;
  focus: RunPart;
  fit: "absent" | "example" | "fitted";
  rpm: number;
  throttle: number;
  boost: number;
  warm: number;
  warming?: boolean;
  // Local training input. No garage state or identification is inferred.
  fault?: string;
  bench?: BenchPoint;
  stand?: boolean;
};
export function canRun(p: Profile) {
  return hasTimer(p) && hasBoost(p);
}
export function coldFit(p: Profile, confirmed?: string): RunState["fit"] {
  if (
    p.acsd === "1" ||
    confirmed === "absent" ||
    !connections("pump", "acsd").some((e) => e.target === "pump.timer") ||
    !connections("pump", "acsd").some((e) => e.target === "pump.governor")
  )
    return "absent";
  return p.acsd === "0" || confirmed === "present" ? "fitted" : "example";
}
export const coldIds = ["pump.acsd", "fault:cold-advance", "check:coldAdvance"];
export const runFocus: Partial<Record<string, RunPart>> = {
  ...timerFocus,
  pump: "piston",
  "pump.acsd": "waxRod",
  "fault:cold-advance": "coldLever",
  "check:coldAdvance": "idleLever",
  "pump.governor": "weights",
  "pump.plunger": "ring",
  "pump.shaft": "gear",
  "pump.delivery": "valve",
  "pump.head": "head",
  "pump.boost": "diaphragm",
  "check:pumpBoostCurve": "diaphragm",
  "check:pumpCutback": "weights",
  "check:pumpSlide": "ring",
  "fault:spill-binding": "ring",
  "fault:membrane-leak": "diaphragm",
};
export function runView(k: RunPart): RunView {
  if (k in coldTargets) return "cold";
  if (k in timerTargets || k === "cam" || k === "gear") return "whole";
  return ["valve", "head", "ring", "plunger"].includes(k)
    ? "delivery"
    : "control";
}
export function runStart(
  id: string,
  fit: RunState["fit"],
  cold: boolean,
  saved?: RunState,
): RunState {
  if (
    saved?.fit === fit &&
    ((id === "pump" && !cold) || runTargets[saved.focus] === id) &&
    (!cold || saved.view === "cold")
  )
    return saved;
  const startCold = fit !== "absent" && (cold || coldIds.includes(id));
  const chosen: RunPart = startCold
    ? coldIds.includes(id)
      ? runFocus[id]!
      : "waxRod"
    : coldIds.includes(id)
      ? "piston"
      : (runFocus[id] ?? "piston");
  const focus =
    chosen === "face" ? "cam" : chosen === "plungerLift" ? "plunger" : chosen;
  return {
    ...(startCold
      ? { rpm: 900, throttle: 0, boost: 0, warm: 0 }
      : { rpm: 2050, throttle: 0.74, boost: 0.57, warm: 1 }),
    ...(saved?.fit === fit ? saved : {}),
    fit,
    view: runView(focus),
    focus,
  };
}
export function warmPump(s: RunState, ms: number) {
  if (!s.warming || s.fit === "absent") return s;
  const warm = Math.min(1, s.warm + ms / 8500);
  return { ...s, warm, warming: warm < 1 };
}
// One shaft angle. The timer changes relative cam phase, never the drive
// gear phase or the orientation of the distributor spindle. FU-3, 51, 76–78,
// 84–86, 90–91. Illustrative stops and normalized travel, no stand fit.
export function runningAt(s: RunState, turn: number) {
  const warm = s.fit === "absent" ? 1 : s.fault === "cold-advance" ? 0 : s.warm;
  const bench =
    (!s.fault ||
      (s.stand && s.bench && standFaults(s.bench).includes(s.fault))) &&
    s.warm === 1 &&
    !s.warming &&
    s.rpm === s.bench?.rpm &&
    (s.bench.channel !== "delivery" || s.throttle === 1)
      ? s.bench
      : undefined;
  const wax = coldAt(warm);
  const timer = {
    ...startTimer("pump.timer"),
    view: "drive" as const,
    rpm: s.rpm,
    pressureLoss: s.fault === "regulator-drift" ? 1 : 0,
    binding: s.fault === "timer-drag" ? 1 : 0,
    focus: s.focus as TimerPart,
  };
  const hydraulic = advanceAt(timer, 0, bench);
  // A cold mechanical minimum can release while the hydraulic timer is
  // already advanced. Avoid counting the same piston stroke twice.
  const coldFloor = 0.48 * (1 - warm);
  const timing = advanceAt(timer, coldFloor, bench);
  const input = {
    speed: (s.rpm - 900) / 2700,
    shaftRatio: s.rpm / 4200,
    throttle: Math.max(s.throttle, wax.minimum),
    boost: bench?.boost ?? s.boost,
    benchStop:
      bench?.channel === "delivery"
        ? demandForCharge(
            s.fault === "membrane-leak"
              ? bench.zeroSignalFraction!
              : bench.fraction,
          )
        : undefined,
    loss: s.fault === "membrane-leak" ? (bench?.boost ?? s.boost) : 0,
    cutback: s.fault === "speed-control",
  };
  const governor = governorPose(input);
  const meter: MeterState = {
    view: "section",
    demand: governor.demand,
    fault: s.fault === "spill-binding",
    focus: s.focus as MeterPart,
    governor: input,
  };
  const rise = -timing.ringAngle / (Math.PI * 2);
  const delivery = deliveryAt((turn + rise) % 1, meter);
  return {
    bench,
    wax,
    timing,
    hydraulic,
    governor,
    delivery,
    meter,
    timer,
    coldFloor,
    rise,
  };
}
export type RunFrame = ReturnType<typeof runningAt>;
