import { expect, test } from "@playwright/test";
import {
  empty,
  addRepair,
  modify,
} from "../../src/components/explorer/shopDraft";
import {
  projectFor,
  sampleProject,
  quoteLine,
  subtotal,
  price,
  bumper,
  filter,
} from "../../src/components/explorer/visit";

test("draft and real work merge on their public target, never on price or private notes", () => {
  const d = addRepair(modify(empty, "front", 2, bumper), filter);
  const next = {
    ...d,
    costs: { ...d.costs, rate: "201.05", fees: "123.45" },
    zip: "11111",
    truck: { ...d.truck, modified: "private change" },
    repairs: [{ ...d.repairs[0], symptom: "Noise" }],
  };
  const { lines, share } = projectFor(next, "filter,filter");
  expect(lines).toHaveLength(2);
  expect(share.request).toBeDefined();
  const serialized = JSON.stringify(share.request);
  expect(serialized).toContain("Noise");
  expect(serialized).toContain("Proposed work: Fuel filter service");
  expect(serialized).not.toMatch(/20105|12345|11111|private change/);
  expect(next.repairs[0].symptom).toBe("Noise");
});
test("selected line amounts are exact and missing values never count as zero", () => {
  const rows = sampleProject().map((line) => quoteLine(line, true));
  expect(subtotal(rows)).toBe(212995);
  expect(subtotal(rows.filter((r) => r.line.kind !== "build"))).toBe(25500);
  expect(subtotal([{ ...rows[0], parts: "" }])).toBeNull();
  expect(price("0")).toBe(0);
  for (const s of ["1.005", "-1", "1e5", "500000000", ".."])
    expect(price(s)).toBeNull();
});
