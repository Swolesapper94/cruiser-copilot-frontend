import assert from "node:assert/strict";
import { Box3 } from "three";
import type { PumpFact } from "../src/types/pump";
import type { VisualRoute, WorkshopAction } from "../src/types";
import { makePump } from "../src/components/explorer/pumpModel";
import {
  routes,
  optionsFor,
  timeline,
  illustratedProfile,
} from "../src/components/explorer/motion";
import { neighbourhood } from "../src/components/explorer/network";
import { linkedEquipment } from "../src/components/explorer/fuelBook";
import { detailBuilders, makeTruck } from "../src/components/explorer/model";
import {
  connections,
  destination,
  partDetail,
} from "../src/components/explorer/graph";
import { flowGeometry } from "../src/components/explorer/flowPainter";
import {
  cylinders,
  order,
  fillEnd,
  interval,
  segments,
  pipeKey,
  referenceOrder,
  fuelEvidence,
  pulseAt,
  flowPins,
} from "../src/components/explorer/flowState";

const truck = makeTruck(false);
const { feed, steel, nozzles } = flowGeometry();
const evidence = fuelEvidence();
for (const s of segments) {
  for (const key of [s.target, ...s.related, ...s.parts]) {
    const d = destination(key);
    assert(partDetail(d.assembly, d.id), key);
  }
}
for (let i = 1; i < feed.length; i++)
  assert(feed[i - 1].at(-1)!.distanceTo(feed[i][0]) < 1e-6);
for (const n of cylinders) {
  const i = n - 1,
    pipe = pipeKey(n);
  const mesh = truck
    .get("pipes")!
    .tracks.find((t) => t.mesh.name === "line" + n)!.mesh;
  const holder = truck
    .get("injectors")!
    .tracks.find((t) => t.mesh.userData.cylinder === n)!.mesh;
  const limits = new Box3().setFromObject(mesh).expandByScalar(0.003);
  assert.equal(holder.name, "holder");
  assert(steel[i][0].equals(feed.at(-1)!.at(-1)!));
  assert(
    steel[i].slice(1).every((p) => limits.containsPoint(p)),
    pipe,
  );
  assert(steel[i].at(-1)!.equals(nozzles[i][0]));
  assert(new Box3().setFromObject(holder).containsPoint(nozzles[i][27]), pipe);
  assert.equal(
    flowPins(evidence, pipe).find((pin) => pin.selected)?.cylinder,
    n,
  );
  assert(
    connections("pipes", "line" + n).some(
      (l) => l.target === "bottom.piston" + n,
    ),
  );
  assert.equal(
    pulseAt(fillEnd + interval * (i + 0.5), cylinders, 0, evidence)?.n,
    n,
  );
  assert.equal(pulseAt(fillEnd + 0.15, cylinders, n, evidence)?.n, n);
}
const fake: PumpFact = {
  id: "fixture",
  check: "valve",
  quantity: "Injection order / delivery sites",
  kind: "code",
  unit: "orientation",
  scope: "1HD-T",
  condition: "",
  sources: ["A-11"],
  values: ["6-5-4-3-2-1 / fixture"],
};
assert.deepEqual(order, [1, 4, 2, 6, 3, 5]);
assert.deepEqual(
  order.map(
    (_, i) => pulseAt(fillEnd + interval * (i + 0.5), order, 0, evidence)?.n,
  ),
  order,
);
assert.equal(referenceOrder([fake]), undefined);
assert.deepEqual(
  referenceOrder([{ ...fake, values: ["1–4–2–6–3–5 / fixture"] }]),
  order,
);
assert.equal(referenceOrder(), undefined);
for (const patch of [
  { values: ["2-2-3-4-5-6"] },
  { scope: "1HZ" },
  { sources: [] },
]) {
  assert.equal(referenceOrder([{ ...fake, ...patch }]), undefined);
}
const mark = (
  target: string,
  state: NonNullable<WorkshopAction["inspection"]>["state"],
): WorkshopAction & { recordedAt: string } => ({
  target,
  inspection: { flow: "visual", check: "condition", state },
  id: "fixture",
  kind: "Inspection",
  note: "",
  occurredAt: "",
  recordedAt: "",
});
const route = (
  check: string,
  state?: "uncertain" | "concern" | "clear",
): VisualRoute => ({
  current: check,
  phase: "check",
  message: "",
  path: [check],
  sites: {
    [check]: {
      item: 1,
      manual: "",
      topic: "",
      printedPage: "",
      pdfPage: 1,
      answers: ["yes", "no"],
      related: [],
      state,
    },
  },
});
const pulse = (e: ReturnType<typeof fuelEvidence>, n = 4) =>
  pulseAt(fillEnd + 0.5, cylinders, n, e);
assert.equal(pulseAt(fillEnd - 0.1, cylinders, 0, evidence), undefined);
assert.equal(fuelEvidence(route("nozzleSupply")).delivery, "next");
assert.equal(fuelEvidence(route("pipe", "concern")).leak, true);
for (const check of ["nozzleSupply", "pipe", "prime", "shutoff", "timing"]) {
  for (const state of ["uncertain", "concern"] as const)
    assert(!pulse(fuelEvidence(route(check, state))), check);
  assert(pulse(fuelEvidence(route(check, "clear"))));
}
assert(!fuelEvidence(route("nozzleStages", "uncertain")).blockDelivery);
assert(fuelEvidence(route("nozzleStages", "uncertain")).blockNozzle);
assert(pulse(fuelEvidence(route("railTest", "concern"))));
const marks = [mark(pipeKey(4), "concern")];
const partial = fuelEvidence(route("pipe", "clear"), marks);
assert(!pulse(partial));
assert(pulse(partial, 5));
assert.equal(partial.steel[3], "concern");
assert.equal(partial.steel[4], "clear");
assert(
  pulse(fuelEvidence(undefined, [...marks, mark(pipeKey(4), "reopened")])),
);
console.log(
  "Fuel geometry, six cylinder links, injection order and evidence playback checked.",
);

for (const assembly of new Set(routes.map((r) => r.assembly))) {
  const models =
    assembly === "pump"
      ? makePump(true).tracks
      : detailBuilders[assembly as keyof typeof detailBuilders]();
  for (const r of optionsFor(assembly, {})) {
    const sample = illustratedProfile({}, r);
    assert(optionsFor(assembly, sample).includes(r));
    for (const target of timeline(r).flat()) {
      assert(linkedEquipment(sample, target), target);
      assert(
        models.some((t) => t.mesh.name === destination(target).id),
        target,
      );
    }
  }
  for (const t of models) t.mesh.geometry.dispose();
}
assert.equal(optionsFor("manual", { manualcode: "2" }).length, 0);
assert.equal(optionsFor("automatic", { autocode: "1" }).length, 0);
assert.equal(optionsFor("transfer", { transfercase: "2" }).length, 0);
assert.equal(optionsFor("starter", { cranking: "2" }).length, 0);
assert.equal(optionsFor("alternator", { charging: "2" }).length, 0);
assert.deepEqual(
  optionsFor("transfer", { transfercase: "1" }).map((r) => r.id),
  ["two", "four", "low-part"],
);
assert.deepEqual(
  optionsFor("transfer", { transfercase: "0" }).map((r) => r.id),
  ["high-full", "low-full"],
);
for (const [i, n] of order.entries()) {
  const next = (engine: string) =>
    neighbourhood(pipeKey(n), { engine }).Links.find(
      (e) => e.verb === "Next injection on 1HD-T",
    );
  assert.equal(next("0")?.key, pipeKey(order[(i + 1) % order.length]));
  assert.equal(next("1"), undefined);
}
console.log(
  routes.length,
  "animated paths matched component meshes and variant filters.",
);
