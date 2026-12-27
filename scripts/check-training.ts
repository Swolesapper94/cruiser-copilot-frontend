import { layerFor } from "../src/components/explorer/pumpBench";
import assert from "node:assert/strict";
import { lesson } from "../src/components/explorer/training";
import { systems } from "../src/components/explorer/graph";
import {
  linkedEquipment,
  restriction,
  type FuelBook,
  type Profile,
} from "../src/components/explorer/fuelBook";
import {
  failure,
  hardware,
  label,
  neighbourhood,
  project,
  test,
} from "../src/components/explorer/network";
import fuel from "../src/components/explorer/fuel.json";
import { indexCallouts } from "../src/components/garage/callouts";
import { referenceIndex } from "../src/components/garage/referenceIndex";

const targets = new Set(
  Object.entries(systems).flatMap(([id, assembly]) => [
    id,
    ...assembly.parts.map((p) => id + "." + p.id),
  ]),
);
const seen = new Set<string>();
for (const key of targets) {
  const info = lesson(key, {});
  assert(info.name && info.role && info.where, key);
  assert.deepEqual(info.numbers, []);
}
const variants: Profile[] = [
  {},
  { engine: "0", transmission: "0", tanks: "0", chassis: "0" },
  { engine: "0", transmission: "1", tanks: "1", chassis: "1" },
];
for (const profile of variants) {
  for (const key of [
    ...targets,
    ...fuel.modes.map((m) => "fault:" + m.id),
    ...Object.keys(fuel.checks).map((id) => "check:" + id),
  ]) {
    if (hardware(key) && !linkedEquipment(profile, key)) continue;
    const graph = neighbourhood(key, profile);
    for (const edges of Object.values(graph)) {
      assert.equal(new Set(edges.map((e) => e.key)).size, edges.length);
      for (const edge of edges) {
        if (edge.joint) {
          assert(targets.has(edge.joint.from) && targets.has(edge.joint.to));
          assert(
            linkedEquipment(profile, edge.joint.from) &&
              linkedEquipment(profile, edge.joint.to),
          );
        }
        const k = edge.key;
        assert.notEqual(k, key);
        assert(targets.has(k) || failure(k) || test(k) || layerFor(k), k);
        if (hardware(k)) assert(linkedEquipment(profile, k), k);
        if (test(k))
          assert(!restriction(profile, test(k)!.requires).conflict, k);
        assert(label(k) && edge.verb);
        seen.add(k);
      }
    }
  }
}
assert(
  neighbourhood("injectors.washer", {}).Links.some(
    (e) => e.key === "injectors.bolt",
  ),
);
assert(
  neighbourhood("injectors.bolt", {}).Tests.some(
    (e) => e.key === "check:seating",
  ),
);
assert(
  !neighbourhood("bottom", {}, 2).Parts.some((e) => e.key === "bottom.piston3"),
);
for (let n = 1; n <= 6; n++)
  for (let i = 0; i < n; i++)
    for (let a = 0; a < 6.29; a += 0.07) {
      const p = project(i, n, a, 0.77);
      assert(p.x > 0 && p.x < 100 && p.y > 0 && p.y < 100 && p.scale > 0);
    }
const mock: FuelBook = {
  pumpFacts: [],
  facts: [
    {
      id: "seating/53",
      check: "seating",
      kind: "nominal",
      values: ["fixture"],
      unit: "N·m",
      quantity: "training sample",
      requires: [],
      condition: "test only",
      sources: ["FU-26"],
    },
  ],
};
assert.equal(lesson("injectors.bolt", {}, mock).numbers.length, 0);
assert.equal(lesson("injectors.bolt", { engine: "1" }, mock).numbers.length, 0);
assert.equal(
  lesson("injectors.bolt", { engine: "0", nozzle: "2" }, mock).numbers.length,
  0,
);
assert.equal(
  lesson("injectors.washer", { engine: "0" }, mock).numbers.length,
  0,
);
const lessonWithSpec = lesson("injectors.bolt", { engine: "0" }, mock);
assert.equal(lessonWithSpec.numbers.length, 1);
assert(lessonWithSpec.where.includes("FU-26"));
assert(lessonWithSpec.hint.includes("test only"));
const url = "https://drive.google.com/";
const sample = referenceIndex.parse({
  schema: 1,
  vehicle: "sample",
  collection: url,
  items: ["5251", "6755"].map((group) => ({
    id: group,
    kind: "diagram",
    page: 1,
    url,
    width: 2,
    height: 2,
    asset: "b".repeat(64) + ".gif",
    targets: ["mounts"],
    title: "fixture",
    category: "sample",
    period: "check_build_month",
    note: "",
    groups: [group],
    callouts: ["52204B", "52211B", "68630", "9012345678", "67841B"].map(
      (code) => ({ code, boxes: [], candidates: [] }),
    ),
  })),
});
const [a, b] = indexCallouts(sample).items;
assert(a.kind === "diagram" && b.kind === "diagram");
assert.equal(a.callouts[0].choices?.length, 2);
assert(!a.callouts[0].target);
assert.equal(a.callouts[1].target, "mounts.frontBolt");
assert(!a.callouts[2].target);
assert.equal(b.callouts[2].target, "rearDoor.check");
assert(!b.callouts[3].target && !b.callouts[3].family);
assert(!b.callouts[4].target && b.callouts[4].family === "seals.rear");
assert(!sample.items[1].targets.includes("rearDoor.check"));
assert(b.targets.includes("rearDoor.check"));
console.log(
  "Checked",
  targets.size,
  "training targets and",
  seen.size,
  "reachable nodes across",
  variants.length,
  "profiles.",
);

assert.deepEqual(
  neighbourhood("pump", {}).Links.find((e) => e.key === "meters")?.joint,
  { from: "pump.body", to: "meters.pickup", verb: "Carries" },
);

const valves = neighbourhood("valvetrain", {}, 4).Parts.map((edge) => edge.key);
assert(
  valves.includes("valvetrain.exhaust4") &&
    valves.includes("valvetrain.intake4"),
);
assert(
  !valves.includes("valvetrain.exhaust5") &&
    !valves.includes("valvetrain.intake5"),
);
