// Geometry and graph parity without a GPU. Run through npm run check:model.
import assert from "node:assert/strict";
import { Raycaster, Vector3 } from "three";
import { makeTruck } from "../src/components/explorer/model";
import { makePump } from "../src/components/explorer/pumpModel";
import { ids } from "../src/components/explorer/parts";
import {
  systems,
  connections,
  destination,
} from "../src/components/explorer/graph";
import { pumpParts } from "../src/components/explorer/pumpParts";
const truck = makeTruck(),
  pump = makePump();
assert.deepEqual([...ids].sort(), Object.keys(systems).sort());
let parts = 0;
for (const group of ids) {
  const assembly = truck.get(group);
  if (assembly) assert(assembly.tracks.some((t) => t.view !== "detail"));
  const tracks =
    group === "pump"
      ? pump.tracks
      : assembly!.tracks.filter((t) => t.view !== "truck");
  const names = new Set(tracks.map((t) => t.mesh.name));
  assert.deepEqual(
    [...names].sort(),
    systems[group].parts.map((p) => p.id).sort(),
    group,
  );
  assert(
    new Set(tracks.map((t) => t.travel.toArray().join(","))).size > 1,
    group + " cannot separate",
  );
  for (const t of tracks) {
    const geometry = t.mesh.geometry;
    geometry.computeBoundingSphere();
    assert(
      Number.isFinite(geometry.boundingSphere?.radius) &&
        geometry.boundingSphere!.radius > 0,
    );
    assert(t.travel.toArray().every(Number.isFinite));
  }
  for (const part of systems[group].parts) {
    parts++;
    if (group === "pump")
      assert.equal(pumpParts[part.id as keyof typeof pumpParts], part.name);
    const links = connections(group, part.id);
    assert(links.length, group + "." + part.id);
    for (const e of links) {
      const d = destination(e.target);
      assert(systems[d.assembly].parts.some((p) => p.id === d.id));
    }
  }
}
// Cosmetic variants must preserve the same selectable components.
for (const id of ["cabin", "grille", "wheels", "bonnet"] as const) {
  const expected = systems[id].parts.map((p) => p.id).sort();
  for (const kit of ["standard", "touring"]) {
    const visible = truck
      .get(id)!
      .tracks.filter((t) => t.view !== "truck" && (!t.kit || t.kit === kit));
    const names = new Set(visible.map((t) => t.mesh.name));
    assert.deepEqual([...names].sort(), expected, id + " " + kit);
    assert(
      visible.every((t) => t.mesh.material.name),
      id + " has an unassigned finish",
    );
  }
}
// Detect a rigid injection line protruding through the closed bonnet.
const panel = truck
  .get("bonnet")!
  .tracks.find((t) => t.mesh.name === "panel")!.mesh;
const up = new Vector3(0, 1, 0);
for (const { mesh } of truck.get("pipes")!.tracks) {
  if (!mesh.name.startsWith("line")) continue;
  const points = mesh.geometry.getAttribute("position");
  let highest = 0;
  for (let i = 1; i < points.count; i++)
    if (points.getY(i) > points.getY(highest)) highest = i;
  const top = new Vector3().fromBufferAttribute(points, highest);
  assert(
    new Raycaster(top, up).intersectObject(panel).length,
    mesh.name + " must sit beneath the bonnet",
  );
}
console.log(
  ids.length,
  "assemblies and",
  parts,
  "component groups match selectable meshes and links.",
);

// Variant choices narrow reference rows without proving fitment.
import {
  available,
  holderWindow,
  pumpRows,
  showValues,
  restriction,
  type Profile,
} from "../src/components/explorer/fuelBook";
import type { PumpFact } from "../src/types/pump";
const hdj: Profile = { chassis: "1", model: "1", month: "1992-07" };
for (const [month, from] of [
  ["1992-07", "1990-01"],
  ["1992-08", "1992-08"],
  ["1992-09", "1992-08"],
  ["1992-10", "1992-10"],
]) {
  assert.equal(holderWindow({ ...hdj, month })?.[0], from);
}
for (const p of [
  { transmission: "0" },
  { engine: "1" },
  { chassis: "0" },
  { market: "0" },
  { month: "1993-07" },
  { model: "2" },
  { month: "1992-00" },
]) {
  assert.equal(holderWindow({ ...hdj, ...p }), undefined);
}
assert(available({}, "tank.sub"));
assert(!available({ tanks: "0" }, "tank.sub"));
assert(!available(hdj, "filter.relay"));
assert(!available({ heater: "1" }, "filter.heater"));
assert(restriction({}, ["nozzle:1"]).pending);
assert(restriction({ nozzle: "0" }, ["nozzle:1"]).conflict);
assert(!showValues({ engine: "1" }, "speed"));
assert(!showValues({ nozzle: "2" }, "second"));
assert(!showValues({ tanks: "2" }, "shell"));
assert(!showValues(hdj, "circuit"));
const fixture: PumpFact[] = [
  {
    id: "sample",
    check: "sample",
    quantity: "test",
    unit: "",
    kind: "nominal",
    values: [1],
    scope: "Synthetic",
    condition: "",
    sources: [],
    applicability: { transmission: "A/T", market: "other", bacs: true },
  },
];
assert.equal(pumpRows({ transmission: "0" }, fixture).length, 0);
assert.equal(pumpRows({ market: "0" }, fixture).length, 0);
assert.equal(pumpRows({ bacs: "1" }, fixture).length, 0);
assert.equal(pumpRows({ engine: "1" }, fixture).length, 0);
assert.equal(
  pumpRows({ transmission: "1", market: "1", bacs: "0" }, fixture).length,
  1,
);
