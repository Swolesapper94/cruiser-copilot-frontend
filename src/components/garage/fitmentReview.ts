import type { Edition, Call } from "./catalogReview";
import {
  plateCode,
  referenceProfile,
  type TruckRecord,
} from "../records/record";
import { normalizePart } from "../records/locations";
import { atSite } from "../records/positionHistory";
import { injectorCandidates } from "../explorer/catalogue";
import type { Profile } from "../explorer/fuelBook";
export function baseline(pack: Edition, t: TruckRecord, p: Profile = {}) {
  const v = pack.vehicle;
  const rows = [
    ["Model", t.model, v.model_code, plateCode(t.model)],
    ["Build month", t.month, v.production_month, t.month],
    [
      "Market",
      t.market,
      v.market,
      t.market
        ?.trim()
        .toUpperCase()
        .replace(/^JAPAN$/, "JP"),
    ],
    ["Engine", t.engine, v.engine, t.engine?.toUpperCase()],
    ["Transmission", undefined, v.transmission, undefined],
    ["Paint", undefined, v.paint_code, undefined],
  ].map(([label, raw, expected, normalized]) => ({
    label,
    raw,
    expected,
    normalized,
    conflict: !!raw && normalized !== expected,
  }));
  const factory = referenceProfile({
    ...t,
    model: v.model_code,
    month: v.production_month,
    engine: v.engine,
  });
  const mismatch =
    rows.some((r) => r.conflict) ||
    !v.model_code.startsWith(t.family) ||
    (t.year != null && t.year !== Number(v.production_month.slice(0, 4)));
  const filter = !!(
    (p.model && p.model !== factory.model) ||
    (p.month && p.month !== v.production_month) ||
    p.market === "0" ||
    p.engine === "1" ||
    p.transmission === "0" ||
    (p.chassis && p.chassis !== factory.chassis)
  );
  const eligible =
    !mismatch && !filter && p.nozzle !== "2" && v.market === "JP";
  // A selector identifies a revision. The owner's edition must independently
  // include it in the right view, model, engine and period.
  const selected = eligible ? injectorCandidates(factory)?.holder : undefined;
  const candidates =
    pack.views["2201-0002"]?.find((r) => r.code === "23600")?.candidates ?? [];
  const matches = candidates.filter(
    (r) =>
      r.part_number === selected &&
      r.application.includes("1HDT") &&
      r.application.includes("HDJ81") &&
      ["Boundary", "In period"].includes(period(r, v.production_month)),
  );
  const holder = matches.length === 1 ? selected : undefined;
  return {
    rows,
    mismatch,
    filter,
    eligible,
    factory,
    holder,
  };
}
// End and start months on a printed period can overlap. Only the separately
// checked holder selector resolves a boundary. Never propagate it to children.
export function period(row: Call["candidates"][number], month?: string) {
  const m = /^(\d{2})\.(\d{4})\s*-\s*(?:(\d{2})\.(\d{4}))?$/.exec(
    row.period.trim(),
  );
  if (!m || !month || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return "Unknown";
  const lo = m[2] + "-" + m[1],
    hi = m[4] ? m[4] + "-" + m[3] : "";
  if (month < lo || (hi && month > hi)) return "Excluded";
  return month === lo || month === hi ? "Boundary" : "In period";
}
export function mountReview(
  call: Call,
  side: "Left" | "Right",
  month?: string,
  lift = false,
  conflict = false,
  truck?: TruckRecord,
) {
  const rows = call.candidates.filter(
    (r) =>
      !r.application.includes(side === "Right" ? "左側" : "右側") &&
      r.application.includes("HDJ81") &&
      period(r, month) !== "Excluded",
  );
  const numbers = [...new Set(rows.map((r) => r.part_number))];
  const site = "mounts.two" + side;
  const installed = truck && atSite(truck, site);
  const factory = truck && atSite(truck, site, "factory");
  const applicable = new Set(numbers.map(normalizePart));
  // Only a complete, date-resolved comparison can establish a discrepancy.
  // A matching installation must never choose a factory row at a changeover.
  const comparable = !conflict && applicable.size > 0 &&
    rows.every((r) => period(r, month) !== "Unknown");
  const factoryConflict = !!factory && (factory.conflict ||
    (comparable && factory.claims.some((a) => !applicable.has(a.normalized))));
  const discrepancy = comparable && installed?.status === "Verified" &&
    !!installed.last && !applicable.has(installed.last.normalized);
  const blocked = conflict || factoryConflict || !!installed?.conflict;
  const reason = blocked
    ? "Conflicting evidence"
    : lift
      ? "Body lift or changed stack"
      : !month || rows.some((r) => period(r, month) === "Unknown")
        ? "Month or period missing"
        : numbers.length > 1
          ? "Overlapping periods · frame break needed"
          : numbers.length === 0
            ? "No matching row"
            : "Candidate only · inspect this side";
  return {
    rows,
    numbers,
    factoryConflict,
    discrepancy,
    candidate:
      !lift &&
      !blocked &&
      numbers.length === 1 &&
      rows.every((r) => period(r, month) !== "Unknown")
        ? numbers[0]
        : undefined,
    reason,
  };
}
