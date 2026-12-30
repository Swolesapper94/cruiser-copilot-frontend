import type { Vehicle } from "@/types";
import type { SessionSummary } from "@/lib/client/session-history";
import { byDate, comparison, plateCode, type TruckRecord } from "./record";
import { atSite, positions } from "./positionHistory";
import { normalizePart } from "./locations";

// These are recorded equipment changes, not a presumption that a replacement
// is an upgrade. Never copy titles, sources, notes, serials or setup prose.
const equipment = {
  pump: "Pump",
  "pump.acsd": "Cold advance device",
  "turbo.intake": "Intake pipe",
  turbo: "Turbocharger",
  "filter.head": "Fuel filter head",
  "filter.heater": "Fuel heater",
  "filter.switch": "Filter switch",
  "tank.pickup": "Tank pickup",
  "lines.main": "Fuel supply line",
  "lines.clean": "Filtered fuel line",
};

function current(r: TruckRecord, target: string) {
  const row = comparison(r, target);
  const disputed =
    row.ambiguous ||
    r.entries.some(
      (e) =>
        e.kind === "conflict" &&
        e.targets.includes(target) &&
        (!e.date || !row.actual?.date || e.date >= row.actual.date),
    );
  return { ...row, disputed, actual: disputed ? undefined : row.actual };
}

// A case is a snapshot of the selected truck, never the catalog profile,
// the 3D view, an older case, or a customer's proposed build.
export function diagnosticProfile(r: TruckRecord) {
  const code = plateCode(r.model);
  // A frame family or stamped serial is not a full model code.
  const modelCode =
    code &&
    /^HDJ8[01][A-Z]{1,2}-[A-Z0-9]{3,10}$/.test(code) &&
    code.startsWith(r.family)
      ? code
      : undefined;
  const year = r.month && Number(r.month.slice(0, 4));
  const market =
    r.market && /^[A-Za-z][A-Za-z .()-]{0,39}$/.test(r.market)
      ? r.market
      : undefined;
  const pump = current(r, "pump");
  const device = current(r, "pump.acsd");
  const tag = pump.actual?.kind === "fitted" ? pump.actual.part : undefined;
  const pumpModel =
    tag &&
    /^[A-Z0-9][A-Z0-9./ -]{1,63}$/i.test(tag) &&
    !/(?:HDJ8[01]|SERIAL|S\/N)/i.test(tag) &&
    /\d/.test(tag)
      ? tag
      : undefined;
  // A device observation on a previous pump can't describe its replacement.
  const acsdConfiguration =
    !pump.disputed &&
    pump.actual?.kind !== "removed" &&
    device.actual?.date &&
    device.actual.date >= (pump.actual?.date ?? "")
      ? device.actual.kind === "fitted"
        ? "present"
        : "absent"
      : undefined;
  const automatic = current(r, "automatic");
  const manual = current(r, "manual");
  const autoFitted = automatic.actual?.kind === "fitted";
  const manualFitted = manual.actual?.kind === "fitted";
  const transmission =
    !automatic.disputed && !manual.disputed && autoFitted !== manualFitted
      ? autoFitted
        ? "automatic"
        : "manual"
      : undefined;
  const modifications: string[] = [];
  for (const [target, label] of Object.entries(equipment)) {
    const { actual, built } = current(r, target);
    if (!built?.part || !actual?.part) continue;
    if (actual.kind === "removed") modifications.push(label + " removed");
    else if (normalizePart(actual.part) !== normalizePart(built.part))
      modifications.push(label + " differs from factory identifier");
  }
  if (positions(r).length) {
    for (const site of new Set(
      positions(r)
        .filter((p) => p.field !== "inspection")
        .map((p) => p.site),
    )) {
      const original = atSite(r, site, "factory").last;
      const installed = atSite(r, site).last;
      if (
        original &&
        installed?.decision === "verified" &&
        original.normalized !== installed.normalized
      )
        modifications.push(site + " differs from factory identifier");
    }
  }
  const fields = {
    frameFamily: r.family,
    ...(modelCode && { modelCode }),
    // The record has month precision. Its model year isn't a build date.
    ...(year && year >= 1960 && { productionYear: year }),
    ...(market && { market }),
    ...(transmission && { transmission }),
    ...(pumpModel && { pumpModel }),
    ...(acsdConfiguration && { acsdConfiguration }),
    modifications,
  } satisfies Partial<Vehicle>;
  return {
    fields,
    pumpDisputed: pump.disputed,
    deviceDisputed: device.disputed,
  };
}

const fuel = ["pump", "injectors", "pipes", "lines", "tank", "filter"];
const starting = [
  ...fuel,
  "starter",
  "glow",
  "battery",
  "alternator",
  "harness",
  "preheat",
  "startControl",
  "changeover",
];
export function relevantWork(
  r: TruckRecord,
  category?: string,
  selection?: string,
) {
  const groups = new Set(
    category === "smoke" || category === "power-loss"
      ? [...fuel, "turbo", "airBox"]
      : category === "hard-start" || category === "wont-start"
        ? starting
        : [],
  );
  if (selection) groups.add(selection.split(".")[0]);
  return r.entries
    .filter(
      (e) =>
        e.kind === "service" &&
        e.date &&
        e.targets.some((t) => groups.has(t.split(".")[0])),
    )
    .sort(byDate)
    .slice(0, 3);
}

export function previousCases(
  truckId: string,
  links: Record<string, string>,
  history: SessionSummary[],
  exclude?: string,
) {
  return history
    .filter(
      (s) => s.id !== exclude && s.vehicleId && links[s.vehicleId] === truckId,
    )
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 3);
}
