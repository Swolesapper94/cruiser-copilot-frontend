import type { DiagnosticSession, VisualRoute } from "@/types";
import type { PumpFact } from "@/types/pump";
import type { Pin, PinTone } from "./diagnosticOverlay";

import graph from "./vehicle.json";

// The backend supplies event order and part identity separately. Always use
// physical sequence for layout and the engine sequence for playback.
const { branches, order, stops } = graph.motion.fuel;
export { order, stops };
export const cylinders = branches.map((b) => b.cylinder);
export const pipeKey = (n: number) => branches[n - 1].target;
export const segments = [...stops, ...branches];
// A private book may verify the reference and unlock its source link. It
// cannot override engine identity or reorder a trace as login completes.
export function referenceOrder(facts?: PumpFact[]) {
  const row = facts?.find(
    (f) =>
      f.check === "valve" &&
      f.quantity === "Injection order / delivery sites" &&
      f.unit === "orientation" &&
      f.scope === "1HD-T" &&
      f.kind === "code" &&
      f.sources.includes("A-11"),
  );
  if (!row || typeof row.values[0] !== "string") return;
  const verified = row.values[0]
    .split("/")[0]
    .trim()
    .split(/\s*[-–]\s*/)
    .map(Number);
  if (
    verified.length === order.length &&
    order.every((n, i) => verified[i] === n)
  )
    return order;
}
const weight: Record<PinTone, number> = {
  waiting: 0,
  next: 2,
  clear: 1,
  uncertain: 3,
  concern: 4,
};
export const tones: Record<PinTone, string> = {
  waiting: "#68e0ef",
  next: "#ffb754",
  clear: "#66efac",
  concern: "#ff785f",
  uncertain: "#c5a2ff",
};
export const descriptions: Record<PinTone, string> = {
  waiting: "Unchecked",
  next: "Next check",
  clear: "Clear",
  concern: "Flagged",
  uncertain: "Unsure",
};
export function fuelEvidence(
  route?: VisualRoute,
  actions?: DiagnosticSession["actions"],
) {
  const site = (check: string) =>
    route?.sites[check]?.state ??
    (route?.current === check ? "next" : "waiting");
  const marks = new Map<string, PinTone>();
  for (const a of actions ?? []) {
    if (a.target && a.inspection?.flow === "visual") {
      if (a.inspection.state === "reopened") marks.delete(a.target);
      else marks.set(a.target, a.inspection.state);
    }
  }
  const combine = (...states: PinTone[]) =>
    states.reduce((a, b) => (weight[a] >= weight[b] ? a : b), "waiting");
  const visual = (...ids: string[]) =>
    combine(...ids.map((id) => marks.get(id) ?? "waiting"));
  const low = site("prime"),
    gate = site("shutoff"),
    inlet = site("nozzleSupply"),
    pipes = site("pipe"),
    pressure = site("nozzleStages");
  const delivery = combine(inlet, visual("pump.delivery", "injectors.holder"));
  const nozzle = combine(
    pressure,
    visual("injectors.needle", "injectors.nozzle"),
  );
  const circuit = stops.map((s, i) =>
    combine(
      i === 4 ? combine(gate, site("timing"), site("coldAdvance")) : low,
      visual(...s.parts, ...s.related),
    ),
  );
  const commonPipe = combine(pipes, visual("pipes.unions"));
  const steel = cylinders.map((n) => combine(commonPipe, visual(pipeKey(n))));
  const leak = route?.sites.pipe?.state === "concern";
  const stopAt = circuit.findIndex((t) => t === "concern" || t === "uncertain");
  const blockDelivery =
    [delivery, gate, commonPipe].some(
      (t) => t === "concern" || t === "uncertain",
    ) || stopAt >= 0;
  const blockNozzle =
    blockDelivery || nozzle === "concern" || nozzle === "uncertain";
  const message = leak
    ? "Trace stopped · Suspected leak. Do not crank or drive."
    : delivery === "concern"
      ? "Delivery flagged · Pulses withheld. The cause is still unknown."
      : blockDelivery
        ? "Delivery unconfirmed · Downstream pulses withheld."
        : blockNozzle
          ? "Nozzle result unresolved · Pulse ends at the inlet."
          : steel.some((t) => t === "concern" || t === "uncertain")
            ? "Unresolved line · Its pulse is withheld pending review."
            : "Illustration only · No live pressure or flow data";
  return {
    circuit,
    steel,
    delivery,
    nozzle,
    leak,
    blockDelivery,
    blockNozzle,
    stopAt,
    message,
  };
}
export type FuelEvidence = ReturnType<typeof fuelEvidence>;
export function flowPins(e: FuelEvidence, focus: string): Pin[] {
  return segments.map((s, i) => ({
    key: s.key,
    target: s.target,
    related: s.related,
    selected: focus === s.key,
    cylinder: i >= 5 ? i - 4 : undefined,
    tone: i < 5 ? e.circuit[i] : e.steel[i - 5],
  }));
}
export const fillEnd = 4.8;
export const start = [0, 0.46, 2.41, 3.28, 3.97, fillEnd];
export const indexAt = (u: number) =>
  u >= fillEnd ? 4 : start.findIndex((v, i) => i > 0 && v > u) - 1;
export const interval = 1.24;
export const duration = (single: number) =>
  fillEnd + interval * (single ? 1 : 6);
export function pulseAt(
  time: number,
  order: number[],
  single: number,
  e: FuelEvidence,
) {
  if (time < fillEnd || e.leak || e.blockDelivery) return;
  const u = Math.min((single ? 1 : 6) - 1e-6, (time - fillEnd) / interval);
  const n = single || order[Math.min(5, Math.floor(u))];
  if (!n || ["uncertain", "concern"].includes(e.steel[n - 1])) return;
  return { n, progress: Math.min(1, (u % 1) * 1.16) };
}
