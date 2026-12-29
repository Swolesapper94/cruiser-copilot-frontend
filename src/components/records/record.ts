import {
  eventSite,
  reviewFacts,
  validEvent,
  validReviews,
} from "../explorer/recalls";
import { validJournal, locationAssertion } from "./locations";
import { benchReading, validBench } from "./benchReading";
import { z } from "zod";
import type { Vehicle } from "../../types";
import graph from "../explorer/vehicle.json";
import { destination } from "../explorer/graph";
import { type Profile } from "../explorer/fuelBook";
import fuel from "../explorer/fuel.json";

export const { families, relations, reference } = graph.recordModel;
export const version = "cruiser.record.1" as const;
export type Relation = keyof typeof relations;
type Family = NonNullable<Vehicle["frameFamily"]>;

// Retain the verbatim plate text in the record. For catalogue comparisons
// accept a separate type prefix before the frame family, e.g. U-HDJ81V.
export function plateCode(value?: string) {
  const raw = value?.trim().toUpperCase();
  const code = raw?.replace(/^[A-Z0-9]{1,4}-/, "");
  return families.some((f) => code?.startsWith(f.prefix)) ? code : raw;
}
const nonempty = (limit: number) => z.string().trim().min(1).max(limit);
const key = z.string().regex(/^[a-zA-Z0-9_-]{1,80}$/);
const date = z.iso.date();
export function today() {
  const now = new Date();
  return new Date(now.valueOf() - now.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}
const evidenceLink = z.strictObject({
  label: nonempty(70),
  url: z
    .url({ protocol: /^https$/, hostname: /^(mail|drive|docs)\.google\.com$/ })
    .max(600),
});
export function verification(kind: Relation) {
  return kind === "factory" || kind === "fitted" || kind === "removed";
}
export const eventSchema = z
  .strictObject({
    id: key,
    kind: z.enum(Object.keys(relations) as [Relation, ...Relation[]]),
    targets: z
      .array(z.string().refine((t) => Object.hasOwn(graph.links, t)))
      .max(16),
    title: nonempty(150),
    note: nonempty(1000).optional(),
    source: nonempty(180),
    links: z.array(evidenceLink).max(6).optional(),
    site: eventSite.optional(),
    recall: reviewFacts.optional(),
    reading: benchReading.optional(),
    part: nonempty(80).optional(),
    setup: nonempty(140).optional(),
    date: date.optional(),
    odometer: z
      .strictObject({
        value: z.number().nonnegative().max(9999999),
        unit: z.enum(["km", "mi"]),
      })
      .optional(),
  })
  .refine(validEvent)
  .refine((e) => validBench(e) && (!e.reading || e.date! <= today()))
  .refine((e) => new Set(e.targets).size === e.targets.length)
  .refine((e) => !e.setup || e.kind === "factory" || e.kind === "fitted")
  .refine((e) => !verification(e.kind) || !e.date || e.date <= today())
  .refine(
    (e) =>
      !verification(e.kind) || (e.targets.length === 1 && !!e.part && !!e.date),
    "Verification needs a date, one target and a part or code.",
  );
const originalTruck = z.strictObject({
  version: z.literal(version),
  id: key,
  name: nonempty(72),
  family: z.enum(families.map((f) => f.prefix) as [Family, ...Family[]]),
  model: nonempty(40).optional(),
  month: z
    .string()
    .regex(/^(19|20)\d\d-(0[1-9]|1[0-2])$/)
    .optional(),
  market: nonempty(40).optional(),
  engine: nonempty(32).optional(),
  year: z.number().int().min(1950).max(2100).optional(),
  entries: z.array(eventSchema).max(2000),
});
const locatedTruck = originalTruck.extend({
  version: z.literal("cruiser.record.2"),
  positions: z.array(locationAssertion).max(2000),
});
export const recordSchema = z
  .discriminatedUnion("version", [originalTruck, locatedTruck])
  .refine(validJournal)
  .refine(validReviews)
  .refine(
    (r) =>
      families.some(
        (f) =>
          f.prefix === r.family &&
          (!r.model || plateCode(r.model)?.startsWith(f.prefix)),
      ),
    "Check the model code against the frame family.",
  );
export type RecordEntry = z.infer<typeof eventSchema>;
export type TruckRecord = z.infer<typeof recordSchema>;

export function byDate(a: RecordEntry, b: RecordEntry) {
  return (b.date ?? "").localeCompare(a.date ?? "");
}
export function within(e: RecordEntry, target: string) {
  return (
    !target || e.targets.some((t) => t === target || t.startsWith(target + "."))
  );
}
export function searchable(e: RecordEntry) {
  return [
    e.title,
    e.reading?.plan,
    e.reading?.conditions,
    e.note,
    e.part,
    e.setup,
    e.source,
    e.date,
    relations[e.kind],
    e.site,
    e.recall?.issuer,
    e.recall?.campaign,
    ...e.targets.map((t) => destination(t).name),
  ]
    .join(" ")
    .toLowerCase();
}
// Only explicit evidence at the exact node can assert fitment. Parent groups,
// order status and manual comparisons never cascade to child components.
export function comparison(record: TruckRecord, target: string) {
  const direct = record.entries.filter(
    (e) => e.targets[0] === target && verification(e.kind),
  );
  const factory = direct.filter((e) => e.kind === "factory").sort(byDate);
  const fitted = direct.filter((e) => e.kind !== "factory").sort(byDate);
  const last = fitted[0];
  const sameDay = fitted.filter((e) => e.date === last.date);
  const conflict = (rows: RecordEntry[]) =>
    new Set(rows.map((e) => e.kind + ":" + e.part?.toUpperCase())).size > 1 ||
    new Set(rows.map((e) => e.setup).filter(Boolean)).size > 1;
  const ambiguous = conflict(factory) || conflict(sameDay);
  const built = conflict(factory)
    ? undefined
    : (factory.find((e) => e.setup) ?? factory[0]);
  const actual = conflict(sameDay)
    ? undefined
    : (sameDay.find((e) => e.setup) ?? last);
  const status = ambiguous
    ? "Conflicting evidence"
    : actual?.kind === "removed"
      ? "Removal recorded"
      : !actual
        ? "Fitment unverified"
        : !built
          ? "Build unknown"
          : actual.part!.toUpperCase() === built.part!.toUpperCase()
            ? "Same identifier"
            : "Different identifiers";
  return { built, actual, status, ambiguous };
}

// This is a view filter on the reference library, never case identification.
export function referenceProfile(r?: TruckRecord): Profile {
  if (!r) return {};
  const plate = plateCode(r.model);
  const model = fuel.options.model.findIndex((code) => code === plate);
  const chassis = fuel.options.chassis.findIndex(
    (code) => code === r.family || code === plate?.split("-")[0],
  );
  return {
    ...(r.engine
      ? { engine: r.engine.toUpperCase() === reference.engine ? "0" : "1" }
      : {}),
    ...(r.month ? { month: r.month } : {}),
    ...(chassis >= 0 ? { chassis: String(chassis) } : {}),
    ...(model >= 0 ? { model: String(model) } : {}),
  };
}
export function downloadRecord(r: TruckRecord) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(r, null, 2)], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = r.family + "-" + r.id + ".cruiser.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
