import { closed } from "./meterScale";
// RM172E FU-3 describes the VE metering principle. The figures here are
// drawing coordinates and an illustrative port schedule, never bench data.
import {
  initialInput,
  lowSetting as short,
  highSetting as long,
  balance,
  type GovernorInput,
} from "./governor";
import { driveReading, lobes, low, stroke } from "./pumpDrive";
import { outlets } from "./pumpParts";
import { connections } from "./graph";
import { linkedEquipment, type Profile } from "./fuelBook";
import fuel from "./fuel.json";

export const boostTargets = {
  diaphragm: "pump.boost",
  rod: "pump.boost",
  pin: "pump.boost",
  rocker: "pump.boost",
  cap: "pump.boost",
  returnCoil: "pump.boost",
  guide: "pump.boost",
  followerSpring: "pump.boost",
} as const;
export const governorTargets = {
  ...boostTargets,
  weights: "pump.governor",
  sleeve: "pump.governor",
  link: "pump.governor",
  spring: "pump.governor",
  throttle: "pump.governor",
  gear: "pump.shaft",
  cam: "pump.cam",
} as const;
export type GovernorPart = keyof typeof governorTargets;
export const meterTargets = {
  ...governorTargets,
  plunger: "pump.plunger",
  ring: "pump.plunger",
  head: "pump.head",
  valve: "pump.delivery",
} as const;
export type MeterPart = keyof typeof meterTargets;
export type MeterState = {
  sweep?: number;
  focus: MeterPart;
  view:
    | "section"
    | "port"
    | "outlets"
    | "solid"
    | "governor"
    | "weights"
    | "boost"
    | "diaphragm";
  governor?: GovernorInput;
  fault: boolean;
  demand: number;
};
export const ringFault = "fault:spill-binding";
export const meteringNodes = [
  "pump",
  "pump.plunger",
  "pump.head",
  "pump.delivery",
  "pump.governor",
  ringFault,
  "check:pumpSlide",
  "check:pumpPinFit",
];
export function hasMetering(profile: Profile) {
  if (profile.engine && profile.engine !== "0") return false;
  return (
    ["pump.governor", "pump.plunger", "pump.head", "pump.delivery"].every((k) =>
      linkedEquipment(profile, k),
    ) &&
    connections("pump", "governor").some(
      (e) => e.relation === "Controls" && e.target === "pump.plunger",
    ) &&
    connections("pump", "plunger").some(
      (e) => e.relation === "Runs in" && e.target === "pump.head",
    ) &&
    connections("pump", "head").some(
      (e) => e.relation === "Feeds" && e.target === "pump.delivery",
    ) &&
    fuel.modes.some(
      (m) =>
        "fault:" + m.id === ringFault &&
        m.parts.includes("pump.plunger") &&
        m.direct.includes("pumpPinFit"),
    )
  );
}
export const boostView = (view?: MeterState["view"]) =>
  view === "boost" || view === "diaphragm";
export const boostFocus: Partial<Record<string, MeterPart>> = {
  pump: "diaphragm",
  "pump.boost": "diaphragm",
  "pump.governor": "link",
  "pump.plunger": "ring",
  "turbo.intake": "cap",
  "turbo.compressor": "cap",
  "fault:charge-loss": "cap",
  "check:boostPressure": "cap",
  "fault:membrane-leak": "diaphragm",
  "check:pumpSeal": "diaphragm",
  "fault:boost-binding": "pin",
  "check:pumpBoostCurve": "rod",
  "fault:boost-preload": "returnCoil",
  "check:pumpBoostSpring": "returnCoil",
};
export function hasBoost(p: Profile) {
  return (
    fuel.engine === "1HD-T" &&
    hasGovernor(p) &&
    ["turbo.intake", "turbo.compressor", "pump.boost"].every((k) =>
      linkedEquipment(p, k),
    ) &&
    connections("pump", "boost").some(
      (e) =>
        e.target === "turbo.intake" && e.relation === "Receives pressure from",
    ) &&
    connections("pump", "boost").some(
      (e) => e.target === "pump.governor" && e.relation === "Acts through",
    ) &&
    connections("turbo", "compressor").some(
      (e) => e.target === "turbo.intake" && e.relation === "Feeds",
    )
  );
}
export function boostStart(id: string, saved?: MeterState): MeterState {
  const focus =
    saved &&
    boostView(saved.view) &&
    (id === "pump" || meterTargets[saved.focus] === id)
      ? saved.focus
      : (boostFocus[id] ?? "diaphragm");
  return {
    focus,
    view:
      saved?.view === "diaphragm" && focus in boostTargets
        ? "diaphragm"
        : "boost",
    fault: false,
    demand: saved?.demand ?? 1,
    sweep: saved?.governor?.boost === undefined ? 0 : undefined,
    governor: { throttle: 0.89, speed: 0.38, boost: 0, ...saved?.governor },
  };
}
export function boostBranch(p: Profile) {
  if (p.market === "0") return "Europe";
  if (p.market === "1" && p.bacs === "0") return "Other markets · with BACS";
  if (p.market === "1" && p.bacs === "1") return "Other markets · without BACS";
  return "Market or BACS unconfirmed";
}
export const governorView = (view?: MeterState["view"]) =>
  view === "governor" || view === "weights" || boostView(view);
export const governorFocus: Record<string, MeterPart> = {
  pump: "weights",
  "pump.governor": "weights",
  "pump.shaft": "gear",
  "pump.cam": "cam",
  "pump.plunger": "ring",
  "fault:external-link": "throttle",
  "check:pumpLever": "throttle",
  "fault:holder-play": "weights",
  "check:pumpHolder": "weights",
  "check:pumpProjection": "sleeve",
  "check:pumpPinFit": "link",
  "fault:speed-control": "spring",
  "check:pumpCutback": "spring",
};
export function hasGovernor(profile: Profile) {
  return (
    hasMetering(profile) &&
    linkedEquipment(profile, "pump.shaft") &&
    connections("pump", "shaft").some(
      (e) => e.relation === "Drives" && e.target === "pump.governor",
    ) &&
    connections("pump", "governor").some(
      (e) => e.relation === "Driven by" && e.target === "pump.shaft",
    )
  );
}
export function governorStart(id: string, saved?: MeterState): MeterState {
  const focus =
    saved &&
    (id === "pump" || meterTargets[saved.focus] === id) &&
    !(saved.focus in boostTargets) &&
    (saved.focus in governorTargets ||
      saved.focus === "ring" ||
      saved.focus === "plunger")
      ? saved.focus
      : (governorFocus[id] ?? "weights");
  return {
    focus,
    view:
      saved?.view === "weights" && (focus === "weights" || focus === "sleeve")
        ? "weights"
        : "governor",
    fault: false,
    governor: saved?.governor ?? initialInput,
    demand: saved?.demand ?? 1,
  };
}
export function meterStart(id: string, saved?: MeterState): MeterState {
  let focus: MeterPart = "ring";
  if (id === "pump.head") focus = "head";
  else if (id === "pump.delivery") focus = "valve";
  else if (id === "pump.plunger" && saved?.focus !== "ring") focus = "plunger";
  else if (id === "check:pumpSlide") focus = "plunger";
  else if (id === "pump" && saved) focus = saved.focus;
  return {
    view: "section",
    demand: 1,
    fault: false,
    ...saved,
    ...(governorView(saved?.view) ? { view: "section" as const } : {}),
    focus: focus in governorTargets ? "ring" : focus,
    ...(id === ringFault ? { fault: true } : {}),
    ...((saved?.view === "port" && (focus === "head" || focus === "valve")) ||
    (saved?.view === "outlets" && focus !== "valve")
      ? { view: "section" as const }
      : {}),
  };
}
export const portRadius = 0.012;
export const ringEdge = 0.602;
export const spillPort = ringEdge - low - stroke * long - portRadius;
const startAt = (fraction: number) =>
  Math.acos(1 - 2 * fraction) / (Math.PI * 2);
// Same port timing for the unconstrained request and the actual stop.
export const spillPhaseAt = (demand: number) =>
  startAt(short + (long - short) * demand);
export const compareAt = 0.25;
export const requestAt = (s: MeterState) =>
  s.governor ? balance(s.governor).demand : s.demand;
export function deliveryAt(turn: number, state: MeterState) {
  const { height, number } = driveReading(turn);
  const phase = turn * lobes - (number - 1);
  const advance = phase < 0.5;
  const requested = short + (long - short) * requestAt(state);
  const effective = state.fault ? short : requested;
  const ringShift = (effective - long) * stroke;
  const portX = spillPort + low + stroke * height;
  const open = portX + portRadius >= ringEdge + ringShift - 1e-9;
  const stage: keyof typeof lessonPhase = advance
    ? open
      ? "spill"
      : height >= closed
        ? "deliver"
        : "close"
    : phase < 0.84
      ? "return"
      : "fill";
  // Sequential schematic indexing only. FU-41 does not assign the six
  // sockets to cylinders. No physical A–F to cylinder crosswalk is implied.
  const outlet = outlets[(number - 1) % outlets.length];
  return {
    number,
    phase,
    stage,
    portX,
    ringShift,
    open,
    outlet,
    height,
    start: startAt(closed),
    normalEnd: startAt(requested),
    faultEnd: startAt(short),
    end: startAt(effective),
  };
}
export const lessonPhase = {
  close: ["Inlet closes", "The advancing plunger traps fuel in the head."],
  deliver: [
    "Delivering",
    "The ring covers the spill port. The rotating plunger directs fuel to one outlet.",
  ],
  spill: [
    "Spill open",
    "Fuel spills into the pump housing. Delivery ends while the plunger is still advancing.",
  ],
  return: [
    "Returning",
    "The springs return the plunger as it rotates toward the next outlet.",
  ],
  fill: [
    "Refilling",
    "Fuel enters the growing chamber in the distributor head.",
  ],
};
