import {
  actionsFor,
  editJob,
  locationFor,
} from "../src/components/garage/workActions";
import { laborGraph } from "../src/components/explorer/labor";
import { stagesFor } from "../src/components/garage/Technician";
import {
  planService,
  type ServiceInput,
} from "../src/components/explorer/servicePlan";
import assert from "node:assert/strict";
// Check every holder subset across intake, filter, pump and cooling choices.
// Only the service graph can determine which tasks are applicable.
const options: ServiceInput[] = [{}];
for (const head of ["unknown", "standard", "heated", "modified"] as const)
  for (const transfer of ["unknown", "yes", "no"] as const)
    options.push({ filter: true, head, transfer });
const pumpStates: ServiceInput[] = [{}];
for (const pump of ["inspect", "replace", "both"] as const)
  for (const acsd of ["yes", "no", "unknown"] as const)
    pumpStates.push({ pump, acsd });
let n = 0,
  count = 0;
for (let subset = 0; subset < 64; subset++)
  for (const intakePipe of ["unknown", "original", "changed"] as const) {
    const holders = [1, 2, 3, 4, 5, 6].filter((c) => subset & (1 << (c - 1)));
    for (const item of options)
      for (const pump of pumpStates)
        for (const radiator of [true, false])
          for (const intercooler of [true, false]) {
            const plan = planService({
              ...item,
              ...pump,
              holders,
              radiator,
              intercooler,
              intakePipe,
            });
            const source = [...plan.tasks];
            const stages = stagesFor(plan);
            let j = 0;
            const seen = new Set();
            for (const stage of stages) {
              assert(stage.tasks.length);
              for (const t of stage.tasks) {
                assert(t === source[j++]);
                assert(t.family === stage.tasks[0].family);
                for (const id of t.parents) assert(seen.has(id));
                assert(!seen.has(t.id));
                seen.add(t.id);
                if (
                  /(?:-close|-test|-validation|timing-before|timing-after)$/.test(
                    t.id,
                  )
                )
                  assert.equal(stage.tasks.length, 1);
              }
            }
            assert.equal(j, source.length);
            for (const c of holders) assert(seen.has("injectors.holder@" + c));
            assert.equal(
              stages.filter((s) => s.name === "Holder positions").length,
              holders.length ? 1 : 0,
            );
            n++;
            count += j;
          }
  }
assert.equal(n, 99840);
console.log("Stage audit passed", n, "plans and", count, "task instances");

// Round-trip every map action through the authoritative service and labor graphs.
const requested = (work: ServiceInput) =>
  laborGraph(planService(work), {
    vehicle: "synthetic",
    visit: "action-check",
  }).jobs.sort();
assert.deepEqual(actionsFor({ part: "injectors" }), []);
assert.deepEqual(actionsFor({ part: "injectors", cylinder: 7 }), []);
assert.deepEqual(actionsFor({ part: "turbo", component: "turbine" }), []);
for (let mask = 0; mask < 64; mask++) {
  const original: ServiceInput = {
    holders: [1, 2, 3, 4, 5, 6].filter((n) => mask & (1 << (n - 1))),
    head: "heated",
    transfer: "yes",
    intakePipe: "original",
    pump: "inspect",
    filter: true,
  };
  const before = structuredClone(original);
  for (const id of [
    "filter",
    "inspect",
    "replace",
    "radiator",
    "intercooler",
    ...[1, 2, 3, 4, 5, 6].map((n) => "injectors.holder@" + n),
  ]) {
    assert(actionsFor(locationFor(id)).includes(id));
    const next = editJob(original, id, true);
    assert.deepEqual(
      requested(next),
      [...new Set([...requested(original), id])].sort(),
    );
    assert.deepEqual(editJob(next, id, true), next);
    const after = editJob(next, id, false);
    assert.deepEqual(
      requested(after),
      requested(original).filter((j) => j !== id),
    );
    assert.equal(after.head, "heated");
    assert.equal(after.transfer, "yes");
    assert.equal(after.intakePipe, "original");
    assert.deepEqual(original, before);
  }
}
console.log("Map actions passed · 704 operation and position combinations");
