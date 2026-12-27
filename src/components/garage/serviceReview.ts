import { planService, type ServiceInput, type ServiceReview } from "../explorer/servicePlan";
import { plateCode, type TruckRecord } from "../records/record";
import type { Profile } from "../explorer/fuelBook";
import { circuits } from "./fuelSites";
import { holderSite } from "../records/positionHistory";
import { station } from "./holderJob";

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
  const filterLines = !input.filter || input.head === "modified" ? [] :
    circuits["Filter service"].filter(({site}) => site.code !== "23338" || input.transfer !== "no");
  const groups = new Map<string, ServiceReview["slots"]>();
  for (const item of plan.slots) {
    const key = JSON.stringify([item.target, item.kind, item.title, item.rule]);
    const group = groups.get(key) ?? [];
    group.push(item);
    groups.set(key, group);
  }
  return {plan, mismatch, positions, filterLines, groups:[...groups.values()]};
}
