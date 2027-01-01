import { destination } from "./graph";
import { stock, type Build, type Slot } from "./buildChoices";
import {
  empty,
  emptyCosts,
  label,
  linesFor,
  decimal,
  modify,
  review,
  type ShopDraft,
} from "./shopDraft";
import {
  findProduct,
  keyOf,
  products,
  reference,
  type Line,
} from "./shopQuote";
import { requestOptions } from "./serviceRequest";
import { minor } from "./sourcing";

export const bearing = "rearFull.leftInner";
export const filter = "filter.can";
export const bumper = products[0];

// Resolve each Work location once. Free-text inspection notes and the proposed
// service both survive a collision, without duplicating a quote line.
export function projectFor(draft: ShopDraft, jobs: string) {
  const proposed = requestOptions(jobs);
  const repairs = draft.repairs.map((item) => {
    const work = proposed.find((l) => l.target === item.target);
    if (!work || work.symptom === item.symptom) return item;
    return {
      ...item,
      symptom: [item.symptom, work.symptom].filter(Boolean).join(" · "),
      equipment: item.equipment || work.equipment,
    };
  });
  for (const item of proposed)
    if (!repairs.some((r) => r.target === item.target)) repairs.push(item);
  const projected = { ...draft, repairs };
  const lines = linesFor(projected).sort(
    (a, b) => Number(a.kind === "build") - Number(b.kind === "build"),
  );
  // Only send public reference prices. Never reuse a shop worksheet, private
  // pricing, photos, contacts, or the owner's delivery address for this path.
  const share = review({
    ...empty,
    truck: { ...draft.truck, modified: "" },
    repairs,
    build: { choices: draft.build.choices, prices: {} },
    picks: draft.picks,
    costs: emptyCosts,
  });
  return { lines, proposed, share };
}

export function title(l: Line) {
  if (l.kind === "build") return findProduct(l.product)?.name ?? label(l);
  if (l.symptom.includes("Proposed work: "))
    return l.symptom.split("Proposed work: ").at(-1)!.split(". Please")[0];
  if (l.target === bearing) return "Inspect left rear bearing";
  return "Inspect " + destination(l.target).name;
}
export function partsPrice(l: Line) {
  return l.kind === "build" ? reference(findProduct(l.product)) : null;
}
export function sampleProject() {
  const sample = modify(empty, "front", bumper.variant, bumper);
  return projectFor(
    {
      ...sample,
      repairs: [
        {
          target: bearing,
          symptom: "Grinding noise from the left rear wheel when turning left.",
          equipment: "",
        },
      ],
    },
    "filter",
  ).lines;
}

export type ServiceLine = {
  line: Line;
  parts: string;
  labor: string;
  reason: string;
};
export function quoteLine(line: Line, example = false): ServiceLine {
  const id = keyOf(line);
  const sample = example && (id === bearing || id === filter || id === "front");
  return {
    line,
    parts: sample
      ? id === bearing
        ? "0.00"
        : id === filter
          ? "45.00"
          : "1499.95"
      : decimal(partsPrice(line)),
    labor: sample
      ? id === bearing
        ? "125.00"
        : id === filter
          ? "85.00"
          : "375.00"
      : "",
    reason:
      line.kind === "build"
        ? (findProduct(line.product)?.check ??
          "Confirm fit and installation before ordering.")
        : line.target === filter && line.symptom.includes("Proposed work: ")
          ? "Replace the filter element and upper seal after checking the installed filter head."
          : line.symptom.includes("Proposed work: ")
            ? line.equipment
            : "Investigate the concern. Any replacement requires a separate decision.",
  };
}

export function price(value: string) {
  if (!/^\d{1,6}(\.\d{1,2})?$/.test(value.trim())) return null;
  return minor(value, "USD");
}
export function linePrice(row: ServiceLine) {
  const parts = price(row.parts),
    labor = price(row.labor);
  return parts === null || labor === null ? null : parts + labor;
}
export function subtotal(rows: ServiceLine[]) {
  let sum = 0;
  for (const row of rows) {
    const amount = linePrice(row);
    if (amount === null) return null;
    sum += amount;
  }
  return sum;
}
export function equipment(lines: Line[]): Build {
  const build = { ...stock };
  for (const line of lines)
    if (line.kind === "build") build[line.slot as Slot] = line.option;
  return build;
}
