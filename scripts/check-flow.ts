import assert from "node:assert/strict";
import { Box3 } from "three";
import type { PumpFact } from "../src/types/pump";
import type { VisualRoute, WorkshopAction } from "../src/types";
import { makeTruck } from "../src/components/explorer/model";
import {
  connections,
  destination,
  partDetail,
} from "../src/components/explorer/graph";
import { flowGeometry } from "../src/components/explorer/flowPainter";
import {
  cylinders,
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
assert.deepEqual(referenceOrder([fake]), [...cylinders].reverse());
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
  "Fuel geometry, six cylinder links, manual fallback and evidence playback checked.",
);
