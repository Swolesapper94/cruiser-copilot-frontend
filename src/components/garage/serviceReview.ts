import {
  planService,
  type ServiceInput,
  type ServiceReview,
} from "../explorer/servicePlan";
import { comparison, plateCode, type TruckRecord } from "../records/record";
import type { Profile } from "../explorer/fuelBook";
import { circuits, headBoxes, reviewAlternatives } from "./fuelSites";
import { siteKey, siteFamily, type SiteReview } from "../explorer/sourcing";
import { atSite, holderSite } from "../records/positionHistory";
import { station } from "./holderJob";
import type { Sheet } from "./catalogReview";
import { period } from "./fitmentReview";
import { normalizePart } from "../records/locations";

// Printed source pages and the filtered January page numbers are different.
// An original-illustration reference can only open its corresponding view.
export function serviceSheet(
  ref: ServiceReview["drawings"][number],
  sheets: Sheet[] | undefined,
  mismatch: boolean,
) {
  if (mismatch) return;
  const matches = sheets?.filter(
    (sheet) =>
      sheet.id === ref.id &&
      sheet.group === ref.id.slice(0, 4) &&
      sheet.source_page === ref.page &&
      sheet.in_frame_group &&
      sheet.month_in_range &&
      !sheet.archived &&
      sheet.catalog_page !== null,
  );
  return matches?.length === 1 ? matches[0] : undefined;
}

// Public seller examples and the service planner share one reference vehicle.
export function referenceMismatch(profile: Profile, truck?: TruckRecord, caseMismatch = false) {
  return !!(
    caseMismatch ||
    (truck && truck.family !== "HDJ81") ||
    (truck?.model && plateCode(truck.model) !== "HDJ81V-RNPEX") ||
    (truck?.market &&
      !["JP", "JAPAN"].includes(truck.market.trim().toUpperCase())) ||
    (truck?.year && truck.year !== 1992) ||
    (truck?.engine && truck.engine.toUpperCase() !== "1HD-T") ||
    (truck?.month && truck.month !== "1992-01") ||
    (profile.month && profile.month !== "1992-01") ||
    (profile.model && profile.model !== "1") ||
    (profile.chassis && profile.chassis !== "1") ||
    profile.engine === "1" ||
    profile.market === "0" ||
    profile.transmission === "0"
  );
}

// An atlas candidate is meaningful only alongside its active truck and profile.
// Keep history read-only and let the existing position journal arbitrate claims.
export function reviewScope(
  input: ServiceInput,
  profile: Profile,
  truck?: TruckRecord,
  candidate?: string,
  sheets?: Sheet[],
  caseMismatch = false,
) {
  const mismatch = referenceMismatch(profile, truck, caseMismatch);
  const plan = planService(input);
  const positions = truck
    ? plan.selected.map((n) =>
        station(
          truck,
          holderSite(n),
          mismatch || profile.nozzle === "2" ? undefined : candidate,
        ),
      )
    : [];
  const heater =
    input.head === "heated"
      ? "0"
      : input.head === "standard"
        ? "1"
        : input.head === "unknown"
          ? undefined
          : profile.heater;
  const filterLines =
    !input.filter || input.head === "modified"
      ? []
      : circuits["Filter service"].flatMap((line) => {
          if (line.site.code === "23338" && input.transfer === "no") return [];
          if (line.site.code !== "23301A") return [line];
          return headBoxes({ heater }).map((box) => ({
            ...line,
            label:
              box === 0 ? "Heated head comparison" : "Standard head comparison",
            site: { ...line.site, box },
          }));
        });
  const groups = new Map<string, ServiceReview["slots"]>();
  for (const item of plan.slots) {
    const key = JSON.stringify([item.target, item.kind, item.title, item.rule]);
    const group = groups.get(key) ?? [];
    group.push(item);
    groups.set(key, group);
  }
  const sites: Record<string, SiteReview> = {};
  const purchases = new Map<
    string,
    {
      title: string;
      places: string[];
      ref: string;
      number?: string;
      history: { entry: TruckRecord["entries"][number]; matches?: boolean }[];
    }
  >();
  for (const slot of plan.slots) {
    const state: SiteReview = {};
    sites[siteKey(slot)] = state;
    const holder = slot.target === "injectors.holder";
    const filter = slot.target.startsWith("filter.");
    const family = siteFamily(slot);
    const pump = family === "pump";
    const stationRow =
      holder &&
      positions.find(
        (pos) => pos.site === holderSite(Number(slot.place.slice(1))),
      );
    if (stationRow && truck) {
      state.candidate = stationRow.candidate;
      state.factory = atSite(truck, stationRow.site, "factory").last?.original;
      state.installed = stationRow.installed.last?.original;
      if (
        stationRow.catalog === "Conflicting" ||
        stationRow.installed.conflict ||
        stationRow.installed.status === "Removed"
      )
        state.hold = "A3 · Reconcile holder history at " + slot.place + ".";
    }
    // A generic history entry cannot identify a cylinder, seal face or pump O-ring.
    if (
      truck &&
      (["filter.can", "filter.ring"].includes(slot.target) ||
        (slot.target === "pump.body" && slot.place === "complete pump"))
    ) {
      const evidence = comparison(truck, slot.target);
      if (evidence.ambiguous || evidence.actual?.kind === "removed")
        state.hold =
          "Review conflicting or removed hardware at " + slot.place + ".";
      state.factory = evidence.built?.part;
      state.installed = evidence.actual?.part;
    }
    // Compare the target's own history once. A package is not a position
    // assertion. No cylinder, application, stock or price is inferred from it.
    if (
      truck &&
      [
        "filter.can",
        "injectors.seat",
        "injectors.seal",
        "injectors.holder",
      ].includes(slot.target)
    ) {
      const ref = slot.refs[0];
      const [view, code] = ref.split(" · ");
      const current = sheets?.filter(
        (d) =>
          d.id === view &&
          d.group === view.slice(0, 4) &&
          d.in_frame_group &&
          d.month_in_range &&
          !d.archived &&
          d.catalog_page !== null,
      );
      if (
        !mismatch &&
        current?.length === 1 &&
        (filter || profile.nozzle !== "2") &&
        (slot.target === "injectors.seat" || slot.target === "filter.can")
      ) {
        const sheet = current[0];
        const rows = filter
          ? reviewAlternatives(sheet, code, 0, "1992-01", profile)
          : sheet.rows
              .filter((c) => c.code === code)
              .flatMap((c) => c.candidates);
        const candidates = rows.filter(
          (c) =>
            period(c, "1992-01") === "In period" &&
            c.application.includes("HDJ81") &&
            (c.application.includes("1HDT") ||
              (filter && c.application.includes("1HD#"))),
        );
        if (candidates.length === 1)
          state.candidate = candidates[0].part_number;
        else if (candidates.length)
          state.hold =
            "Resolve competing catalog applications before selecting a replacement.";
      }
      const existing = purchases.get(slot.target);
      if (existing) existing.places.push(slot.place);
      else {
        const number = state.candidate;
        const history = truck.entries
          .filter(
            (e) =>
              e.date &&
              e.part &&
              e.targets.length === 1 &&
              e.targets[0] === slot.target &&
              ["ordered", "canceled", "shipped", "delivered"].includes(e.kind),
          )
          .map((entry) => ({
            entry,
            matches: number
              ? normalizePart(entry.part!) === normalizePart(number)
              : undefined,
          }));
        if (history.length)
          purchases.set(slot.target, {
            title: slot.title,
            places: [slot.place],
            ref,
            number,
            history,
          });
      }
    }
    const check = filter
      ? "A4"
      : pump
        ? "A2"
        : family === "intake" || family === "charge"
          ? "B4"
          : "A3";
    const stationEvidence =
      truck &&
      slot.target.startsWith("injectors.") &&
      /^C[1-6]$/.test(slot.place)
        ? atSite(truck, holderSite(Number(slot.place.slice(1))))
        : undefined;
    if (stationEvidence?.conflict || stationEvidence?.status === "Removed")
      state.hold = "A3 · Reconcile holder history at " + slot.place + ".";
    const inspection = truck && atSite(truck, check, "inspection");
    state.revision = JSON.stringify([
      inspection?.active.map((a) => [a.id, a.date, a.decision, a.normalized]),
      stationEvidence?.active.map((a) => [
        a.id,
        a.date,
        a.decision,
        a.normalized,
      ]),
      family === "holder"
        ? [profile.nozzle, candidate]
        : pump
          ? profile.acsd
          : undefined,
    ]);
    if (inspection?.progress === "conflicting")
      state.hold = check + " · Resolve the inspection conflict.";
    if (filter && heater && profile.heater && profile.heater !== heater)
      state.hold = "A4 · Resolve the heater mismatch.";
    if (
      pump &&
      profile.acsd &&
      profile.acsd !== (input.acsd === "yes" ? "0" : "1")
    )
      state.hold = "A2 · Check the actual cold start configuration.";
    if (family === "holder" && profile.nozzle === "2")
      state.hold = "A3 · Confirm the nozzle revision.";
  }
  return {
    plan,
    mismatch,
    positions,
    filterLines,
    purchases: [...purchases.values()],
    sourcing: { sites, mismatch, vehicle: truck?.id ?? "comparison" },
    groups: [...groups.values()],
  };
}
