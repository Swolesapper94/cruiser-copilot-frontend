import { recordSchema, type TruckRecord } from "./record";
import type { Assertion } from "./locations";

export const positions = (t: TruckRecord) =>
  t.version === "cruiser.record.2" ? t.positions : [];
export function withAssertion(truck: TruckRecord, a: Assertion) {
  return recordSchema.parse({
    ...truck,
    version: "cruiser.record.2",
    positions: [...positions(truck), a],
  });
}
// A rollback always returns the independent journal along with v1.
export function separateJournal(t: TruckRecord) {
  const extended = t.entries.filter((e) => e.recall || e.site);
  const entries = t.entries.filter((e) => !e.recall && !e.site);
  if (t.version === "cruiser.record.1")
    return { legacy: { ...t, entries }, journal: [], extended };
  const { positions: journal, ...r } = t;
  return {
    legacy: recordSchema.parse({ ...r, entries, version: "cruiser.record.1" }),
    journal,
    extended,
  };
}
export function atSite(
  truck: TruckRecord,
  site: string,
  scope: Assertion["scope"] = "installed",
) {
  const history = positions(truck)
    .filter((e) => e.site === site && e.scope === scope)
    .reverse()
    .sort((a, b) => b.date.localeCompare(a.date));
  const superseded = new Set(history.flatMap((e) => e.supersedes));
  const active = history.filter((e) => !superseded.has(e.id));
  const latest = active.filter((e) => e.date === active[0]?.date);
  const progress =
    scope === "inspection"
      ? new Set(latest.map((e) => e.decision)).size > 1
        ? "conflicting"
        : (latest[0]?.decision ?? "open")
      : undefined;
  const direct = active.filter((e) =>
    ["verified", "removed", "conflicting"].includes(e.decision),
  );
  const current = direct.filter(
    (e) => scope === "factory" || e.date === direct[0]?.date,
  );
  // A newer report does not erase a different factory claim. Reports can
  // dispute an identity but cannot verify it. A photograph alone is not a claim.
  const claims =
    scope === "factory"
      ? active.filter(
          (e) => e.decision === "reported" || e.decision === "verified",
        )
      : [];
  const conflict =
    new Set(claims.map((e) => e.normalized)).size > 1 ||
    current.some((e) => e.decision === "conflicting") ||
    new Set(current.map((e) => e.decision + e.normalized)).size > 1;
  const last = conflict ? undefined : current[0];
  return {
    history,
    progress,
    active,
    claims,
    conflict,
    last,
    status: conflict
      ? "Conflicting"
      : last?.decision === "removed"
        ? "Removed"
        : last
          ? "Verified"
          : "Unknown",
  };
}
export const holderSite = (n: number) => "injectors.holder@" + n;
