import fuel from "./fuel.json";
import type { PumpFact, PumpDiagnostics } from "../../types/pump";
import { readPumpBook } from "./pumpBook";

export type Option = keyof typeof fuel.options;
export type Profile = Partial<Record<Option | "month", string>>;
export type FuelFact = {
  id: string;
  check: string;
  quantity: string;
  condition: string;
  values: (string | number)[];
  unit: string;
  sources: string[];
  kind: string;
  requires: string[];
};
export type FuelBook = { facts: FuelFact[]; pumpFacts: PumpFact[] };
export type Mode = (typeof fuel.modes)[number];
export const checks: Record<string, (typeof fuel.checks)["auxiliary"]> =
  fuel.checks;
export const optionKeys = Object.keys(fuel.options) as Option[];

// Only the bundled viewer's rules are indexed. A compatible registry can
// change profiles, so always evaluate the current choices in restriction().
// Keep the full drawing alias and the original rule order.
const rulesByTarget = new Map<string, string[]>();
for (const [rule, targets] of Object.entries(fuel.optionalParts)) {
  for (const target of new Set(targets)) {
    const rules = rulesByTarget.get(target);
    if (rules) rules.push(rule);
    else rulesByTarget.set(target, [rule]);
  }
}

export const requirements = (id: string) => rulesByTarget.get(id)?.slice() ?? [];

function requirement(rule: string) {
  const [key, value] = rule.split(":") as [Option, string];
  return {
    key,
    value,
    label: value
      .split(",")
      .map((v) => fuel.options[key]?.[Number(v)])
      .join(" or "),
  };
}
export function restriction(profile: Profile, rules: string[]) {
  const terms = rules.map(requirement);
  const conflict = terms.some(
    ({ key, value }) =>
      profile[key] && !value.split(",").includes(profile[key]),
  );
  const pending = terms.some(({ key }) => !profile[key]);
  return { conflict, pending, label: terms.map((t) => t.label).join(" · ") };
}
export function available(profile: Profile, id: string) {
  return !restriction(profile, requirements(id)).conflict;
}
// Keep the manual and automatic drawings accessible for explicit comparisons.
// A link from a different assembly must also match the selected gearbox.
export function linkedEquipment(profile: Profile, id: string) {
  const [assembly] = id.split(".");
  return (
    available(profile, id) && (id === assembly || available(profile, assembly))
  );
}
export const coachAssemblies = [
  "panels",
  "frontDoor",
  "rearDoor",
  "liftGate",
  "swingGate",
  "seals",
  "roofSlide",
  "trimPack",
  "dashPanel",
  "frontSeat",
  "rearSeats",
  "restraints",
  "mounts",
] as const;
const coachIds = new Set<string>(coachAssemblies);
export const coachSystem = (target: string) =>
  coachIds.has(target.split(".")[0]);
export const bodySystem = (target: string) =>
  [
    "headlamp",
    "bodyLamps",
    "switchgear",
    "meters",
    "wash",
    "blower",
    "heater",
    "cooler",
    "compressor",
    "climate",
    "accessory",
    "doorPack",
    "earth",
  ].includes(target.split(".")[0]);
export const electrical = (target: string) =>
  [
    "headlamp",
    "bodyLamps",
    "switchgear",
    "meters",
    "wash",
    "blower",
    "heater",
    "cooler",
    "compressor",
    "climate",
    "accessory",
    "doorPack",
    "earth",
    "battery",
    "starter",
    "startControl",
    "changeover",
    "alternator",
    "glow",
    "preheat",
    "distribution",
    "harness",
  ].includes(target.split(".")[0]);
export function coachRoutes(profile: Profile) {
  return fuel.routes.filter(
    (r) =>
      r.parts.some(coachSystem) &&
      r.parts.every((p) => linkedEquipment(profile, p)),
  );
}
export function circuitRoutes(profile: Profile) {
  return fuel.routes.filter(
    (r) =>
      !r.parts.some(coachSystem) &&
      r.parts.some(electrical) &&
      r.parts.every((p) => linkedEquipment(profile, p)),
  );
}
export function showValues(profile: Profile, check: string) {
  if (
    profile.rearcarrier === "3" &&
    /^rear(Mesh|Preload|Open|Locked|Lsd|Travel|Face)$/.test(check)
  )
    return false;
  const page = checks[check]?.sources[0].printedPage;
  if (
    page?.startsWith("BO-") &&
    ["stripFit", "roofTravel", "screenLeak"].includes(check)
  )
    return (
      profile.chassis !== "2" &&
      !restriction(profile, checks[check].requires).conflict
    );
  if (/^(AC|BE)-/.test(page) && profile.chassis === "2") return false;
  if (/^(ST|CH)-/.test(page))
    return (
      profile.engine !== "1" &&
      profile.chassis !== "2" &&
      !restriction(profile, checks[check].requires).conflict
    );
  if (page?.startsWith("BR-") && profile.brakebuild === "1") return false;
  if (page?.startsWith("SR-") && profile.assist === "2") return false;
  if (/^(SA|TF|AT|MT|SR|BR)-/.test(page))
    return (
      profile.chassis !== "2" &&
      (!/^(AT|MT)-/.test(checks[check].sources[0].printedPage) ||
        profile.engine !== "1") &&
      !restriction(profile, checks[check].requires).conflict
    );
  if (profile.engine === "1") return false;
  if (
    profile.tanks === "2" &&
    checks[check].sources.some((s) => s.manual === "RM184E")
  )
    return false;
  if (
    profile.nozzle === "2" &&
    checks[check].sources.some((s) =>
      /^FU-(1[6-9]|2[0-6])$/.test(s.printedPage),
    )
  )
    return false;
  return !restriction(profile, checks[check].requires).conflict;
}
export function pumpRows(profile: Profile, facts: PumpFact[]) {
  if (profile.engine === "1") return [];
  const codes: Record<string, [keyof Profile, unknown, unknown]> = {
    transmission: ["transmission", "M/T", "A/T"],
    market: ["market", "Europe", "other"],
    bacs: ["bacs", true, false],
    hac: ["hac", true, false],
    ACSD: ["acsd", true, false],
    solenoidVolts: ["volts", 12, 24],
  };
  return facts.filter((f) =>
    Object.entries(f.applicability ?? {}).every(([key, value]) => {
      if (key === "PCS" && value === true) return false;
      const variants = codes[key];
      if (!variants) return true;
      const choice = profile[variants[0]];
      return !choice || variants[choice === "0" ? 1 : 2] === value;
    }),
  );
}
export function readFuelBook(raw: string, graph: PumpDiagnostics): FuelBook {
  const pumpFacts = readPumpBook(raw, graph);
  const data = JSON.parse(raw).fuel;
  const invalid = () => {
    throw Error("Expected the local 1HD-T fuel reference.");
  };
  if (
    data?.version !== fuel.version ||
    data.status !== "reference-only" ||
    data.vehicleMatched !== false ||
    data.engine !== "1HD-T" ||
    !Array.isArray(data.facts) ||
    data.facts.length < 1 ||
    data.facts.length > 2000
  )
    invalid();
  const ids = new Set<string>();
  for (const r of data.facts as FuelFact[]) {
    if (
      !r ||
      ![r.id, r.check, r.quantity, r.condition, r.unit, r.kind].every(
        (v) => typeof v === "string" && v.length <= 500,
      ) ||
      ids.has(r.id) ||
      !Object.hasOwn(checks, r.check)
    )
      invalid();
    ids.add(r.id);
    const test = checks[r.check];
    if (
      !Array.isArray(r.sources) ||
      !r.sources.length ||
      !r.sources.every((s) => test.sources.some((p) => p.printedPage === s)) ||
      !Array.isArray(r.requires) ||
      !r.requires.every(
        (t) =>
          typeof t === "string" &&
          /^[a-z]+:[0-9]$/.test(t) &&
          !!requirement(t).label,
      ) ||
      ![
        "range",
        "nominal",
        "minimum",
        "maximum",
        "code",
        "options",
        "tolerance",
        "approx",
        "reference",
      ].includes(r.kind) ||
      !Array.isArray(r.values) ||
      !r.values.length ||
      r.values.length > 100 ||
      !r.values.every((v) =>
        r.kind === "code"
          ? typeof v === "string" && v.length < 150
          : Number.isFinite(v),
      ) ||
      (r.kind !== "options" &&
        r.values.length !==
          (["range", "tolerance"].includes(r.kind) ? 2 : 1)) ||
      (r.kind === "range" && r.values[1] < r.values[0])
    )
      invalid();
  }
  return { facts: data.facts, pumpFacts };
}
export function format(r: FuelFact) {
  const prefix: Record<string, string> = {
    approx: "≈ ",
    reference: "Ref. ",
    minimum: "≥ ",
    below: "< ",
    maximum: "≤ ",
  };
  return (
    (prefix[r.kind] ?? "") +
    r.values
      .map((v) =>
        typeof v === "number" && r.kind === "options" ? v.toFixed(3) : v,
      )
      .join(r.kind === "range" ? "–" : r.kind === "tolerance" ? " ± " : ", ") +
    " " +
    r.unit
  );
}

// A production window is a lead for an EPC enquiry, never a vehicle match.
export function holderWindow(p: Profile) {
  const model = fuel.catalogue.models.find(
    (m) => m.code === fuel.options.model[Number(p.model)],
  );
  if (
    !p.model ||
    !model ||
    !p.month ||
    !/^\d{4}-(0[1-9]|1[0-2])$/.test(p.month)
  )
    return;
  if (
    p.engine === "1" ||
    p.market === "0" ||
    (p.chassis && p.chassis !== "1") ||
    (p.transmission && p.transmission !== model.gearbox) ||
    p.month < model.from
  )
    return;
  return fuel.catalogue.holderPeriods.find(
    ([from, to]) => from <= p.month! && p.month! <= to,
  );
}
