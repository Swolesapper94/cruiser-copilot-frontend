import { planService, type ServiceInput, type ServiceReview } from "../explorer/servicePlan";
import { plateCode, type TruckRecord } from "../records/record";
import type { Profile } from "../explorer/fuelBook";
import { circuits, headBoxes } from "./fuelSites";
import { holderSite } from "../records/positionHistory";
import { station } from "./holderJob";
import type { Sheet } from "./catalogReview";

// Printed source pages and the filtered January page numbers are different.
// An original-illustration reference can only open its corresponding view.
export function serviceSheet(
  ref: ServiceReview["drawings"][number],
  sheets: Sheet[] | undefined,
  mismatch: boolean,
) {
  if (mismatch) return;
  const matches = sheets?.filter((sheet) =>
    sheet.id === ref.id && sheet.group === ref.id.slice(0,4) &&
    sheet.source_page === ref.page && sheet.in_frame_group && sheet.month_in_range &&
    !sheet.archived && sheet.catalog_page !== null
  );
  return matches?.length === 1 ? matches[0] : undefined;
}

// An atlas candidate is meaningful only alongside its active truck and profile.
// Keep history read-only and let the existing position journal arbitrate claims.
export function reviewScope(input: ServiceInput, profile: Profile, truck?: TruckRecord, candidate?: string) {
  const mismatch = !!(
    (truck && truck.family !== "HDJ81") ||
    (truck?.model && plateCode(truck.model) !== "HDJ81V-RNPEX") ||
    (truck?.market && !["JP", "JAPAN"].includes(truck.market.trim().toUpperCase())) ||
    (truck?.year && truck.year !== 1992) ||
    (truck?.engine && truck.engine.toUpperCase() !== "1HD-T") ||
    (truck?.month && truck.month !== "1992-01") ||
    (profile.month && profile.month !== "1992-01") ||
    (profile.model && profile.model !== "1") ||
    (profile.chassis && profile.chassis !== "1") ||
    profile.engine === "1" || profile.market === "0" || profile.transmission === "0"
  );
  const plan = planService(input);
  const positions = truck ? plan.selected.map((n) =>
    station(truck, holderSite(n), mismatch || profile.nozzle === "2" ? undefined : candidate)
  ) : [];
  const heater = input.head === "heated" ? "0" : input.head === "standard" ? "1" :
    input.head === "unknown" ? undefined : profile.heater;
  const filterLines = !input.filter || input.head === "modified" ? [] :
    circuits["Filter service"].flatMap((line) => {
      if (line.site.code === "23338" && input.transfer === "no") return [];
      if (line.site.code !== "23301A") return [line];
      return headBoxes({heater}).map((box) => ({
        ...line,
        label: box === 0 ? "Heated head comparison" : "Standard head comparison",
        site: {...line.site, box},
      }));
    });
  const groups = new Map<string, ServiceReview["slots"]>();
  for (const item of plan.slots) {
    const key = JSON.stringify([item.target, item.kind, item.title, item.rule]);
    const group = groups.get(key) ?? [];
    group.push(item);
    groups.set(key, group);
  }
  return {plan, mismatch, positions, filterLines, groups:[...groups.values()]};
}
