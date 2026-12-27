// RM172E FU-3 describes the VE metering principle. The figures here are
// drawing coordinates and an illustrative port schedule, never bench data.
import { driveReading, lobes, low, stroke } from "./pumpDrive";
import { outlets } from "./pumpParts";
import { connections } from "./graph";
import { linkedEquipment, type Profile } from "./fuelBook";
import fuel from "./fuel.json";

export const meterTargets = {
  plunger: "pump.plunger",
  ring: "pump.plunger",
  head: "pump.head",
  valve: "pump.delivery",
} as const;
export type MeterPart = keyof typeof meterTargets;
export type MeterState = {
  focus: MeterPart;
  view: "section" | "port" | "outlets" | "solid";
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
    focus,
    ...(id === ringFault ? { fault: true } : {}),
    ...((saved?.view === "port" && (focus === "head" || focus === "valve")) ||
    (saved?.view === "outlets" && focus !== "valve")
      ? { view: "section" as const }
      : {}),
  };
}
export const portRadius = 0.012;
export const ringEdge = 0.602;
const short = 0.28,
  long = 0.78,
  closed = 0.1;
export const spillPort = ringEdge - low - stroke * long - portRadius;
const startAt = (fraction: number) =>
  Math.acos(1 - 2 * fraction) / (Math.PI * 2);
export const compareAt = 0.25;
export function deliveryAt(turn: number, state: MeterState) {
  const { height, number } = driveReading(turn);
  const phase = turn * lobes - (number - 1);
  const advance = phase < 0.5;
  const requested = short + (long - short) * state.demand;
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
