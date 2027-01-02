import { referenceSchema, baseReference } from "../lib/jess/reference";
import { z } from "zod";
import { buildSites, type Slot } from "../components/explorer/buildChoices";
import { systems, destination } from "../components/explorer/graph";
import {
  findProduct,
  products,
  reference,
  type Line,
} from "../components/explorer/shopQuote";
import { bodyKeys, defaultBody } from "../components/explorer/dimensions";

export const actions = [
  "Inspect",
  "Service",
  "Repair",
  "Replace",
  "Upgrade",
] as const;
export const priorities = ["Requested", "Optional", "Recommended"] as const;
export const keys = new Set(
  Object.entries(systems).flatMap(([k, v]) => [
    k,
    ...v.parts.map((p) => k + "." + p.id),
  ]),
);
const text = (len: number) => z.string().trim().max(len);
const target = z
  .string()
  .max(110)
  .refine((k) => keys.has(k));
const choice = z.strictObject({
  slot: z.enum(Object.keys(buildSites) as [Slot, ...Slot[]]),
  option: z.number().int().min(1).max(30),
  product: text(48).optional(),
});
const item = z
  .strictObject({
    key: target,
    action: z.enum(actions),
    note: text(480),
    priority: z.enum(priorities),
    build: choice.optional(),
  })
  .refine((i) => {
    if (!i.build) return true;
    const { slot, option, product } = i.build,
      p = findProduct(product);
    return (
      i.action === "Upgrade" &&
      !!buildSites[slot].options[option] &&
      buildSites[slot].targets.includes(i.key) &&
      (!product || (p?.slot === slot && p.variant === option))
    );
  });
export type Item = z.infer<typeof item>;
const unique = (items: Item[]) =>
  new Set(items.map(identity)).size === items.length;
export const requestSchema = z.strictObject({
  reference: referenceSchema.optional(),
  label: text(60).min(1),
  vehicle: text(100).min(1),
  body: z.enum(bodyKeys),
  items: z.array(item).min(1).max(32).refine(unique),
  notes: text(600),
  airbags: z.enum(["unknown", "yes", "no"]).default("unknown"),
});
export type Wish = z.infer<typeof requestSchema>;
export const blankWish = (): Wish => ({
  label: "My Land Cruiser",
  vehicle: "1992 Land Cruiser HDJ81 · 1HD-T automatic",
  body: defaultBody,
  items: [],
  notes: "",
  airbags: "unknown",
});
// A free-text vehicle label is never evidence of installed equipment.
export function wishReference(wish: Wish) {
  return (
    wish.reference ??
    (wish.body === defaultBody && wish.vehicle === blankWish().vehicle
      ? baseReference
      : { pack: baseReference.pack, profile: "" })
  );
}
export function identity(i: Item) {
  return i.build ? "build." + i.build.slot : i.key + "." + i.action;
}
export function nameOf(i: Item) {
  if (i.build) {
    const p = findProduct(i.build.product);
    const site = buildSites[i.build.slot];
    return p
      ? p.brand + " " + p.name
      : site.label + " · " + site.options[i.build.option];
  }
  const labels: Record<string, string> = {
    "filter.can": "Fuel filter",
    "rearFull.leftInner": "Left rear inner bearing",
    "grille.bumper": "Front bumper",
  };
  return labels[i.key] || destination(i.key).name;
}
export const titleOf = (i: Item) => i.action + " · " + nameOf(i);
export function fromLine(l: Line): Item {
  if (l.kind === "build")
    return {
      key: buildSites[l.slot as Slot].targets[0],
      action: "Upgrade",
      priority: "Optional",
      note: "",
      build: { slot: l.slot as Slot, option: l.option, product: l.product },
    };
  const service = l.symptom.includes("Proposed work:");
  return {
    key: l.target,
    action: service
      ? l.target === "filter.can"
        ? "Replace"
        : "Service"
      : "Inspect",
    priority: "Requested",
    note: [l.symptom, l.equipment].filter(Boolean).join(" ").slice(0, 480),
  };
}
export function toLine(i: Item): Line {
  return i.build
    ? { kind: "build", ...i.build }
    : { kind: "inspection", target: i.key, symptom: i.note, equipment: "" };
}
export const catalogItem = (key: string, action: Item["action"]): Item => {
  const p =
    action === "Upgrade"
      ? products.find((p) => buildSites[p.slot].targets[0] === key)
      : undefined;
  return {
    key,
    action,
    priority: action === "Upgrade" ? "Optional" : "Requested",
    note: "",
    ...(p ? { build: { slot: p.slot, option: p.variant, product: p.id } } : {}),
  };
};
export function example(): Wish {
  return {
    ...blankWish(),
    label: "Alex Rivera",
    airbags: "no",
    items: [
      {
        ...catalogItem("rearFull.leftInner", "Inspect"),
        note: "Left rear wheel noise when turning left.",
      },
      catalogItem("filter.can", "Replace"),
      catalogItem("grille.bumper", "Upgrade"),
    ],
  };
}
const money = z.number().int().min(0).max(9999999);
export const picture = z
  .string()
  .max(105000)
  .regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/);
const rowSchema = z.strictObject({
  item,
  qty: z.number().int().min(1).max(100),
  unit: money.nullable(),
  labor: money.nullable(),
  hours: z.number().int().min(0).max(100000).nullable(),
  rate: money,
  info: text(600),
  internal: text(600),
  photo: picture.optional(),
  sharePhoto: z.boolean(),
});
export const draftSchema = z.strictObject({
  rows: z
    .array(rowSchema)
    .min(1)
    .max(32)
    .refine((rows) => unique(rows.map((r) => r.item))),
  tax: z.number().int().min(0).max(10000),
  taxLabor: z.boolean(),
  rate: money,
});
export type Draft = z.infer<typeof draftSchema>;
export type Row = Draft["rows"][number];
export type PublicRow = Omit<Row, "internal" | "rate" | "hours" | "sharePhoto">;
export function suggested(i: Item, rate = 12500): Row {
  const p = findProduct(i.build?.product);
  const inspection = i.action === "Inspect",
    filter =
      i.key === "filter.can" &&
      (i.action === "Replace" || i.action === "Service");
  const hours = filter
    ? 68
    : i.key === "rearFull.leftInner" && inspection
      ? 100
      : p?.id === "arb-3411050"
        ? 300
        : p?.id === "safari-ss82r"
          ? 200
          : null;
  return {
    item: i,
    qty: 1,
    rate,
    hours,
    unit: inspection ? 0 : filter ? 4500 : reference(p),
    labor: hours === null ? null : Math.round((hours * rate) / 100),
    info: inspection
      ? "Inspection only. Any repair or replacement needs a separate decision."
      : filter
        ? "Replace the filter element and upper seal after confirming the installed filter head."
        : p?.check || titleOf(i),
    internal: "",
    sharePhoto: false,
  };
}
export const newDraft = (wish: Wish, rate = 12500): Draft => ({
  rate,
  tax: 825,
  taxLabor: false,
  rows: wish.items.map((i) => suggested(i, rate)),
});
export type Basis = { tax: number; taxLabor: boolean };
export function amount(row: PublicRow, b: Basis) {
  const part = (row.unit ?? 0) * row.qty,
    labor = row.labor ?? 0,
    tax = Math.round(((part + (b.taxLabor ? labor : 0)) * b.tax) / 10000);
  return {
    part,
    labor,
    tax,
    total: part + labor + tax,
    pending: row.unit === null || row.labor === null,
  };
}
export function totals(rows: PublicRow[], b: Basis) {
  const sum = { part: 0, labor: 0, tax: 0, total: 0, pending: false };
  for (const r of rows) {
    const n = amount(r, b);
    sum.part += n.part;
    sum.labor += n.labor;
    sum.tax += n.tax;
    sum.total += n.total;
    sum.pending ||= n.pending;
  }
  return sum;
}
export const usd = (amount: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
    amount / 100,
  );
export function projectRow(r: Row): PublicRow {
  const { item, qty, unit, labor, info } = r;
  return {
    item,
    qty,
    unit,
    labor,
    info,
    ...(r.sharePhoto && r.photo ? { photo: r.photo } : {}),
  };
}
export type Revision = Basis & {
  number: number;
  issued: string;
  viewed?: string;
  rows: PublicRow[];
  decision?: { selected: number[]; at: string; total: number };
};
export type Message = {
  from: "Shop" | "Customer";
  text: string;
  about: string;
  at: string;
  revision: number;
};
export type PublicVisit = {
  id: string;
  wish: Wish;
  at: string;
  quotes: Revision[];
  revising?: boolean;
  messages: Message[];
  started?: string;
  closed?: string;
  summary?: string;
  done: number[];
};
export type Visit = PublicVisit & {
  origin?: "counter" | "owner";
  access: string;
  draft: Draft;
  version: number;
  dirty: boolean;
};
export type Workspace = { intake: string; visits: Visit[] };
export const latest = (v: PublicVisit) => v.quotes.at(-1);
export function stage(v: PublicVisit) {
  const q = latest(v);
  if (q && (v.revising || ("dirty" in v && v.dirty))) return "Shop is revising";
  return v.closed
    ? "Closed"
    : v.started
      ? "In progress"
      : q?.decision
        ? q.decision.selected.length
          ? "Selections received"
          : "All deferred"
        : q?.viewed
          ? "Viewed"
          : q
            ? "Awaiting customer"
            : "Request received";
}
// Older visits predate origin tracking. Keep unquoted requests discoverable.
export function needsReply(v: PublicVisit) {
  return !v.closed && v.messages.at(-1)?.from === "Customer";
}
export function inInbox(v: Visit) {
  return (
    !v.closed &&
    (v.origin === "owner" ||
      v.messages.length > 0 ||
      (!v.origin && !v.quotes.length))
  );
}
export function lineStage(v: PublicVisit, index: number) {
  const q = latest(v);
  if (!q?.decision) return q?.rows[index]?.item.priority ?? "Requested";
  if (!q.decision.selected.includes(index)) return "Deferred";
  return v.done.includes(index)
    ? "Completed"
    : v.started
      ? "In progress"
      : "Selected";
}
export const demo = "Goode’s Offroad";
