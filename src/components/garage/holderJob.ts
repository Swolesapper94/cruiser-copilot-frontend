import { atSite, holderSite } from "../records/positionHistory";
import { normalizePart } from "../records/locations";
import type { TruckRecord } from "../records/record";
import type { FuelBook } from "../explorer/fuelBook";
import { specificationKeys } from "../explorer/training";
import { cylinders, joints, operation } from "./injectorReview";
import type { Sheet } from "./catalogReview";

// The same definition can participate in many physical joints. Only the
// holder has installation evidence. Never transfer that evidence to a child.
export function station(truck: TruckRecord, site: string, candidate?: string) {
  const factory = atSite(truck, site, "factory");
  const installed = atSite(truck, site);
  const proposed = atSite(truck, site, "proposed").active;
  const mismatch = (value?: string) =>
    !!candidate && !!value && value !== normalizePart(candidate);
  const disputed = factory.conflict || factory.claims.some((a) => mismatch(a.normalized));
  const changed =
    installed.status === "Verified" && mismatch(installed.last?.normalized);
  return {
    site,
    installed,
    proposed,
    changed,
    catalog: disputed ? "Conflicting" : candidate ? "Candidate" : "Unknown",
    candidate: disputed ? undefined : candidate,
    blocker: installed.conflict
      ? "Resolve conflicting installation reports"
      : changed
        ? "Different installed part. Verify substitution"
        : disputed
          ? "Resolve conflicting factory evidence"
          : !candidate
            ? "Check catalog applicability"
            : installed.status !== "Verified"
              ? "Verify installation"
              : "Check supersession and kit contents",
    orderable: false,
    serviceReady: false,
  };
}

const interfaces = {
  "seating/53": {
    labels: [
      "clampBolt",
      "clampWasher",
      "23695",
      "23600",
      "holderRing",
      "11176",
    ],
    pages: ["FU-26"],
    stack: [
      "injectors.bolt",
      "injectors.washer",
      "injectors.clamp",
      "injectors.holder",
      "engine.head",
    ],
    scope: "selected",
  },
  "leakoff/52": {
    labels: ["23627A", "23627B", "23760", "23600"],
    pages: ["FU-26"],
    stack: [
      "pipes.bolts",
      "pipes.washers",
      "pipes.leakage",
      "pipes.washers",
      "injectors.holder",
    ],
    scope: "common",
  },
  "pipe/46": {
    labels: ["23600"],
    pages: ["FU-26"],
    stack: ["pipes.unions", "injectors.holder"],
    scope: "common",
  },
  "stack/60": {
    labels: ["23624", "23620", "23659", "23600"],
    pages: ["FU-23", "FU-24"],
    stack: [
      "injectors.nut",
      "injectors.nozzle",
      "injectors.distance",
      "injectors.holder",
    ],
    scope: "internal",
  },
} as const;

export function holderJob(
  sheet: Sheet,
  truck: TruckRecord,
  n: number,
  all: boolean,
  candidate?: string,
  book?: FuelBook,
) {
  const plan = operation(sheet, n, all);
  const selected = all ? cylinders : [n];
  const assemblies = plan.sites.map((site) => station(truck, site, candidate));
  const evidence = joints.map(([title, target, key, locator, condition]) => {
    const details = interfaces[key];
    const numbers = details.scope === "common" ? cylinders : selected;
    const facts = book?.facts.filter(
      (f) =>
        f.id === key &&
        f.check === key.split("/")[0] &&
        f.unit === "N·m" &&
        details.pages.every((p) => f.sources.includes(p)),
    );
    const located =
      specificationKeys(target).includes(key) && facts?.length === 1;
    return {
      title,
      target,
      key,
      locator,
      condition,
      located,
      locked: true,
      inScope: details.scope !== "internal",
      labels: details.labels,
      sites: numbers.map((c) => ({
        c,
        site: holderSite(c),
        stack:
          key === "pipe/46"
            ? ["pipes.line" + c, ...details.stack]
            : [...details.stack],
      })),
    };
  });
  const lines = plan.lines.map((line) => ({
    ...line,
    bindings: evidence
      .filter((j) =>
        line.row
          ? j.labels.some((k) => k === line.row?.labelKey)
          : j.key === "pipe/46",
      )
      .map((j) => j.key),
  }));
  return { ...plan, lines, assemblies, evidence };
}
