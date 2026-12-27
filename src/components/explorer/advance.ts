import { connections } from "./graph";
import { linkedEquipment, type Profile } from "./fuelBook";
import { lobes, pumpTravel } from "./pumpDrive";
import fuel from "./fuel.json";

// RM172E FU-3, 32, 51–52, 76–78. All lengths are in pump model units.
// These are independent training controls, not a stand curve. Do not
// interpolate between the conflicting FU-78 / A-14 destination rows.
export const timerX = -0.5,
  timerY = -0.839,
  pistonEnd = 0.19,
  springSeat = 0.635;
export const maxTravel = 0.152;
export const minRPM = 900,
  maxRPM = 3600;
export const timerTargets = {
  piston: "pump.timer",
  journal: "pump.timer",
  coil: "pump.timer",
  adjuster: "pump.timer",
  lid: "pump.timer",
  slidePin: "pump.rollers",
  carrier: "pump.rollers",
  follower: "pump.rollers",
  face: "pump.cam",
  plungerLift: "pump.plunger",
  vane: "pump.feed",
  shaft: "pump.shaft",
} as const;
export type TimerPart = keyof typeof timerTargets;
export type TimerState = {
  view: "linkage" | "piston" | "drive" | "lift";
  focus: TimerPart;
  rpm: number;
  pressureLoss: number;
  binding: number;
  sweep?: number;
};
export const timerFocus: Partial<Record<string, TimerPart>> = {
  pump: "piston",
  "pump.timer": "piston",
  "pump.rollers": "carrier",
  "pump.feed": "vane",
  "pump.shaft": "shaft",
  "pump.cam": "face",
  "pump.plunger": "plungerLift",
  "fault:timer-drag": "piston",
  "fault:timer-preset": "adjuster",
  "fault:pin-disengaged": "slidePin",
  "fault:regulator-drift": "vane",
  "fault:blade-bind": "vane",
  "fault:liner-index": "vane",
  "fault:uneven-rollers": "follower",
  "check:pumpAdvance": "piston",
  "check:pumpTimerBase": "adjuster",
  "check:pumpTimerPin": "slidePin",
  "check:pumpPressure": "vane",
  "check:pumpOverflow": "vane",
  "check:pumpBlades": "vane",
  "check:pumpCamPhase": "face",
  "check:pumpRollers": "follower",
};
export function hasTimer(p: Profile) {
  if (fuel.engine !== "1HD-T" || (p.engine && p.engine !== "0")) return false;
  return (
    (
      [
        ["shaft", "Drives", "feed"],
        ["feed", "Supplies", "timer"],
        ["timer", "Moves", "rollers"],
        ["rollers", "Supports", "cam"],
        ["cam", "Drives", "plunger"],
      ] as const
    ).every(
      ([from, verb, to]) =>
        linkedEquipment(p, "pump." + from) &&
        linkedEquipment(p, "pump." + to) &&
        connections("pump", from).some(
          (e) => e.target === "pump." + to && e.relation === verb,
        ),
    ) &&
    fuel.modes.some(
      (m) => m.id === "timer-drag" && m.direct.includes("pumpAdvance"),
    )
  );
}
export function timerBranch(profile: Profile) {
  const market =
    profile.market === "0"
      ? "Europe"
      : profile.market === "1"
        ? "Other destinations"
        : "Destination unknown";
  const bacs =
    profile.bacs === "0"
      ? "With BACS"
      : profile.bacs === "1"
        ? "Without BACS"
        : "BACS unknown";
  return market + " · " + bacs;
}
export function partView(part: TimerPart): TimerState["view"] {
  if (part === "vane" || part === "shaft") return "drive";
  if (part === "face" || part === "plungerLift") return "lift";
  if (["journal", "coil", "lid", "adjuster"].includes(part)) return "piston";
  return "linkage";
}
export function startTimer(id: string, saved?: TimerState): TimerState {
  if (saved && (id === "pump" || timerTargets[saved.focus] === id))
    return saved;
  const focus = timerFocus[id] ?? "piston";
  return {
    rpm: minRPM,
    sweep: 0,
    pressureLoss: 0,
    binding: 0,
    ...saved,
    view: partView(focus),
    focus,
  };
}
export const timerPresets = [
  { name: "Low RPM", rpm: minRPM, pressureLoss: 0, binding: 0 },
  { name: "High RPM", rpm: maxRPM, pressureLoss: 0, binding: 0 },
  { name: "Low pressure", rpm: maxRPM, pressureLoss: 1, binding: 0 },
  { name: "Stuck piston", rpm: maxRPM, pressureLoss: 0, binding: 1 },
] as const;
export function advanceAt(
  t: TimerState,
  minimum = 0,
  bench?: { channel: string; fraction: number },
) {
  const speed = (t.rpm - minRPM) / (maxRPM - minRPM);
  // A preloaded return spring opposes housing pressure on the piston.
  // The lost-pressure and jammed-at-rest cases isolate separate failures.
  const pressure =
    bench?.channel === "pressure"
      ? bench.fraction * (1 - 0.8 * t.pressureLoss)
      : (0.18 + 0.82 * speed) * (1 - 0.8 * t.pressureLoss);
  const fraction =
    bench?.channel === "timer"
      ? bench.fraction * (1 - t.binding)
      : Math.min(1, Math.max(minimum, (pressure - 0.24) / 0.76)) *
        (1 - t.binding);
  const travel = maxTravel * fraction;
  // At the centre of the cross-bore, z = y tan(angle). The sliding
  // joint takes up radial motion while the piston translates along +Z.
  const ringAngle = Math.atan(travel / timerY);
  return { pressure, fraction, travel, ringAngle, pumpRPM: t.rpm / 2 };
}
export function timerLift(phase: number, ringAngle: number) {
  return pumpTravel(((phase + 0.5) * Math.PI * 2) / lobes - ringAngle);
}
export function sweepTimer(t: TimerState, elapsed: number) {
  if (t.sweep === undefined) return t;
  const progress = Math.min(1, t.sweep + elapsed / 6200);
  return {
    ...t,
    sweep: progress === 1 ? undefined : progress,
    rpm: minRPM + ((maxRPM - minRPM) * (1 - Math.cos(Math.PI * progress))) / 2,
  };
}
